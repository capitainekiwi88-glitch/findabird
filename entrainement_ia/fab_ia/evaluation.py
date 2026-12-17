"""Scores calculés à partir des fichiers écrits par `birder.scripts.predict --save-results`.

La lecture et les métriques de base (premier choix, top 3) viennent de la
classe Results de Birder (doc : tools/results.md). On y ajoute seulement :
- la restriction du modèle européen à nos espèces (comparaison du rapport 10),
- le détail par espèce et les confusions les plus fréquentes,
- le choix de la meilleure époque.
"""

from collections import Counter
from pathlib import Path
from typing import Callable

import numpy as np
from birder.conf import settings
from birder.results.classification import Results
from scipy.stats import binomtest


def trouver_resultats(dossier: Path, prefixe: str) -> Path:
    """Fichier écrit par predict avec `--prefix <prefixe>` (le plus récent s'il y en a plusieurs)."""
    fichiers = sorted(dossier.glob(f"{prefixe}_*.csv"), key=lambda fichier: fichier.stat().st_mtime)
    if not fichiers:
        raise FileNotFoundError(f"aucun résultat Birder « {prefixe}_*.csv » dans {dossier}")
    return fichiers[-1]


def charger(fichier: Path) -> Results:
    return Results.load(str(fichier))


def restreindre(resultats: Results, classes: list[str], equivalents: dict[str, str] | None = None) -> Results:
    """Ne garde que les sorties de nos espèces : le modèle européen « filtré » du rapport 10.

    `equivalents` ajoute d'abord la probabilité des classes qui désignent la même espèce qu'une
    des nôtres (« Feral pigeon » -> « Rock pigeon »). Les probabilités sont ensuite renormalisées.
    """
    if settings.NO_LABEL in resultats.labels:
        raise ValueError("certaines photos sont rangées sous un nom qui n'est pas une classe du modèle")
    manquantes = [classe for classe in classes if classe not in resultats.label_names]
    if manquantes:
        raise ValueError(f"espèces absentes du modèle : {manquantes}")

    sorties = resultats.output.copy()
    for autre, cible in (equivalents or {}).items():
        if autre in resultats.label_names:
            sorties[:, resultats.label_names.index(cible)] += sorties[:, resultats.label_names.index(autre)]
    colonnes = [resultats.label_names.index(classe) for classe in classes]
    sorties = sorties[:, colonnes]
    sorties = sorties / sorties.sum(axis=1, keepdims=True)
    labels = [classes.index(resultats.label_names[label]) for label in resultats.labels]
    echantillons = resultats.to_dataframe()["sample"].to_list()
    return Results(echantillons, labels, classes, sorties)


def resumer(resultats: Results) -> dict:
    """Premier choix, top 3, détail par espèce et confusions les plus fréquentes."""
    labels, predictions, noms = resultats.labels, resultats.predictions, resultats.label_names

    par_espece = {}
    for indice, nom in enumerate(noms):
        masque = labels == indice
        if masque.any():
            par_espece[nom] = {"photos": int(masque.sum()), "top1": float(np.mean(predictions[masque] == indice))}

    erreurs = Counter(
        (noms[vrai], noms[predit]) for vrai, predit in zip(labels, predictions, strict=True) if vrai != predit
    )
    return {
        "photos": len(resultats),
        "top1": float(resultats.accuracy),
        "top3": float(resultats.top_k),
        "par_espece": par_espece,
        "confusions": [
            {"espece": vrai, "predite": predit, "nombre": nombre} for (vrai, predit), nombre in erreurs.most_common(5)
        ],
    }


def comparer(a: Results, b: Results) -> dict:
    """Compare deux modèles sur les mêmes photos, au 1er choix (test de McNemar exact).

    Seules comptent les photos où un modèle a raison et l'autre tort. Si les deux modèles se
    valaient, ces photos se partageraient à peu près moitié-moitié ; la p-value dit à quel point
    l'écart observé serait surprenant dans ce cas (en dessous de 0,05 : écart significatif).
    """
    assert a.to_dataframe()["sample"].to_list() == b.to_dataframe()["sample"].to_list(), "photos différentes"
    juste_a, juste_b = a.predictions == a.labels, b.predictions == b.labels
    seulement_a, seulement_b = int(np.sum(juste_a & ~juste_b)), int(np.sum(~juste_a & juste_b))
    discordantes = seulement_a + seulement_b
    p_value = binomtest(seulement_a, discordantes, 0.5).pvalue if discordantes else 1.0
    return {"seulement_a": seulement_a, "seulement_b": seulement_b, "p_value": float(p_value)}


def meilleure_epoque(scores_validation: dict[int, dict]) -> int:
    """Meilleur premier choix en validation ; à égalité, meilleur top 3, puis l'époque la plus ancienne."""
    return max(scores_validation, key=lambda e: (scores_validation[e]["top1"], scores_validation[e]["top3"], -e))


# --- Évaluation « comme l'appli » (modèle exporté, voir modele_app.py) ----------
Predicteur = Callable[[Path], list[tuple[str, float]]]  # photo -> [(espèce, score), ...] du plus probable au moins


def scores_dossier(predire: Predicteur, dossier: Path) -> dict:
    """Premier choix et top 3 sur un dossier rangé par espèce (data/<lot>/<espèce>/<photo>)."""
    photos = sorted(dossier.glob("*/*"))
    top1 = top3 = 0
    for photo in photos:
        espece = photo.parent.name
        propositions = [nom for nom, _ in predire(photo)]
        top1 += propositions[:1] == [espece]
        top3 += espece in propositions[:3]
    total = max(len(photos), 1)
    return {"photos": len(photos), "top1": top1 / total, "top3": top3 / total}


def part_sure(predire: Predicteur, dossier: Path, seuil: float) -> dict:
    """Part des photos dont la première proposition atteint le seuil où l'appli ne doute plus."""
    scores = [predire(photo)[0][1] for photo in sorted(dossier.glob("*/*"))]
    return {"photos": len(scores), "seuil": seuil, "part_sure": sum(s >= seuil for s in scores) / max(len(scores), 1)}
