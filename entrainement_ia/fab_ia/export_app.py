"""Les trois fichiers que l'appli charge (findabird/src/lib/birdModel.ts) :

    bird.onnx          le modèle converti par Birder
    labels.json        le nom de chaque sortie du modèle, dans l'ordre des sorties
    model_config.json  taille de l'image, recadrage, moyenne et écart-type des couleurs

Même format que findabird/export_assets.py, pour que l'appli n'ait rien à changer.
"""

import json
import shutil
from pathlib import Path


def contenu_labels(class_to_idx: dict[str, int]) -> list[str]:
    """Liste des noms rangés par numéro de sortie (class_to_idx vient du modèle entraîné)."""
    labels = [""] * len(class_to_idx)
    for nom, indice in class_to_idx.items():
        labels[indice] = nom
    return labels


def contenu_config(taille: int, crop_ratio: float, rgb_stats: dict) -> dict:
    return {"size": taille, "crop_ratio": crop_ratio, "mean": list(rgb_stats["mean"]), "std": list(rgb_stats["std"])}


def ecrire_fichiers_app(modele_onnx: Path, labels: list[str], config: dict, dossier: Path) -> None:
    dossier.mkdir(parents=True, exist_ok=True)
    shutil.copy2(modele_onnx, dossier / "bird.onnx")
    (dossier / "labels.json").write_text(json.dumps(labels, ensure_ascii=False), encoding="utf-8")
    (dossier / "model_config.json").write_text(json.dumps(config), encoding="utf-8")
