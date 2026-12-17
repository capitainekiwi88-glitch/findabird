"""Mise en forme des résultats dans resultats/evaluation.md (lisible directement sur GitHub)."""

from pathlib import Path

JEUX = (("test_europeen", "Test européen"), ("terrain_messin", "Terrain messin"))
MODELES = (("europeen_filtre", "RegNet européen filtré"), ("specialise", "RegNet spécialisé Metz"))


def pourcent(valeur: float) -> str:
    return f"{100 * valeur:.1f} %".replace(".", ",")  # écriture française : 93,0 %


def ecrire_rapport(evaluation: dict, noms_francais: dict[str, str], fichier: Path) -> None:
    """`noms_francais` associe le label du modèle au nom français (ex. « Great tit » -> « Mésange charbonnière »)."""
    lignes = [
        "# Résultats de l'entraînement",
        "",
        f"Fichier produit par les étapes 5 et 6 le {evaluation['date']} (ne pas modifier à la main).",
        "",
        "## Photos utilisées",
        "",
        "| Lot | Photos |",
        "|---|---:|",
    ]
    lignes += [f"| {lot} | {nombre} |" for lot, nombre in evaluation["photos"].items()]

    lignes += ["", "## Choix de l'époque (lot de validation)", "", "| Époque | 1er choix | Top 3 |", "|---:|---:|---:|"]
    for epoque, scores in evaluation["validation_par_epoque"].items():
        marque = " (retenue)" if int(epoque) == evaluation["epoque_retenue"] else ""
        lignes.append(f"| {epoque}{marque} | {pourcent(scores['top1'])} | {pourcent(scores['top3'])} |")

    lignes += [
        "",
        "## Comparaison avec le modèle européen filtré",
        "",
        "| Jeu d'essai | Modèle | Photos | 1er choix | Top 3 |",
        "|---|---|---:|---:|---:|",
    ]
    for cle_jeu, nom_jeu in JEUX:
        for cle_modele, nom_modele in MODELES:
            s = evaluation[cle_jeu][cle_modele]
            lignes.append(
                f"| {nom_jeu} | {nom_modele} | {s['photos']} | {pourcent(s['top1'])} | {pourcent(s['top3'])} |"
            )

    lignes += [
        "",
        "Modèle européen filtré : ses réponses sont limitées à nos 20 espèces, et une classe européenne qui",
        "désigne la même espèce qu'une des nôtres compte pour elle (« Feral pigeon » pour « Rock pigeon »).",
        "",
        "Le gain est-il dû au hasard ? (test de McNemar sur les mêmes photos, 1er choix)",
        "",
    ]
    for cle_jeu, nom_jeu in JEUX:
        c = evaluation[cle_jeu]["comparaison"]
        p_value = f"{c['p_value']:.3f}".replace(".", ",")
        verdict = "écart significatif" if c["p_value"] < 0.05 else "écart non significatif"
        lignes.append(
            f"- {nom_jeu} : seul le modèle spécialisé a raison sur {c['seulement_a']} photos, "
            f"seul le modèle européen sur {c['seulement_b']} ; p = {p_value} ({verdict})"
        )
    lignes += [
        "",
        "## Détail par espèce (1er choix, nombre de photos entre parenthèses)",
        "",
        "| Espèce | Test : filtré | Test : spécialisé | Terrain : filtré | Terrain : spécialisé |",
        "|---|---:|---:|---:|---:|",
    ]
    for label, nom in noms_francais.items():
        cellules = []
        for cle_jeu, _ in JEUX:
            for cle_modele, _ in MODELES:
                detail = evaluation[cle_jeu][cle_modele]["par_espece"].get(label)
                cellules.append(f"{pourcent(detail['top1'])} ({detail['photos']})" if detail else "–")
        lignes.append(f"| {nom} | " + " | ".join(cellules) + " |")

    lignes += ["", "## Confusions les plus fréquentes du modèle spécialisé (vraie espèce → réponse)", ""]
    for cle_jeu, nom_jeu in JEUX:
        for confusion in evaluation[cle_jeu]["specialise"]["confusions"]:
            vrai = noms_francais.get(confusion["espece"], confusion["espece"])
            predit = noms_francais.get(confusion["predite"], confusion["predite"])
            lignes.append(f"- {nom_jeu} : {vrai} → {predit} ({confusion['nombre']} photos)")

    if "app" in evaluation:
        lignes += _section_app(evaluation["app"])
    fichier.write_text("\n".join(lignes) + "\n", encoding="utf-8")


def _section_app(app: dict) -> list[str]:
    hors = app["hors_catalogue"]
    return [
        "",
        "## Vérification avec le modèle exporté (bird.onnx et prétraitement de l'appli)",
        "",
        "| Jeu d'essai | Photos | 1er choix | Top 3 |",
        "|---|---:|---:|---:|",
        *[
            f"| {nom} | {app[cle]['photos']} | {pourcent(app[cle]['top1'])} | {pourcent(app[cle]['top3'])} |"
            for cle, nom in JEUX
        ],
        "",
        f"Espèces hors catalogue : sur {hors['photos']} photos d'oiseaux que le modèle n'a pas appris, "
        f"{pourcent(hors['part_sure'])} reçoivent un score d'au moins {pourcent(hors['seuil'])} : "
        "l'appli afficherait alors une réponse fausse sans « Je ne suis pas sûr ».",
        "",
        f"Taille de bird.onnx : {app['taille_onnx_mo']:.0f} Mo.",
    ]
