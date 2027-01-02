"""Prédire une ou plusieurs photos avec les mêmes calculs que l'appli.

Sert à comparer une même photo sur PC et sur téléphone (rapport 10) : on doit
retrouver en gros les mêmes propositions. Le téléphone redimensionne la photo avec son
propre outil et l'enregistre en JPEG (qualité 0,8) puis la recompresse : les pourcentages peuvent différer de plusieurs
points, et deux espèces aux scores proches peuvent échanger leur place.

Lancer : py verifier_photo.py chemin/vers/photo.jpg [autre_photo.jpg ...]
"""

import sys
from pathlib import Path

import parametres as P
from fab_ia.especes import lire_especes
from fab_ia.modele_app import ModeleApp


def main(photos: list[str]) -> None:
    if not photos:
        raise SystemExit(__doc__)
    noms = {e.label_modele: e.nom_francais for e in lire_especes(P.FICHIER_ESPECES)}
    modele = ModeleApp(P.DOSSIER_EXPORT_APP)
    for photo in photos:
        print(photo)
        propositions = modele.predire(Path(photo))
        if propositions[0][1] < P.SEUIL_CONFIANCE_APP:
            print("  (l'appli afficherait : « Je ne suis pas sûr »)")
        for espece, score in propositions:
            print(f"  {noms.get(espece, espece)} : {100 * score:.0f} %")


if __name__ == "__main__":
    main(sys.argv[1:])
