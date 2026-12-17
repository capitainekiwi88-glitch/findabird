import numpy as np
from birder.results.classification import Results

from fab_ia.especes import Espece, equivalences
from fab_ia.evaluation import comparer, meilleure_epoque, part_sure, restreindre, resumer, scores_dossier


def test_restreindre_garde_seulement_nos_especes():
    # photo 1 : vraie espèce A, mais le modèle préfère D (absente de notre liste)
    # photo 2 : vraie espèce B, bien reconnue
    sorties = np.array([[0.3, 0.1, 0.1, 0.5, 0.0], [0.1, 0.6, 0.2, 0.1, 0.0]], dtype=np.float32)
    resultats = Results(["p1", "p2"], [0, 1], ["A", "B", "C", "D", "E"], sorties)
    assert list(resultats.predictions) == [3, 1]

    filtre = restreindre(resultats, ["A", "B", "C"])
    assert filtre.label_names == ["A", "B", "C"]
    assert list(filtre.predictions) == [0, 1]  # D a disparu : A redevient le premier choix
    assert np.allclose(filtre.output.sum(axis=1), 1)


def test_restreindre_compte_les_classes_equivalentes():
    # vraie espèce A ; le modèle hésite entre B et D, et D désigne la même espèce que A
    sorties = np.array([[0.2, 0.35, 0.05, 0.4]], dtype=np.float32)
    resultats = Results(["p1"], [0], ["A", "B", "C", "D"], sorties)
    assert list(restreindre(resultats, ["A", "B", "C"]).predictions) == [1]  # sans équivalence : B
    assert list(restreindre(resultats, ["A", "B", "C"], {"D": "A"}).predictions) == [0]  # A : 0,2 + 0,4


def test_equivalences_lues_dans_les_especes():
    especes = [Espece("Rock pigeon", "Columba livia", "Pigeon biset", "Feral pigeon"), Espece("A", "x", "y")]
    assert equivalences(especes) == {"Feral pigeon": "Rock pigeon"}


def test_comparer_deux_modeles():
    noms = ["A", "B", "C", "D"]
    bonne_a = np.array([[0.7, 0.1, 0.1, 0.1]], dtype=np.float32)
    bonne_b = np.array([[0.1, 0.7, 0.1, 0.1]], dtype=np.float32)
    # photo 1 (vraie A) : seul le 1er modèle a raison ; photos 2 et 3 (vraies B) : les deux ont raison
    premier = Results(["p1", "p2", "p3"], [0, 1, 1], noms, np.vstack([bonne_a, bonne_b, bonne_b]))
    second = Results(["p1", "p2", "p3"], [0, 1, 1], noms, np.vstack([bonne_b, bonne_b, bonne_b]))
    resultat = comparer(premier, second)
    assert (resultat["seulement_a"], resultat["seulement_b"]) == (1, 0)
    assert resultat["p_value"] == 1.0  # une seule photo discordante : rien de significatif


def test_resumer():
    noms = ["A", "B", "C", "D"]
    sorties = np.array(
        [[0.7, 0.1, 0.1, 0.1], [0.1, 0.2, 0.6, 0.1], [0.1, 0.8, 0.05, 0.05], [0.4, 0.3, 0.2, 0.1]], dtype=np.float32
    )
    resume = resumer(Results(["p1", "p2", "p3", "p4"], [0, 1, 1, 3], noms, sorties))
    assert resume["photos"] == 4
    assert resume["top1"] == 0.5  # p1 et p3 justes
    assert resume["par_espece"]["B"] == {"photos": 2, "top1": 0.5}
    assert {"espece": "B", "predite": "C", "nombre": 1} in resume["confusions"]


def test_meilleure_epoque():
    scores = {1: {"top1": 0.8, "top3": 0.9}, 2: {"top1": 0.9, "top3": 0.95}, 3: {"top1": 0.9, "top3": 0.95}}
    assert meilleure_epoque(scores) == 2  # égalité avec 3 : on garde la plus ancienne


def test_scores_comme_l_appli(tmp_path):
    for espece in ("A", "B"):
        (tmp_path / espece).mkdir()
        (tmp_path / espece / "1.jpg").write_bytes(b"")

    def predire(photo):
        return [("A", 0.7), ("B", 0.2), ("C", 0.1)]

    assert scores_dossier(predire, tmp_path) == {"photos": 2, "top1": 0.5, "top3": 1.0}
    assert part_sure(predire, tmp_path, 0.5) == {"photos": 2, "seuil": 0.5, "part_sure": 1.0}
