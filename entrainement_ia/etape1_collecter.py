"""Étape 1 : chercher les photos sur iNaturalist.

Entrées : config/especes.csv et config/hors_catalogue.csv
Sortie  : data/manifeste_brut.csv (une ligne par photo : espèce, auteur, licence, URL...)
Durée   : environ 15 minutes (une requête par seconde au maximum)
Lancer  : py etape1_collecter.py
"""

import parametres as P
from fab_ia.especes import lire_especes
from fab_ia.inaturalist import INaturalist, SourcePhotos, Zone
from fab_ia.photos import Photo, ecrire_manifeste, retirer_doublons

# Europe : photos d'apprentissage, sans celles prises près de Metz, réparties sur les 12 mois
EUROPE = Zone({"place_id": P.EUROPE_PLACE_ID}, exclure_metz=True, par_mois=True)
# Metz : cercle de 25 km autour de la ville, réservé à l'évaluation « terrain »
METZ = Zone({"lat": P.METZ_LATITUDE, "lng": P.METZ_LONGITUDE, "radius": P.METZ_RAYON_KM})


def collecter(source: SourcePhotos) -> list[Photo]:
    photos: list[Photo] = []
    print("Espèces du modèle :")
    for espece in lire_especes(P.FICHIER_ESPECES):
        europe = source.chercher(espece, EUROPE, P.PHOTOS_EUROPE_PAR_ESPECE, "europe")
        metz = source.chercher(espece, METZ, P.PHOTOS_METZ_PAR_ESPECE, "metz")
        print(f"  {espece.nom_francais:26} Europe : {len(europe):3}   Metz : {len(metz):3}")
        if not europe:
            print("  ATTENTION : aucune photo, vérifier le nom scientifique sur inaturalist.org")
        photos += europe + metz

    print("Espèces hors catalogue (photos de la zone de Metz, jamais apprises) :")
    for espece in lire_especes(P.FICHIER_HORS_CATALOGUE):
        hors_catalogue = source.chercher(espece, METZ, P.PHOTOS_HORS_CATALOGUE_PAR_ESPECE, "hors_catalogue")
        print(f"  {espece.nom_francais:26} {len(hors_catalogue):3}")
        photos += hors_catalogue
    return photos


def main() -> None:
    source = INaturalist(
        centre_metz=(P.METZ_LATITUDE, P.METZ_LONGITUDE),
        rayon_metz_km=P.METZ_RAYON_KM,
        licences=P.LICENCES,
        taille_photo=P.TAILLE_PHOTO,
        max_par_observateur=P.MAX_OBSERVATIONS_PAR_OBSERVATEUR,
        pause_s=P.PAUSE_API_S,
    )
    photos = collecter(source)
    uniques = retirer_doublons(photos)
    print(f"{len(photos) - len(uniques)} photos en double ou partagées entre deux espèces retirées")
    ecrire_manifeste(uniques, P.MANIFESTE_BRUT)
    print(f"{len(uniques)} photos listées dans {P.MANIFESTE_BRUT}")


if __name__ == "__main__":
    main()
