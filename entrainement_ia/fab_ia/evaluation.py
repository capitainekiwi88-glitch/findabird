"""Scores calculés à partir des fichiers écrits par `birder.scripts.predict --save-results`.

La lecture et les métriques de base (premier choix, top 3) viennent de la
classe Results de Birder (doc : tools/results.md). On y ajoute seulement :
- la fusion des classes qui désignent la même espèce (« Feral pigeon » et « Rock pigeon »),
- le tri des photos par groupe (espèces de Metz, autres oiseaux, photos sans oiseau),
- le détail par espèce, les confusions les plus fréquentes et le test de McNemar,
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


def fusionner_equivalents(resultats: Results, equivalents: dict[str, str]) -> Results:
    """Une seule classe par espèce.

    Le modèle européen a deux classes pour le pigeon biset : « Rock pigeon » et « Feral pigeon »
    (Columba livia domestica est un Columba livia). Avec `equivalents` = {"Feral pigeon": "Rock pigeon"},
    on additionne leurs probabilités, on retire la colonne « Feral pigeon », et une photo rangée
    sous « Feral pigeon » compte comme « Rock pigeon ». Les deux modèles comparés passent par là.
    """
    if settings.NO_LABEL in resultats.labels:
        raise ValueError("certaines photos sont rangées sous un nom qui n'est pas une classe du modèle")
    noms = list(resultats.label_names)
    sorties = resultats.output.copy()
    for autre, cible in equivalents.items():
        if autre in noms and cible in noms:
            sorties[:, noms.index(cible)] += sorties[:, noms.index(autre)]
    gardees = [indice for indice, nom in enumerate(noms) if nom not in equivalents]
    classes = [noms[indice] for indice in gardees]
    labels = [classes.index(equivalents.get(noms[label], noms[label])) for label in resultats.labels]
    echantillons = resultats.to_dataframe()["sample"].to_list()
    return Results(echantillons, labels, classes, sorties[:, gardees])


def sous_ensemble(resultats: Results, classes: set[str]) -> Results:
    """Seulement les photos dont la vraie espèce est dans `classes` (le modèle garde toutes ses sorties)."""
    noms = list(resultats.label_names)
    masque = np.array([noms[label] in classes for label in resultats.labels], dtype=bool)
    echantillons = [s for s, garde in zip(resultats.to_dataframe()["sample"].to_list(), masque, strict=True) if garde]
    return Results(echantillons, resultats.labels[masque].tolist(), noms, resultats.output[masque])


def resumer(resultats: Results, detail_par_espece: bool = True) -> dict:
    """Premier choix, top 3, détail par espèce (si demandé) et confusions les plus fréquentes."""
    labels, predictions, noms = resultats.labels, resultats.predictions, resultats.label_names

    par_espece = {}
    for indice, nom in enumerate(noms if detail_par_espece else []):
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


def photos_du_dossier(dossier: Path, especes: set[str] | None = None) -> list[Path]:
    """Photos d'un dossier rangé par espèce (data/<lot>/<espèce>/<photo>), éventuellement de certaines espèces."""
    return [photo for photo in sorted(dossier.glob("*/*")) if especes is None or photo.parent.name in especes]


def scores_dossier(
    predire: Predicteur, dossier: Path, especes: set[str] | None = None, equivalents: dict[str, str] | None = None
) -> dict:
    """Premier choix et top 3 sur un dossier rangé par espèce (data/<lot>/<espèce>/<photo>).

    `equivalents` : classes qui désignent la même espèce (« Feral pigeon » compte comme « Rock pigeon »).
    """
    meme = (equivalents or {}).get
    photos = photos_du_dossier(dossier, especes)
    top1 = top3 = 0
    for photo in photos:
        espece = meme(photo.parent.name, photo.parent.name)
        propositions = [meme(nom, nom) for nom, _ in predire(photo)]
        top1 += propositions[:1] == [espece]
        top3 += espece in propositions[:3]
    total = max(len(photos), 1)
    return {"photos": len(photos), "top1": top1 / total, "top3": top3 / total}


def part_sure(predire: Predicteur, dossier: Path, seuil: float, especes: set[str] | None = None) -> dict:
    """Part des photos dont la première proposition atteint le seuil où l'appli ne doute plus."""
    scores = [predire(photo)[0][1] for photo in photos_du_dossier(dossier, especes)]
    return {"photos": len(scores), "seuil": seuil, "part_sure": sum(s >= seuil for s in scores) / max(len(scores), 1)}
