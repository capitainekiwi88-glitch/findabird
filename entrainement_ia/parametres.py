"""Tous les réglages de l'entraînement, au même endroit.

Les scripts etapeN_*.py ne contiennent aucune valeur « en dur » : pour changer
un réglage (nombre de photos, nombre d'époques...), on modifie ce fichier.
Chaque valeur est justifiée dans docs/choix.md.
"""

from pathlib import Path

# --- Dossiers et fichiers ---------------------------------------------------
DOSSIER = Path(__file__).resolve().parent  # dossier entrainement_ia/

# Les 707 classes du modèle européen (706 oiseaux + « Unknown »), avec nom scientifique et français
FICHIER_CATALOGUE = DOSSIER / "config" / "catalogue.csv"
# Les 20 espèces de Metz (rapport 10) sur lesquelles on veut améliorer le modèle
FICHIER_ESPECES = DOSSIER / "config" / "especes.csv"

# Non versionnés (voir .gitignore) : photos, jeux d'images, poids du modèle.
DOSSIER_DATA = DOSSIER / "data"  # Birder lit data/training, data/validation...
DOSSIER_PHOTOS = DOSSIER_DATA / "photos"
MANIFESTE_BRUT = DOSSIER_DATA / "manifeste_brut.csv"
DOSSIER_MODELES = DOSSIER / "models"  # dossier imposé par Birder
DOSSIER_RESULTATS_BIRDER = DOSSIER / "results"  # dossier imposé par Birder

# Versionnés : ce qu'il faut pour comprendre et reproduire l'entraînement.
DOSSIER_RESULTATS = DOSSIER / "resultats"
MANIFESTE = DOSSIER_RESULTATS / "manifeste.csv"
EVALUATION_JSON = DOSSIER_RESULTATS / "evaluation.json"
EVALUATION_MD = DOSSIER_RESULTATS / "evaluation.md"
DOSSIER_EXPORT_APP = DOSSIER_RESULTATS / "app"  # bird.onnx, labels.json, model_config.json

# --- Collecte des photos (iNaturalist) -------------------------------------
METZ_LATITUDE = 49.1193
METZ_LONGITUDE = 6.1757
METZ_RAYON_KM = 25  # rapport 10 : « photos d'oiseaux à 25 km de Metz »
EUROPE_PLACE_ID = 97391  # identifiant du lieu « Europe » sur iNaturalist

LICENCES = ("cc0", "cc-by", "cc-by-nc")  # licences Creative Commons acceptées, auteur conservé
TAILLE_PHOTO = "medium"  # 500 px de côté maximum, suffisant pour du 256 x 256

PHOTOS_EUROPE_PAR_ESPECE = 150  # espèces de Metz : apprentissage + validation + test
PHOTOS_METZ_PAR_ESPECE = 30  # espèces de Metz : lot « terrain messin », jamais appris
PHOTOS_REVISION_PAR_ESPECE = 30  # les 686 autres oiseaux, pour que le modèle ne les oublie pas
PHOTOS_SANS_OISEAU = 150  # classe « Unknown » : insectes, mammifères, plantes...
LABEL_SANS_OISEAU = "Unknown"  # nom de cette classe dans le modèle européen
MAX_OBSERVATIONS_PAR_OBSERVATEUR = 3  # par espèce et par zone, pour varier les photographes

PAUSE_API_S = 1.0  # iNaturalist demande au plus 60 requêtes par minute
PAUSE_TELECHARGEMENT_S = 0.1

# --- Répartition des photos -------------------------------------------------
PART_VALIDATION = 0.15
PART_TEST = 0.15
GRAINE = 2026  # même graine = même répartition et même entraînement

# --- Entraînement Birder ----------------------------------------------------
RESEAU = "regnet_y_1_6g"
TAG = "eu-common"  # poids de départ : regnet_y_1_6g_eu-common
TAILLE_IMAGE = 256
EPOQUES = 5  # la tête de départ sait déjà presque tout : quelques passages suffisent
TAILLE_PAQUET = 32  # photos traitées ensemble à chaque correction (« batch »)
TAUX_APPRENTISSAGE = 0.01  # plus faible que pour une tête neuve : on ajuste une tête déjà apprise
LISSAGE_ETIQUETTES = 0.1
NIVEAU_AUGMENTATION = 2

# --- Prétraitement de l'application (findabird/src/lib/birdModel.ts) --------
CROP_RATIO_APP = 1.14  # l'appli redimensionne à 256 x 1.14 = 292 px puis recadre 256
CENTER_CROP_BIRDER = 0.875  # même recadrage côté Birder : 256 / 0.875 = 292 px
SEUIL_CONFIANCE_APP = 0.5  # en dessous, l'appli affiche « Je ne suis pas sûr »
