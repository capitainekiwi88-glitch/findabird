"""Étape 4 : réentraîner la dernière couche du modèle européen avec Birder.

Entrées : data/training et data/validation
Sortie  : models/regnet_y_1_6g_eu-common_<époque>.pt (une sauvegarde par époque)
Durée   : environ 17 minutes sur un processeur à 4 cœurs, quelques minutes avec une carte graphique
Lancer  : py etape4_entrainer.py

Au premier lancement, Birder télécharge les poids européens de départ
(models/regnet_y_1_6g_eu-common.pt, 42 Mo).
"""

import torch
from birder.common import fs_ops

import parametres as P
from fab_ia.commandes import (
    ReglagesEntrainement,
    appareil_disponible,
    commande_entrainement,
    commande_telechargement_poids,
    epoques_sauvegardees,
    lancer,
)


def main() -> None:
    # Les sauvegardes d'un entraînement précédent fausseraient le choix de l'époque à l'étape 5.
    for fichier in epoques_sauvegardees(P.DOSSIER_MODELES, P.RESEAU, P.TAG).values():
        fichier.unlink()

    # Poids de départ, puis la normalisation des couleurs avec laquelle ils ont été appris :
    # le corps figé doit voir les images comme pendant son apprentissage.
    poids_depart = P.DOSSIER_MODELES / f"{P.RESEAU}_{P.TAG}.pt"
    if not poids_depart.exists():  # download-model s'arrête en erreur si le fichier existe déjà
        lancer(commande_telechargement_poids(P.RESEAU, P.TAG), P.DOSSIER)
    _, depart = fs_ops.load_model(torch.device("cpu"), P.RESEAU, path=poids_depart, tag=P.TAG, inference=True)

    reglages = ReglagesEntrainement(
        reseau=P.RESEAU,
        tag=P.TAG,
        taille=P.TAILLE_IMAGE,
        epoques=P.EPOQUES,
        taille_paquet=P.TAILLE_PAQUET,
        taux_apprentissage=P.TAUX_APPRENTISSAGE,
        lissage=P.LISSAGE_ETIQUETTES,
        niveau_augmentation=P.NIVEAU_AUGMENTATION,
        graine=P.GRAINE,
        appareil=appareil_disponible(),
        rgb_moyenne=tuple(depart.rgb_stats["mean"]),
        rgb_ecart_type=tuple(depart.rgb_stats["std"]),
    )
    print(f"Entraînement sur : {reglages.appareil}")
    lancer(commande_entrainement(reglages), P.DOSSIER)
    print(f"Sauvegardes : {list(epoques_sauvegardees(P.DOSSIER_MODELES, P.RESEAU, P.TAG))}")


if __name__ == "__main__":
    main()
