"""Recherche de photos sur iNaturalist (API publique, sans compte).

Documentation de l'API : https://api.inaturalist.org/v1/docs/
On ne garde que des observations de qualité « recherche » (espèce confirmée par
la communauté) dont la photo est sous licence CC0, CC BY ou CC BY-NC.

Attention : le paramètre `taxon_name` de l'API n'est pas une recherche exacte. Lors de la
première collecte, « Pica pica » a renvoyé des pics, des sittelles et des pipits (voir
docs/journal.md). On cherche donc l'identifiant exact de chaque espèce (`taxon_id`), puis
on vérifie encore l'espèce de chaque observation reçue.

La classe « Unknown » du modèle européen (photo sans oiseau reconnaissable) n'a pas de nom
scientifique : pour elle, on cherche des photos d'autres êtres vivants (insectes,
mammifères, plantes...).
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
# Grands groupes d'iNaturalist utilisés pour la classe « Unknown » (tout sauf les oiseaux)
SANS_OISEAU = "Mammalia,Insecta,Arachnida,Reptilia,Amphibia,Mollusca,Plantae,Fungi"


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
        self._taxons: dict[str, tuple[int, str] | None] = {}  # nom cherché -> (identifiant, nom actuel)

    def taxon(self, nom_scientifique: str) -> tuple[int, str] | None:
        """(identifiant, nom actuel) du taxon qui porte exactement ce nom, ou None s'il est introuvable.

        Le nom peut être un ancien nom (« synonyme ») : iNaturalist l'indique dans `matched_term`,
        et on garde alors le nom actuel pour vérifier l'espèce des observations.
        """
        if nom_scientifique not in self._taxons:
            reponse = self.lire_json(API_TAXA, {"q": nom_scientifique, "per_page": 30})
            time.sleep(self.pause_s)
            exacts = [
                (taxon["id"], taxon["name"])
                for taxon in reponse.get("results", [])
                if nom_scientifique in (taxon.get("name"), taxon.get("matched_term"))
            ]
            self._taxons[nom_scientifique] = exacts[0] if exacts else None
        return self._taxons[nom_scientifique]

    def chercher(self, espece: Espece, zone: Zone, nombre: int, origine: str) -> list[Photo]:
        """Jusqu'à `nombre` photos d'une espèce dans une zone (une seule photo par observation).

        Renvoie une liste vide si l'espèce est introuvable sur iNaturalist.
        """
        if espece.nom_scientifique:
            taxon = self.taxon(espece.nom_scientifique)
            if taxon is None:
                return []
            filtre_taxon = {"taxon_id": taxon[0], "iconic_taxa": "Aves"}  # l'espèce et ses sous-espèces
            nom_attendu = taxon[1]
        else:
            filtre_taxon = {"iconic_taxa": SANS_OISEAU}  # classe « Unknown »
            nom_attendu = ""

        retenues: list[Photo] = []
        observations_vues: set[int] = set()
        par_observateur: dict[str, int] = {}

        mois_a_parcourir = list(range(1, 13)) if zone.par_mois else [None]
        for rang, mois in enumerate(mois_a_parcourir):
            # 150 photos sur 12 mois : 13 pour les 6 premiers mois, 12 pour les autres
            quota = nombre // len(mois_a_parcourir) + (1 if rang < nombre % len(mois_a_parcourir) else 0)
            gardees_ce_mois = 0
            for page in range(1, PAGES_MAX + 1):
                resultats = self._page(filtre_taxon, zone, mois, page)
                for observation in resultats:
                    photo = self.convertir(observation, espece, origine, nom_attendu)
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

    def _page(self, filtre_taxon: dict, zone: Zone, mois: int | None, page: int) -> list[dict]:
        parametres = {
            **filtre_taxon,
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

    def convertir(
        self, observation: dict, espece: Espece, origine: str, nom_attendu: str | None = None
    ) -> Photo | None:
        """Transforme une observation de l'API en Photo, ou None si elle est inutilisable.

        `nom_attendu` : nom actuel de l'espèce sur iNaturalist (par défaut, son nom scientifique) ;
        chaîne vide pour la classe « Unknown », qui accepte tout sauf un oiseau.
        """
        taxon = observation.get("taxon") or {}
        nom_observe = taxon.get("name", "")
        nom_attendu = espece.nom_scientifique if nom_attendu is None else nom_attendu
        if nom_attendu:
            if not f"{nom_observe} ".startswith(f"{nom_attendu} "):
                return None  # autre espèce : on ne fait pas confiance aveuglément à l'API
        elif not nom_observe or taxon.get("iconic_taxon_name") == "Aves":
            return None  # la classe « Unknown » ne doit contenir aucun oiseau
        photo = next((p for p in observation.get("photos", []) if p.get("license_code") in self.licences), None)
        if photo is None or not observation.get("location"):
            return None
        latitude, longitude = (float(valeur) for valeur in observation["location"].split(","))
        return Photo(
            espece=espece.label_modele,
            nom_scientifique=nom_observe if not nom_attendu else espece.nom_scientifique,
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
