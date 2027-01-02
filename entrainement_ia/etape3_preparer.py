"""Étape 3 : répartir les photos en lots et les ranger comme Birder l'attend.

Entrées : data/manifeste_brut.csv, data/photos/ et config/catalogue.csv
Sorties : resultats/manifeste.csv (le lot de chaque photo, versionné dans Git)
          data/training, data/validation, data/testing, data/terrain
Lancer  : py etape3_preparer.py
"""

import parametres as P
from fab_ia.especes import lire_especes
from fab_ia.jeu_birder import creer_jeux
from fab_ia.photos import ecrire_manifeste, lire_manifeste
from fab_ia.repartition import repartir


def main() -> None:
    photos = [photo for photo in lire_manifeste(P.MANIFESTE_BRUT) if (P.DOSSIER_PHOTOS / photo.nom_fichier).exists()]
    repartir(photos, P.PART_VALIDATION, P.PART_TEST, P.GRAINE)

    # Les 20 espèces de Metz doivent être présentes partout : c'est sur elles qu'on juge le modèle
    for ensemble in ("training", "validation", "testing"):
        presentes = {photo.espece for photo in photos if photo.ensemble == ensemble}
        manquantes = [e.nom_francais for e in lire_especes(P.FICHIER_ESPECES) if e.label_modele not in presentes]
        if manquantes:
            raise SystemExit(f"Lot {ensemble} : aucune photo pour {manquantes}. Relancer les étapes 1 et 2.")

    classes = [espece.label_modele for espece in lire_especes(P.FICHIER_CATALOGUE)]
    apprises = {photo.espece for photo in photos if photo.ensemble == "training"}
    print(f"  {len(apprises)} classes sur {len(classes)} ont au moins une photo d'apprentissage")

    ecrire_manifeste(photos, P.MANIFESTE)
    compte = creer_jeux(photos, P.DOSSIER_PHOTOS, P.DOSSIER_DATA, classes)
    for ensemble, nombre in sorted(compte.items()):
        print(f"  data/{ensemble:15} {nombre:6} photos")
    print(f"Manifeste final : {P.MANIFESTE}")


if __name__ == "__main__":
    main()
