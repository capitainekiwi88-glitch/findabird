"""Prédire « comme l'appli » : bird.onnx avec le prétraitement de findabird/src/lib/birdModel.ts.

Sert à vérifier l'export, à estimer ce que l'appli obtiendra (mêmes calculs que
birdModel.ts, refaits en Python ; le téléphone redimensionne et recompresse avec ses
propres outils) et à comparer une même photo sur PC et sur téléphone (rapport 10).
"""

import json
import math
from pathlib import Path

import numpy as np
import onnxruntime
from PIL import Image, ImageOps


class ModeleApp:
    def __init__(self, dossier: Path) -> None:
        """`dossier` contient bird.onnx, labels.json et model_config.json."""
        self.session = onnxruntime.InferenceSession(str(dossier / "bird.onnx"))
        self.labels = json.loads((dossier / "labels.json").read_text(encoding="utf-8"))
        config = json.loads((dossier / "model_config.json").read_text(encoding="utf-8"))
        self.taille = config["size"]
        self.crop_ratio = config["crop_ratio"]
        self.moyenne = np.array(config["mean"], dtype=np.float32)
        self.ecart_type = np.array(config["std"], dtype=np.float32)

    def predire(self, chemin: Path, nombre: int = 3) -> list[tuple[str, float]]:
        """Les espèces les plus probables, comme identify() dans birdModel.ts."""
        image = ImageOps.exif_transpose(Image.open(chemin)).convert("RGB")  # photo remise à l'endroit
        tenseur = pretraiter(image, self.taille, self.crop_ratio, self.moyenne, self.ecart_type)
        entree = self.session.get_inputs()[0].name
        logits = self.session.run(None, {entree: tenseur})[0][0]
        probabilites = np.exp(logits - logits.max())
        probabilites /= probabilites.sum()
        classement = [(self.labels[i], float(probabilites[i])) for i in np.argsort(-probabilites)]
        return [(espece, score) for espece, score in classement if espece != "Unknown"][:nombre]


def pretraiter(
    image: Image.Image, taille: int, crop_ratio: float, moyenne: np.ndarray, ecart_type: np.ndarray
) -> np.ndarray:
    """Mêmes calculs que preprocess() dans birdModel.ts.

    1. redimensionner pour que le petit côté fasse taille x crop_ratio (256 x 1.14 = 292 px)
    2. garder le carré central de taille x taille
    3. ramener chaque couleur entre 0 et 1, puis la normaliser avec la moyenne et l'écart-type du modèle
    """
    largeur, hauteur = image.size
    k = arrondi_js(taille * crop_ratio) / min(largeur, hauteur)
    largeur, hauteur = arrondi_js(largeur * k), arrondi_js(hauteur * k)
    image = image.resize((largeur, hauteur), Image.Resampling.BILINEAR)
    gauche, haut = (largeur - taille) // 2, (hauteur - taille) // 2
    image = image.crop((gauche, haut, gauche + taille, haut + taille))

    pixels = np.asarray(image, dtype=np.float32) / 255
    pixels = (pixels - moyenne) / ecart_type
    return pixels.transpose(2, 0, 1)[np.newaxis]  # forme [1, 3, S, S], comme le Tensor de l'appli


def arrondi_js(valeur: float) -> int:
    """Math.round de JavaScript (0,5 arrondi vers le haut), différent de round() en Python."""
    return math.floor(valeur + 0.5)
