"""Rangement des photos dans les dossiers que Birder sait lire.

Birder lit les images au format « ImageFolder » : un dossier par lot, puis un
sous-dossier par espèce dont le nom devient le nom de la classe :

    data/training/Eurasian blue tit/12345.jpg
    data/validation/Eurasian blue tit/67890.jpg

Les noms de classes sont les labels anglais du modèle européen : le labels.json
exporté reste ainsi compatible avec le catalogue oiseaux.json (branche fatih de l'appli).

Pour réentraîner le modèle européen sans changer sa couche de sortie, Birder exige que
data/training et data/validation contiennent exactement ses 707 classes. On crée donc un
dossier par classe, même vide (option --allow-empty de Birder à l'entraînement).
"""

import shutil
from collections import Counter
from pathlib import Path

from fab_ia.photos import Photo


LOTS_COMPLETS = ("training", "validation")  # lots où chaque classe doit avoir son dossier


def creer_jeux(photos: list[Photo], dossier_photos: Path, dossier_data: Path, classes: list[str]) -> Counter:
    """Copie chaque photo dans data/<ensemble>/<espèce>/ et compte les photos par lot."""
    ensembles = {photo.ensemble for photo in photos} | set(LOTS_COMPLETS)
    for ensemble in ensembles:
        shutil.rmtree(dossier_data / ensemble, ignore_errors=True)  # on repart de dossiers propres
    for ensemble in LOTS_COMPLETS:
        for classe in classes:
            (dossier_data / ensemble / classe).mkdir(parents=True, exist_ok=True)

    compte: Counter = Counter()
    for photo in photos:
        destination = dossier_data / photo.ensemble / photo.espece / photo.nom_fichier
        destination.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(dossier_photos / photo.nom_fichier, destination)
        compte[photo.ensemble] += 1
    return compte
