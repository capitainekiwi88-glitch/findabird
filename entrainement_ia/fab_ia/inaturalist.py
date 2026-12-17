"""Recherche de photos d'oiseaux sur iNaturalist (API publique, sans compte).

Documentation de l'API : https://api.inaturalist.org/v1/docs/
On ne garde que des observations de qualité « recherche » (espèce confirmée par
la communauté) dont la photo est sous licence CC0, CC BY ou CC BY-NC.

Attention : le paramètre `taxon_name` de l'API n'est pas une recherche exacte. Lors de la
première collecte, « Pica pica » a renvoyé des pics, des sittelles et des pipits (voir
docs/journal.md). On cherche donc l'identifiant exact de chaque espèce (`taxon_id`), puis
on vérifie encore l'espèce de chaque observation reçue.
"""

import math
import time
from dataclasses import dataclass
from typing import Callable, Protocol

from fab_ia import http
from fab_ia.especes import Espece
from fab_ia.photos import Photo

API_OBSERVATIONS = "https://api.inaturalist.org/v1/observations"
API_TAXA = "https://api.inaturalist.org/v1/taxa"
PAR_PAGE = 200  # maximum autorisé par l'API
PAGES_MAX = 3  # on ne fouille pas plus loin que 600 observations par requête


@dataclass(frozen=True)
class Zone:
    filtre: dict  # paramètres iNaturalist qui délimitent la zone (place_id ou lat/lng/radius)
    exclure_metz: bool = False  # True : on retire les observations proches de Metz
    par_mois: bool = False  # True : on répartit la demande sur les 12 mois de l'année


class SourcePhotos(Protocol):
    """Ce que l'étape 1 attend d'une source de photos.

    Une autre source (GBIF, photos de l'équipe...) n'aurait qu'à fournir la même méthode.
    """

    def chercher(self, espece: Espece, zone: Zone, nombre: int, origine: str) -> list[Photo]: ...


class INaturalist:
    def __init__(
        self,
        centre_metz: tuple[float, float],
        rayon_metz_km: float,
        licences: tuple[str, ...],
        taille_photo: str,
        max_par_observateur: int,
        pause_s: float,
        lire_json: Callable[[str, dict], dict] = http.lire_json,  # remplaçable dans les tests
    ) -> None:
        self.centre_metz = centre_metz
        self.rayon_metz_km = rayon_metz_km
        self.licences = licences
        self.taille_photo = taille_photo
        self.max_par_observateur = max_par_observateur
        self.pause_s = pause_s
        self.lire_json = lire_json
        self._identifiants: dict[str, int] = {}  # nom scientifique -> identifiant iNaturalist

    def identifiant(self, nom_scientifique: str) -> int:
        """Identifiant iNaturalist de l'espèce qui porte exactement ce nom scientifique."""
        if nom_scientifique not in self._identifiants:
            reponse = self.lire_json(API_TAXA, {"q": nom_scientifique, "rank": "species", "per_page": 30})
            time.sleep(self.pause_s)
            exacts = [taxon["id"] for taxon in reponse.get("results", []) if taxon.get("name") == nom_scientifique]
            if not exacts:
                raise ValueError(f"espèce introuvable sur iNaturalist : {nom_scientifique}")
            self._identifiants[nom_scientifique] = exacts[0]
        return self._identifiants[nom_scientifique]

    def chercher(self, espece: Espece, zone: Zone, nombre: int, origine: str) -> list[Photo]:
        """Jusqu'à `nombre` photos d'une espèce dans une zone (une seule photo par observation)."""
        retenues: list[Photo] = []
        observations_vues: set[int] = set()
        par_observateur: dict[str, int] = {}

        mois_a_parcourir = list(range(1, 13)) if zone.par_mois else [None]
        for rang, mois in enumerate(mois_a_parcourir):
            # 150 photos sur 12 mois : 13 pour les 6 premiers mois, 12 pour les autres
            quota = nombre // len(mois_a_parcourir) + (1 if rang < nombre % len(mois_a_parcourir) else 0)
            gardees_ce_mois = 0
            for page in range(1, PAGES_MAX + 1):
                resultats = self._page(espece, zone, mois, page)
                for observation in resultats:
                    photo = self.convertir(observation, espece, origine)
                    if photo is None or photo.observation_id in observations_vues:
                        continue
                    if zone.exclure_metz and photo.distance_metz_km < self.rayon_metz_km:
                        continue  # cette observation appartient au lot « terrain messin »
                    if par_observateur.get(photo.observateur, 0) >= self.max_par_observateur:
                        continue  # on évite qu'un seul photographe domine une espèce
                    observations_vues.add(photo.observation_id)
                    par_observateur[photo.observateur] = par_observateur.get(photo.observateur, 0) + 1
                    retenues.append(photo)
                    gardees_ce_mois += 1
                    if gardees_ce_mois >= quota:
                        break
                if gardees_ce_mois >= quota or len(resultats) < PAR_PAGE:
                    break  # quota atteint ou plus aucune observation à lire
        return retenues

    def _page(self, espece: Espece, zone: Zone, mois: int | None, page: int) -> list[dict]:
        parametres = {
            "taxon_id": self.identifiant(espece.nom_scientifique),  # l'espèce et ses sous-espèces
            "iconic_taxa": "Aves",
            "quality_grade": "research",
            "photos": "true",
            "photo_license": ",".join(self.licences),
            "per_page": PAR_PAGE,
            "page": page,
            **zone.filtre,
        }
        if mois is not None:
            parametres["month"] = mois
        reponse = self.lire_json(API_OBSERVATIONS, parametres)
        time.sleep(self.pause_s)  # politesse envers l'API (60 requêtes par minute au plus)
        return reponse.get("results", [])

    def convertir(self, observation: dict, espece: Espece, origine: str) -> Photo | None:
        """Transforme une observation de l'API en Photo, ou None si elle est inutilisable."""
        espece_observee = (observation.get("taxon") or {}).get("name", "")
        if not f"{espece_observee} ".startswith(f"{espece.nom_scientifique} "):
            return None  # autre espèce : on ne fait pas confiance aveuglément à l'API
        photo = next((p for p in observation.get("photos", []) if p.get("license_code") in self.licences), None)
        if photo is None or not observation.get("location"):
            return None
        latitude, longitude = (float(valeur) for valeur in observation["location"].split(","))
        return Photo(
            espece=espece.label_modele,
            nom_scientifique=espece.nom_scientifique,
            observation_id=observation["id"],
            photo_id=photo["id"],
            url=photo["url"].replace("/square.", f"/{self.taille_photo}."),  # l'API donne la vignette
            licence=photo["license_code"],
            auteur=photo.get("attribution", ""),
            observateur=observation["user"]["login"],
            date=observation.get("observed_on") or "inconnue",
            distance_metz_km=round(distance_km((latitude, longitude), self.centre_metz), 1),
            origine=origine,
        )


def distance_km(point_a: tuple[float, float], point_b: tuple[float, float]) -> float:
    """Distance à vol d'oiseau entre deux points (latitude, longitude), formule de haversine."""
    lat_a, lon_a = map(math.radians, point_a)
    lat_b, lon_b = map(math.radians, point_b)
    a = math.sin((lat_b - lat_a) / 2) ** 2 + math.cos(lat_a) * math.cos(lat_b) * math.sin((lon_b - lon_a) / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(a))
