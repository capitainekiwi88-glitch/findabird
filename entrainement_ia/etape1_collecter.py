"""Étape 1 : chercher les photos sur iNaturalist.

Entrées : config/catalogue.csv (les 707 classes du modèle) et config/especes.csv (les 20 espèces de Metz)
Sortie  : data/manifeste_brut.csv (une ligne par photo : espèce, auteur, licence, URL...)
Durée   : environ 40 minutes (une requête par seconde au maximum)
Lancer  : py etape1_collecter.py

Trois sortes de photos :
- les 20 espèces de Metz : beaucoup de photos d'Europe, réparties sur les 12 mois, plus les
  photos prises près de Metz (lot « terrain », réservé à l'évaluation) ;
- les 686 autres oiseaux : quelques photos de « révision », pour que le modèle ne les oublie pas ;
- la classe « Unknown » : des photos sans oiseau (insectes, mammifères, plantes...).
"""

import parametres as P
from fab_ia.especes import lire_especes
from fab_ia.inaturalist import INaturalist, SourcePhotos, Zone
from fab_ia.photos import Photo, ecrire_manifeste, retirer_doublons

# Europe : photos d'apprentissage, sans celles prises près de Metz, réparties sur les 12 mois
EUROPE = Zone({"place_id": P.EUROPE_PLACE_ID}, exclure_metz=True, par_mois=True)
# Révision : une seule requête par espèce (686 espèces : la répartition par mois serait trop longue)
REVISION = Zone({"place_id": P.EUROPE_PLACE_ID}, exclure_metz=True)
# Metz : cercle de 25 km autour de la ville, réservé à l'évaluation « terrain »
METZ = Zone({"lat": P.METZ_LATITUDE, "lng": P.METZ_LONGITUDE, "radius": P.METZ_RAYON_KM})


def collecter(source: SourcePhotos) -> list[Photo]:
    metz = {espece.label_modele for espece in lire_especes(P.FICHIER_ESPECES)}
    catalogue = lire_especes(P.FICHIER_CATALOGUE)
    photos: list[Photo] = []
    sans_photo: list[str] = []
    for numero, espece in enumerate(catalogue, start=1):
        if espece.label_modele in metz:
            trouvees = source.chercher(espece, EUROPE, P.PHOTOS_EUROPE_PAR_ESPECE, "europe")
            trouvees += source.chercher(espece, METZ, P.PHOTOS_METZ_PAR_ESPECE, "metz")
        elif espece.label_modele == P.LABEL_SANS_OISEAU:
            trouvees = source.chercher(espece, EUROPE, P.PHOTOS_SANS_OISEAU, "sans_oiseau")
        else:
            trouvees = source.chercher(espece, REVISION, P.PHOTOS_REVISION_PAR_ESPECE, "revision")
        print(f"  {numero:3}/{len(catalogue)} {espece.nom_francais:40} {len(trouvees):4} photos")
        if not trouvees:
            sans_photo.append(espece.nom_francais)
        photos += trouvees

    if sans_photo:
        print(f"{len(sans_photo)} classes sans aucune photo (espèces rares ou introuvables) : {sans_photo}")
    manquantes_metz = [e for e in metz if not any(p.espece == e and p.origine == "europe" for p in photos)]
    if manquantes_metz:
        raise SystemExit(f"Aucune photo d'Europe pour {manquantes_metz} : vérifier config/especes.csv")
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
