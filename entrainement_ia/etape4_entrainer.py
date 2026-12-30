"""Étape 4 : réentraîner la dernière couche du modèle européen avec Birder, en gardant ses 707 classes.

Entrées : data/training et data/validation
Sortie  : models/regnet_y_1_6g_eu-common_<époque>.pt (une sauvegarde par époque)
Durée   : environ 1 h 15 sur un processeur à 4 cœurs, beaucoup moins avec une carte graphique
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
from fab_ia.especes import lire_especes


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

    # Sans --reset-head, Birder exige exactement les classes du modèle : on le vérifie avec un message clair
    classes_modele = set(depart.class_to_idx)
    classes_catalogue = {espece.label_modele for espece in lire_especes(P.FICHIER_CATALOGUE)}
    if classes_modele != classes_catalogue:
        raise SystemExit(
            "config/catalogue.csv ne correspond pas aux classes du modèle européen : "
            f"absentes du catalogue {sorted(classes_modele - classes_catalogue)}, "
            f"inconnues du modèle {sorted(classes_catalogue - classes_modele)}"
        )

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
