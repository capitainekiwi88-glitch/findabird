"""Rangement des photos dans les dossiers que Birder sait lire.

Birder lit les images au format « ImageFolder » : un dossier par lot, puis un
sous-dossier par espèce dont le nom devient le nom de la classe :

    data/training/Eurasian blue tit/12345.jpg
    data/validation/Eurasian blue tit/67890.jpg

Les noms de classes sont les labels anglais du modèle européen : le labels.json
exporté reste ainsi compatible avec le catalogue oiseaux.json (branche fatih de l'appli).
"""

import shutil
from collections import Counter
from pathlib import Path

from fab_ia.photos import Photo


def creer_jeux(photos: list[Photo], dossier_photos: Path, dossier_data: Path) -> Counter:
    """Copie chaque photo dans data/<ensemble>/<espèce>/ et compte les photos par lot."""
    ensembles = {photo.ensemble for photo in photos}
    for ensemble in ensembles:
        shutil.rmtree(dossier_data / ensemble, ignore_errors=True)  # on repart de dossiers propres

    compte: Counter = Counter()
    for photo in photos:
        destination = dossier_data / photo.ensemble / photo.espece / photo.nom_fichier
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(dossier_photos / photo.nom_fichier, destination)
        compte[photo.ensemble] += 1
    return compte
