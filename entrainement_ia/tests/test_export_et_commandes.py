import numpy as np
from PIL import Image

from fab_ia.commandes import (
    ReglagesEntrainement,
    commande_conversion_onnx,
    commande_entrainement,
    epoques_sauvegardees,
)
from fab_ia.export_app import contenu_config, contenu_labels
from fab_ia.modele_app import arrondi_js, pretraiter


def test_labels_dans_l_ordre_des_sorties():
    assert contenu_labels({"Great tit": 1, "Common blackbird": 0}) == ["Common blackbird", "Great tit"]


def test_config_au_format_de_l_appli():
    config = contenu_config(256, 1.14, {"mean": (0.5, 0.5, 0.5), "std": (0.25, 0.25, 0.25)})
    assert config == {"size": 256, "crop_ratio": 1.14, "mean": [0.5] * 3, "std": [0.25] * 3}


def test_pretraitement_comme_l_appli():
    image = Image.new("RGB", (600, 400), (255, 0, 128))
    tenseur = pretraiter(image, 256, 1.14, np.array([0.5] * 3, dtype=np.float32), np.array([0.5] * 3, dtype=np.float32))
    assert tenseur.shape == (1, 3, 256, 256)
    assert np.allclose(tenseur[0, :, 0, 0], [1.0, -1.0, 128 / 255 * 2 - 1], atol=1e-2)


def test_pretraitement_redimensionne_puis_recadre_au_centre():
    # 600 x 400 : moitié gauche rouge, moitié droite bleue
    image = Image.new("RGB", (600, 400), (255, 0, 0))
    image.paste((0, 0, 255), (300, 0, 600, 400))
    zero, un = np.zeros(3, dtype=np.float32), np.ones(3, dtype=np.float32)
    tenseur = pretraiter(image, 256, 1.14, zero, un)[0]
    # petit côté 400 -> 292, donc 600 -> 438 ; carré de 256 pris à partir de x = 91 :
    # la frontière (x = 219 dans l'image réduite) tombe au milieu du carré, colonne 128
    rouge = tenseur[0, 128]
    assert rouge[120] > 0.9 and rouge[136] < 0.1
    assert abs(int(np.argmin(rouge > 0.5)) - 128) <= 1


def test_arrondi_comme_javascript():
    assert (arrondi_js(2.5), arrondi_js(291.84), arrondi_js(3.49)) == (3, 292, 3)


def test_commande_entrainement_garde_les_707_classes():
    moyenne, ecart_type = (0.5248, 0.5372, 0.5086), (0.2135, 0.2103, 0.2622)
    reglages = ReglagesEntrainement(
        "regnet_y_1_6g", "eu-common", 256, 10, 32, 0.025, 0.1, 2, 2026, "cpu", moyenne, ecart_type
    )
    commande = commande_entrainement(reglages)
    assert {"--pretrained", "--allow-empty", "--freeze-body", "--freeze-bn"} <= set(commande)
    assert "--reset-head" not in commande  # on garde la couche de sortie du modèle européen
    assert commande[commande.index("--size") + 1] == "256"
    assert commande[commande.index("--device") + 1] == "cpu"
    i = commande.index("--rgb-mean")  # la normalisation des poids de départ, pas celle par défaut de Birder
    assert commande[i + 1 : i + 4] == ["0.5248", "0.5372", "0.5086"]


def test_epoques_sauvegardees(tmp_path):
    for nom in ("regnet_y_1_6g_eu-common.pt", "regnet_y_1_6g_eu-common_1.pt", "regnet_y_1_6g_eu-common_10.pt",
                "regnet_y_1_6g_eu-common_2_states.pt"):  # fmt: skip
        (tmp_path / nom).write_bytes(b"")
    assert list(epoques_sauvegardees(tmp_path, "regnet_y_1_6g", "eu-common")) == [1, 10]


def test_conversion_onnx_relancable():
    commande = commande_conversion_onnx("regnet_y_1_6g", "eu-common", 8)
    assert commande[commande.index("--epoch") + 1] == "8"
    assert "--onnx" in commande and "--force" in commande  # --force : remplace un export précédent
