"""Étape 2 : télécharger les photos listées par l'étape 1.

Entrée : data/manifeste_brut.csv
Sortie : data/photos/<photo_id>.jpg (500 px de côté au maximum)
Durée  : environ 20 minutes pour 3 400 photos
Lancer : py etape2_telecharger.py   (relançable : les photos déjà présentes sont gardées)
"""

import parametres as P
from fab_ia.photos import lire_manifeste
from fab_ia.telechargement import telecharger_photos


def main() -> None:
    photos = lire_manifeste(P.MANIFESTE_BRUT)
    disponibles = telecharger_photos(photos, P.DOSSIER_PHOTOS, P.PAUSE_TELECHARGEMENT_S)
    print(f"{len(disponibles)}/{len(photos)} photos disponibles dans {P.DOSSIER_PHOTOS}")


if __name__ == "__main__":
    main()
