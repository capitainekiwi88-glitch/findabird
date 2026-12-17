"""Répartition des photos en lots, sans fuite d'information entre les lots.

- Les photos de la zone de Metz forment le lot « terrain » : jamais apprises,
  elles mesurent le résultat dans la vraie zone d'utilisation.
- Les photos d'espèces hors catalogue forment le lot « hors_catalogue ».
- Les photos d'Europe sont partagées entre apprentissage (training), validation
  et test, sortie par sortie : toutes les photos d'une même sortie (même
  photographe, même jour) vont dans le même lot (rapport 10). Sinon le modèle
  pourrait être testé sur un oiseau qu'il a déjà vu sous un autre angle.

Le lot d'une sortie se décide par un tirage « stable » : un nombre entre 0 et 1
calculé à partir du nom de la sortie. Il ne dépend pas des autres photos, donc
ajouter ou perdre une photo ne change pas le lot des autres.
"""

import hashlib

from fab_ia.photos import Photo

ENSEMBLES_FIXES = {"metz": "terrain", "hors_catalogue": "hors_catalogue"}


def repartir(photos: list[Photo], part_validation: float, part_test: float, graine: int) -> list[Photo]:
    """Remplit le champ `ensemble` de chaque photo et renvoie la liste."""
    for photo in photos:
        if photo.origine in ENSEMBLES_FIXES:
            photo.ensemble = ENSEMBLES_FIXES[photo.origine]
            continue
        tirage = tirage_stable(f"{graine}|{photo.espece}|{photo.seance}")
        if tirage < part_validation:
            photo.ensemble = "validation"
        elif tirage < part_validation + part_test:
            photo.ensemble = "testing"
        else:
            photo.ensemble = "training"
    return photos


def tirage_stable(texte: str) -> float:
    """Nombre entre 0 et 1, toujours le même pour le même texte (contrairement au module random)."""
    empreinte = hashlib.sha256(texte.encode("utf-8")).hexdigest()
    return int(empreinte[:12], 16) / 16**12
