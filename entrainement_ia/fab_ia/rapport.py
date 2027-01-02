"""Mise en forme des résultats dans resultats/evaluation.md (lisible directement sur GitHub)."""

from pathlib import Path

# Groupes de photos comparés à l'étape 5 (clé dans evaluation.json, nom affiché)
GROUPES = (
    ("test_metz", "Espèces de Metz, test (photos d'Europe)"),
    ("terrain_metz", "Espèces de Metz, terrain (photos prises près de Metz)"),
    ("test_autres", "Autres oiseaux, test (ne pas les oublier)"),
    ("test_sans_oiseau", "Sans oiseau (classe « Unknown »), test"),
)
DETAIL = (("test_metz", "Test"), ("terrain_metz", "Terrain"))
APP = (
    ("test_metz", "Espèces de Metz, test"),
    ("terrain_metz", "Espèces de Metz, terrain"),
    ("test_autres", "Autres oiseaux, test"),
)


def pourcent(valeur: float) -> str:
    return f"{100 * valeur:.1f} %".replace(".", ",")  # écriture française : 93,0 %


def ecrire_rapport(evaluation: dict, noms_francais: dict[str, str], fichier: Path) -> None:
    """`noms_francais` associe le label du modèle au nom français (ex. « Great tit » -> « Mésange charbonnière »)."""
    groupes = [(cle, nom) for cle, nom in GROUPES if cle in evaluation]
    lignes = [
        "# Résultats de l'entraînement",
        "",
        f"Fichier produit par les étapes 5 et 6 le {evaluation['date']} (ne pas modifier à la main).",
        "",
        "Le nouveau modèle garde les 707 classes du modèle européen (706 oiseaux et « Unknown ») ; il est",
        "comparé au modèle européen d'origine sur les mêmes photos. « Feral pigeon » et « Rock pigeon »",
        "désignent la même espèce (pigeon biset) : leurs scores sont additionnés pour les deux modèles.",
        "",
        "## Photos utilisées",
        "",
        "| Lot | Photos |",
        "|---|---:|",
    ]
    lignes += [f"| {lot} | {nombre} |" for lot, nombre in evaluation["photos"].items()]

    lignes += [
        "",
        "## Choix de l'époque (lot de validation, 1er choix)",
        "",
        "| Époque | Espèces de Metz | Autres oiseaux | Moyenne (critère) |",
        "|---:|---:|---:|---:|",
    ]
    for epoque, s in evaluation["validation_par_epoque"].items():
        marque = " (retenue)" if int(epoque) == evaluation["epoque_retenue"] else ""
        lignes.append(
            f"| {epoque}{marque} | {pourcent(s['top1_metz'])} | {pourcent(s['top1_autres'])} | {pourcent(s['top1'])} |"
        )

    lignes += [
        "",
        "## Comparaison avec le modèle européen d'origine",
        "",
        "| Groupe | Photos | 1er choix : européen | 1er choix : nouveau | Top 3 : européen | Top 3 : nouveau |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    for cle, nom in groupes:
        e, n = evaluation[cle]["europeen"], evaluation[cle]["nouveau"]
        lignes.append(
            f"| {nom} | {n['photos']} | {pourcent(e['top1'])} | {pourcent(n['top1'])} "
            f"| {pourcent(e['top3'])} | {pourcent(n['top3'])} |"
        )

    lignes += ["", "L'écart est-il dû au hasard ? (test de McNemar sur les mêmes photos, 1er choix)", ""]
    for cle, nom in groupes:
        c = evaluation[cle]["comparaison"]
        p_value = f"{c['p_value']:.3f}".replace(".", ",")
        verdict = "écart significatif" if c["p_value"] < 0.05 else "écart non significatif"
        lignes.append(
            f"- {nom} : seul le nouveau modèle a raison sur {c['seulement_a']} photos, "
            f"seul le modèle européen sur {c['seulement_b']} ; p = {p_value} ({verdict})"
        )

    lignes += [
        "",
        "## Détail des espèces de Metz (1er choix, nombre de photos entre parenthèses)",
        "",
        "| Espèce | Test : européen | Test : nouveau | Terrain : européen | Terrain : nouveau |",
        "|---|---:|---:|---:|---:|",
    ]
    for label, nom in noms_francais.items():
        cellules = []
        for cle, _ in DETAIL:
            for modele in ("europeen", "nouveau"):
                detail = evaluation.get(cle, {}).get(modele, {}).get("par_espece", {}).get(label)
                cellules.append(f"{pourcent(detail['top1'])} ({detail['photos']})" if detail else "–")
        lignes.append(f"| {nom} | " + " | ".join(cellules) + " |")

    lignes += ["", "## Confusions les plus fréquentes du nouveau modèle (vraie espèce → réponse)", ""]
    for cle, nom in groupes:
        for confusion in evaluation[cle]["nouveau"]["confusions"]:
            vrai = noms_francais.get(confusion["espece"], confusion["espece"])
            predit = noms_francais.get(confusion["predite"], confusion["predite"])
            lignes.append(f"- {nom} : {vrai} → {predit} ({confusion['nombre']} photos)")

    if "app" in evaluation:
        lignes += _section_app(evaluation["app"])
    fichier.write_text("\n".join(lignes) + "\n", encoding="utf-8")


def _section_app(app: dict) -> list[str]:
    sans = app["sans_oiseau"]
    return [
        "",
        "## Vérification avec le modèle exporté (bird.onnx et prétraitement de l'appli)",
        "",
        "| Groupe | Photos | 1er choix | Top 3 |",
        "|---|---:|---:|---:|",
        *[
            f"| {nom} | {app[cle]['photos']} | {pourcent(app[cle]['top1'])} | {pourcent(app[cle]['top3'])} |"
            for cle, nom in APP
        ],
        "",
        f"Photos sans oiseau : sur {sans['photos']} photos, {pourcent(sans['part_sure'])} reçoivent pour un oiseau "
        f"un score d'au moins {pourcent(sans['seuil'])} : l'appli afficherait alors un oiseau sans "
        "« Je ne suis pas sûr ».",
        "",
        f"Taille de bird.onnx : {app['taille_onnx_mo']:.0f} Mo.",
    ]
