"""Étape 5 : choisir la meilleure époque, puis la comparer au modèle européen d'origine.

Entrées : models/ (sauvegardes de l'étape 4), data/validation, data/testing, data/terrain
Sorties : resultats/evaluation.json et resultats/evaluation.md
Durée   : environ 25 minutes sur processeur
Lancer  : py etape5_evaluer.py

Le nouveau modèle et le modèle européen d'origine ont les mêmes 707 classes : on les compare
sur les mêmes photos, groupe par groupe.
- Espèces de Metz : les 20 espèces du rapport 10, là où l'on veut progresser
  (photos d'Europe du lot de test, et lot « terrain » pris près de Metz).
- Autres oiseaux : on vérifie que le modèle ne les a pas oubliés.
- Sans oiseau : la classe « Unknown ».

Les prédictions passent par birder.scripts.predict avec le même recadrage que l'appli
(--center-crop 0.875 --simple-crop, voir parametres.py).
"""

import json
from collections import Counter
from datetime import date

from birder.results.classification import Results

import parametres as P
from fab_ia.commandes import appareil_disponible, commande_prediction, epoques_sauvegardees, lancer
from fab_ia.especes import equivalences, lire_especes
from fab_ia.evaluation import (
    charger,
    comparer,
    fusionner_equivalents,
    meilleure_epoque,
    resumer,
    sous_ensemble,
    trouver_resultats,
)
from fab_ia.photos import lire_manifeste
from fab_ia.rapport import ecrire_rapport

GPU = appareil_disponible() == "cuda"
LOTS = ("training", "validation", "testing", "terrain")


def predire(epoque: int | None, dossier: str, prefixe: str) -> Results:
    """Lance la prédiction Birder sur un dossier et relit ses résultats (epoque=None : modèle européen)."""
    lancer(commande_prediction(P.RESEAU, P.TAG, epoque, dossier, prefixe, P.CENTER_CROP_BIRDER, GPU), P.DOSSIER)
    return charger(trouver_resultats(P.DOSSIER_RESULTATS_BIRDER, prefixe))


def main() -> None:
    especes_metz = lire_especes(P.FICHIER_ESPECES)
    equivalents = equivalences(especes_metz)  # {"Feral pigeon": "Rock pigeon"} : même espèce
    metz = {espece.label_modele for espece in especes_metz}
    sans_oiseau = {P.LABEL_SANS_OISEAU}
    autres = {espece.label_modele for espece in lire_especes(P.FICHIER_CATALOGUE)} - metz - sans_oiseau

    def groupe(resultats: Results, classes: set[str]) -> Results:
        return fusionner_equivalents(sous_ensemble(resultats, classes), equivalents)

    # 1. Choix de l'époque sur le lot de validation (rapport 10, « Choisir la version ») :
    #    moyenne du 1er choix sur les espèces de Metz et sur les autres oiseaux, pour ne pas
    #    retenir une époque qui progresse à Metz en oubliant le reste.
    epoques = epoques_sauvegardees(P.DOSSIER_MODELES, P.RESEAU, P.TAG)
    if not epoques:
        raise SystemExit("Aucune sauvegarde dans models/ : lancer d'abord etape4_entrainer.py")
    validation = {}
    for e in epoques:
        resultats = predire(e, "data/validation", f"validation_e{e}")
        s_metz, s_autres = resumer(groupe(resultats, metz), False), resumer(groupe(resultats, autres), False)
        validation[e] = {
            "top1": (s_metz["top1"] + s_autres["top1"]) / 2,
            "top3": (s_metz["top3"] + s_autres["top3"]) / 2,
            "top1_metz": s_metz["top1"],
            "top1_autres": s_autres["top1"],
        }
    retenue = meilleure_epoque(validation)
    print(f"Époque retenue : {retenue}")

    # 2. Le lot de test et le lot terrain ne servent qu'après ce choix, jamais pour régler le modèle
    compte = Counter(photo.ensemble for photo in lire_manifeste(P.MANIFESTE))
    evaluation = {
        "date": date.today().isoformat(),
        "photos": {lot: compte[lot] for lot in LOTS if compte[lot]},
        "validation_par_epoque": {str(e): s for e, s in validation.items()},
        "epoque_retenue": retenue,
    }
    groupes = (("metz", metz, True), ("autres", autres, False), ("sans_oiseau", sans_oiseau, False))
    for lot, dossier in (("test", "data/testing"), ("terrain", "data/terrain")):
        nouveau = predire(retenue, dossier, f"{lot}_nouveau")
        europeen = predire(None, dossier, f"{lot}_europeen")
        for nom, classes, detail in groupes:
            if not any(nouveau.label_names[label] in classes for label in nouveau.labels):
                continue  # le lot terrain ne contient que les espèces de Metz (Birder refuse un résultat vide)
            a, b = groupe(nouveau, classes), groupe(europeen, classes)
            evaluation[f"{lot}_{nom}"] = {
                "nouveau": resumer(a, detail),
                "europeen": resumer(b, detail),
                "comparaison": comparer(a, b),  # seulement_a : photos où seul le nouveau modèle a raison
            }

    P.EVALUATION_JSON.write_text(json.dumps(evaluation, ensure_ascii=False, indent=2), encoding="utf-8")
    ecrire_rapport(evaluation, {e.label_modele: e.nom_francais for e in especes_metz}, P.EVALUATION_MD)
    print(f"Résultats : {P.EVALUATION_MD}")


if __name__ == "__main__":
    main()
