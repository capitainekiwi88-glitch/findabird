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
from fab_ia.especes import equivalences, lire_especes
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
    especes = lire_especes(P.FICHIER_ESPECES)
    equivalents = equivalences(especes)
    metz = {espece.label_modele for espece in especes}
    autres = {espece.label_modele for espece in lire_especes(P.FICHIER_CATALOGUE)} - metz - {P.LABEL_SANS_OISEAU}
    modele = ModeleApp(P.DOSSIER_EXPORT_APP)
    test, terrain = P.DOSSIER_DATA / "testing", P.DOSSIER_DATA / "terrain"
    evaluation["app"] = {
        "test_metz": scores_dossier(modele.predire, test, metz, equivalents),
        "test_autres": scores_dossier(modele.predire, test, autres, equivalents),
        "terrain_metz": scores_dossier(modele.predire, terrain, metz, equivalents),
        # photos sans oiseau : part où l'appli afficherait un oiseau sans « Je ne suis pas sûr »
        "sans_oiseau": part_sure(modele.predire, test, P.SEUIL_CONFIANCE_APP, {P.LABEL_SANS_OISEAU}),
        "taille_onnx_mo": (P.DOSSIER_EXPORT_APP / "bird.onnx").stat().st_size / 1e6,
    }
    P.EVALUATION_JSON.write_text(json.dumps(evaluation, ensure_ascii=False, indent=2), encoding="utf-8")
    ecrire_rapport(evaluation, {e.label_modele: e.nom_francais for e in especes}, P.EVALUATION_MD)
    print(json.dumps(evaluation["app"], ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
