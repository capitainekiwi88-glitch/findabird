"""Étape 5 : choisir la meilleure époque, puis la comparer au modèle européen filtré.

Entrées : models/ (sauvegardes de l'étape 4), data/validation, data/testing, data/terrain
Sorties : resultats/evaluation.json et resultats/evaluation.md
Durée   : environ 5 minutes sur processeur
Lancer  : py etape5_evaluer.py

Toutes les prédictions passent par birder.scripts.predict avec le même recadrage
que l'appli (--center-crop 0.875 --simple-crop, voir parametres.py).
"""

import json
from collections import Counter
from datetime import date

from birder.results.classification import Results

import parametres as P
from fab_ia.commandes import appareil_disponible, commande_prediction, epoques_sauvegardees, lancer
from fab_ia.especes import equivalences, lire_especes
from fab_ia.evaluation import charger, comparer, meilleure_epoque, restreindre, resumer, trouver_resultats
from fab_ia.photos import lire_manifeste
from fab_ia.rapport import ecrire_rapport

GPU = appareil_disponible() == "cuda"
LOTS = ("training", "validation", "testing", "terrain", "hors_catalogue")


def predire(epoque: int | None, dossier: str, prefixe: str) -> Results:
    """Lance la prédiction Birder sur un dossier et relit ses résultats (epoque=None : modèle européen)."""
    lancer(commande_prediction(P.RESEAU, P.TAG, epoque, dossier, prefixe, P.CENTER_CROP_BIRDER, GPU), P.DOSSIER)
    return charger(trouver_resultats(P.DOSSIER_RESULTATS_BIRDER, prefixe))


def main() -> None:
    especes = lire_especes(P.FICHIER_ESPECES)
    classes = sorted(espece.label_modele for espece in especes)

    # 1. Choix de l'époque sur le lot de validation (rapport 10, « Choisir la version »)
    epoques = epoques_sauvegardees(P.DOSSIER_MODELES, P.RESEAU, P.TAG)
    if not epoques:
        raise SystemExit("Aucune sauvegarde dans models/ : lancer d'abord etape4_entrainer.py")
    validation = {e: resumer(predire(e, "data/validation", f"validation_e{e}")) for e in epoques}
    retenue = meilleure_epoque(validation)
    print(f"Époque retenue : {retenue}")

    # 2. Le lot de test et le lot terrain ne servent qu'après ce choix, jamais pour régler le modèle
    compte = Counter(photo.ensemble for photo in lire_manifeste(P.MANIFESTE))
    evaluation = {
        "date": date.today().isoformat(),
        "photos": {lot: compte[lot] for lot in LOTS if compte[lot]},
        "validation_par_epoque": {str(e): {"top1": s["top1"], "top3": s["top3"]} for e, s in validation.items()},
        "epoque_retenue": retenue,
    }
    for cle, dossier in (("test_europeen", "data/testing"), ("terrain_messin", "data/terrain")):
        specialise = predire(retenue, dossier, f"{cle}_specialise")
        # modèle européen limité à nos espèces, « Feral pigeon » compté comme « Rock pigeon » (même espèce)
        europeen = restreindre(predire(None, dossier, f"{cle}_europeen"), classes, equivalences(especes))
        evaluation[cle] = {
            "specialise": resumer(specialise),
            "europeen_filtre": resumer(europeen),
            "comparaison": comparer(specialise, europeen),  # seulement_a : photos où seul le spécialisé a raison
        }

    P.EVALUATION_JSON.write_text(json.dumps(evaluation, ensure_ascii=False, indent=2), encoding="utf-8")
    ecrire_rapport(evaluation, {e.label_modele: e.nom_francais for e in especes}, P.EVALUATION_MD)
    print(f"Résultats : {P.EVALUATION_MD}")


if __name__ == "__main__":
    main()
