"""Téléchargement des photos listées dans le manifeste.

Une photo déjà présente n'est pas retéléchargée : on peut relancer l'étape
après une coupure sans tout recommencer.
"""

import time
from http.client import HTTPException
from pathlib import Path
from typing import Callable

from PIL import Image

from fab_ia import http
from fab_ia.photos import Photo


def telecharger_photos(
    photos: list[Photo],
    dossier: Path,
    pause_s: float,
    telecharger: Callable[[str, Path], None] = http.telecharger,  # remplaçable dans les tests
) -> list[Photo]:
    """Télécharge les photos manquantes et renvoie celles qui sont utilisables."""
    disponibles = []
    for numero, photo in enumerate(photos, start=1):
        chemin = dossier / photo.nom_fichier
        if not chemin.exists():
            try:
                telecharger(photo.url, chemin)
                time.sleep(pause_s)
            except (OSError, HTTPException) as erreur:  # erreurs réseau et disque
                print(f"  photo {photo.photo_id} ignorée : {erreur}")
                continue
        if not image_lisible(chemin):
            print(f"  photo {photo.photo_id} ignorée : fichier illisible")
            chemin.unlink(missing_ok=True)
            continue
        disponibles.append(photo)
        if numero % 200 == 0:
            print(f"  {numero}/{len(photos)} photos traitées")
    return disponibles


def image_lisible(chemin: Path) -> bool:
    try:
        with Image.open(chemin) as image:
            image.load()  # décode toute l'image : un fichier tronqué ou qui n'est pas une image échoue
            # Une image animée (GIF) donnerait plusieurs images à Birder et bloquerait l'entraînement
            return getattr(image, "n_frames", 1) == 1
    except (OSError, SyntaxError):
        return False
