"""Une photo d'oiseau et le manifeste (fichier CSV qui liste toutes les photos utilisées).

Le manifeste garde pour chaque photo l'espèce, l'auteur, la licence, l'URL et
l'identifiant d'observation (rapport 10) : on peut ainsi citer les auteurs,
vérifier les licences et retélécharger exactement les mêmes images.
"""

import csv
from collections import defaultdict
from dataclasses import asdict, dataclass, fields
from pathlib import Path


@dataclass
class Photo:
    espece: str  # label du modèle, ex. « Eurasian blue tit »
    nom_scientifique: str
    observation_id: int  # https://www.inaturalist.org/observations/<observation_id>
    photo_id: int
    url: str
    licence: str  # cc0, cc-by ou cc-by-nc
    auteur: str  # texte d'attribution fourni par iNaturalist (obligatoire pour les licences CC)
    observateur: str  # identifiant iNaturalist du photographe
    date: str  # jour de l'observation, AAAA-MM-JJ
    distance_metz_km: float
    origine: str  # « europe », « metz » ou « hors_catalogue »
    ensemble: str = ""  # rempli à l'étape 3 : training, validation, testing, terrain ou hors_catalogue

    @property
    def nom_fichier(self) -> str:
        return f"{self.photo_id}.jpg"

    @property
    def seance(self) -> str:
        """Même photographe, même jour : photos prises lors de la même sortie."""
        return f"{self.observateur}|{self.date}"


COLONNES = [champ.name for champ in fields(Photo)]


def retirer_doublons(photos: list[Photo]) -> list[Photo]:
    """Chaque photo ne doit apparaître qu'une fois, sous une seule espèce.

    Sur iNaturalist, une même photo peut être jointe à plusieurs observations, par exemple
    une pie et un pic sur la même mangeoire. Une photo vue sous deux espèces est ambiguë :
    on la retire. Une photo vue deux fois sous la même espèce n'est gardée qu'une fois ;
    sinon elle pourrait se retrouver à la fois dans le lot d'apprentissage et dans celui de test.
    """
    especes_par_photo: dict[int, set[str]] = defaultdict(set)
    for photo in photos:
        especes_par_photo[photo.photo_id].add(photo.espece)

    gardees, deja_vues = [], set()
    for photo in photos:
        if len(especes_par_photo[photo.photo_id]) == 1 and photo.photo_id not in deja_vues:
            deja_vues.add(photo.photo_id)
            gardees.append(photo)
    return gardees


def ecrire_manifeste(photos: list[Photo], fichier: Path) -> None:
    fichier.parent.mkdir(parents=True, exist_ok=True)
    with open(fichier, "w", encoding="utf-8", newline="") as f:
        ecrivain = csv.DictWriter(f, fieldnames=COLONNES)
        ecrivain.writeheader()
        for photo in photos:
            ecrivain.writerow(asdict(photo))


def lire_manifeste(fichier: Path) -> list[Photo]:
    with open(fichier, encoding="utf-8-sig", newline="") as f:  # -sig : accepte un CSV enregistré par Excel
        return [_vers_photo(ligne) for ligne in csv.DictReader(f)]


def _vers_photo(ligne: dict[str, str]) -> Photo:
    ligne = dict(ligne)  # le CSV ne contient que du texte : on remet les bons types
    ligne["observation_id"] = int(ligne["observation_id"])
    ligne["photo_id"] = int(ligne["photo_id"])
    ligne["distance_metz_km"] = float(ligne["distance_metz_km"])
    return Photo(**ligne)
