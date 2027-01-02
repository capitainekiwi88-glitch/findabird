"""Commandes Birder, écrites comme dans la documentation officielle de Birder.

Chaque fonction renvoie la commande sous forme de liste (et non de texte à
découper) : elle fonctionne de la même façon sous Windows et sous Linux.
`lancer` l'exécute depuis le dossier entrainement_ia/, là où Birder attend
data/, models/ et results/.

Documentation : https://github.com/birder-project/birder/tree/main/docs
"""

import os
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

PYTHON = sys.executable  # le Python de l'environnement virtuel en cours


@dataclass(frozen=True)
class ReglagesEntrainement:
    reseau: str
    tag: str
    taille: int
    epoques: int
    taille_paquet: int
    taux_apprentissage: float
    lissage: float
    niveau_augmentation: int
    graine: int
    appareil: str  # « cpu » ou « cuda » (carte graphique NVIDIA)
    rgb_moyenne: tuple[float, ...]  # normalisation des couleurs avec laquelle les poids de départ ont été appris
    rgb_ecart_type: tuple[float, ...]


def commande_entrainement(r: ReglagesEntrainement) -> list[str]:
    """Réentraîne la dernière couche des poids européens, sans changer leurs classes.

    Sans --reset-head, Birder garde la couche de sortie publiée (707 classes) et vérifie que
    data/training contient exactement les mêmes classes (doc Birder : training_scripts.md,
    et la recette « Intermediate training: fine-tuning » de training.md).
    """
    return [
        PYTHON, "-m", "birder.scripts.train",
        "--network", r.reseau,
        "--tag", r.tag,
        "--pretrained",  # part des poids publiés <reseau>_<tag>, téléchargés s'ils sont absents
        "--allow-empty",  # accepte une classe sans photo d'apprentissage (espèce rare sur iNaturalist)
        "--freeze-body",  # gèle tout le réseau sauf la couche de sortie...
        "--freeze-bn",  # ...y compris les statistiques de normalisation (BatchNorm) du corps
        "--size", str(r.taille),
        "--epochs", str(r.epoques),
        "--batch-size", str(r.taille_paquet),
        "--lr", str(r.taux_apprentissage),
        "--lr-scheduler", "cosine",
        "--aug-level", str(r.niveau_augmentation),
        "--smoothing-alpha", str(r.lissage),
        "--save-frequency", "1",  # une sauvegarde par époque, pour choisir la meilleure ensuite
        "--seed", str(r.graine),
        "--rgb-mean", *map(str, r.rgb_moyenne),  # sinon Birder prend sa normalisation par défaut,
        "--rgb-std", *map(str, r.rgb_ecart_type),  # différente de celle des poids européens
        "--device", r.appareil,
        "--data-path", "data/training",
        "--val-path", "data/validation",
    ]  # fmt: skip


def commande_telechargement_poids(reseau: str, tag: str) -> list[str]:
    """Télécharge les poids publiés dans models/ s'ils n'y sont pas déjà (doc : pretrained_models.md)."""
    return [PYTHON, "-m", "birder.tools", "download-model", f"{reseau}_{tag}"]


def commande_prediction(
    reseau: str, tag: str, epoque: int | None, dossier_images: str, prefixe: str, center_crop: float, gpu: bool
) -> list[str]:
    """Prédit toutes les images d'un dossier et enregistre les résultats dans results/ (doc : inference.md)."""
    commande = [PYTHON, "-m", "birder.scripts.predict", "--network", reseau, "--tag", tag]
    if epoque is not None:  # sans époque : les poids publiés (le modèle européen d'origine)
        commande += ["--epoch", str(epoque)]
    commande += ["--center-crop", str(center_crop), "--simple-crop", "--save-results", "--prefix", prefixe]
    commande += ["--num-workers", str(min(8, os.cpu_count() or 1))]  # pas plus de processus que de cœurs
    if gpu:
        commande.append("--gpu")
    return commande + [dossier_images]


def commande_conversion_onnx(reseau: str, tag: str, epoque: int) -> list[str]:
    """Convertit une époque sauvegardée au format ONNX (doc : tools/convert-model.md)."""
    return [
        PYTHON, "-m", "birder.tools", "convert-model",
        "--network", reseau, "--tag", tag, "--epoch", str(epoque), "--onnx",
        "--force",  # remplace l'export d'un lancement précédent (sinon Birder s'arrête)
    ]  # fmt: skip


def epoques_sauvegardees(dossier_modeles: Path, reseau: str, tag: str) -> dict[int, Path]:
    """Sauvegardes écrites par l'entraînement : models/<reseau>_<tag>_<époque>.pt."""
    sauvegardes = {}
    for fichier in dossier_modeles.glob(f"{reseau}_{tag}_*.pt"):
        fin = fichier.stem.removeprefix(f"{reseau}_{tag}_")
        if fin.isdigit():  # ignore par exemple les fichiers « _3_states.pt » de reprise
            sauvegardes[int(fin)] = fichier
    return dict(sorted(sauvegardes.items()))


def appareil_disponible() -> str:
    import torch  # importé ici : seules les étapes 4 et 5 en ont besoin

    return "cuda" if torch.cuda.is_available() else "cpu"


def lancer(commande: list[str], dossier: Path) -> None:
    print(">", " ".join(commande[1:]))  # on affiche la commande sans le chemin de Python
    subprocess.run(commande, cwd=dossier, check=True)
