"""Étape 6 : exporter l'époque retenue pour l'appli, puis la vérifier comme l'appli l'utilisera.

Entrées : resultats/evaluation.json (époque retenue) et models/
Sorties : resultats/app/bird.onnx, resultats/app/labels.json, resultats/app/model_config.json
          + une section « appli » dans resultats/evaluation.json et evaluation.md
Lancer  : py etape6_exporter.py
Ensuite : copier les trois fichiers de resultats/app/ dans findabird/assets/
"""

import json

import birder
import torch
from birder.common import fs_ops

import parametres as P
from fab_ia.commandes import commande_conversion_onnx, lancer
from fab_ia.especes import lire_especes
from fab_ia.evaluation import part_sure, scores_dossier
from fab_ia.export_app import contenu_config, contenu_labels, ecrire_fichiers_app
from fab_ia.modele_app import ModeleApp
from fab_ia.rapport import ecrire_rapport


def main() -> None:
    evaluation = json.loads(P.EVALUATION_JSON.read_text(encoding="utf-8"))
    epoque = evaluation["epoque_retenue"]

    # 1. Conversion ONNX par Birder, puis les deux fichiers JSON (comme findabird/export_assets.py)
    lancer(commande_conversion_onnx(P.RESEAU, P.TAG, epoque), P.DOSSIER)
    sauvegarde = P.DOSSIER_MODELES / f"{P.RESEAU}_{P.TAG}_{epoque}.pt"
    _, infos = fs_ops.load_model(torch.device("cpu"), P.RESEAU, path=sauvegarde, tag=P.TAG, inference=True)
    taille = birder.get_size_from_signature(infos.signature)[0]
    modele_onnx = P.DOSSIER_MODELES / f"{P.RESEAU}_{P.TAG}_{epoque}.onnx"
    ecrire_fichiers_app(
        modele_onnx,
        contenu_labels(infos.class_to_idx),
        contenu_config(taille, P.CROP_RATIO_APP, infos.rgb_stats),
        P.DOSSIER_EXPORT_APP,
    )
    print(f"Fichiers de l'appli : {P.DOSSIER_EXPORT_APP}")

    # 2. Vérification avec bird.onnx et une copie Python du prétraitement de l'appli
    modele = ModeleApp(P.DOSSIER_EXPORT_APP)
    evaluation["app"] = {
        "test_europeen": scores_dossier(modele.predire, P.DOSSIER_DATA / "testing"),
        "terrain_messin": scores_dossier(modele.predire, P.DOSSIER_DATA / "terrain"),
        "hors_catalogue": part_sure(modele.predire, P.DOSSIER_DATA / "hors_catalogue", P.SEUIL_CONFIANCE_APP),
        "taille_onnx_mo": (P.DOSSIER_EXPORT_APP / "bird.onnx").stat().st_size / 1e6,
    }
    P.EVALUATION_JSON.write_text(json.dumps(evaluation, ensure_ascii=False, indent=2), encoding="utf-8")
    especes = lire_especes(P.FICHIER_ESPECES)
    ecrire_rapport(evaluation, {e.label_modele: e.nom_francais for e in especes}, P.EVALUATION_MD)
    print(json.dumps(evaluation["app"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
