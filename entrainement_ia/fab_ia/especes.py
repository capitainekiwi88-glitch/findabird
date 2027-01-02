"""Lecture des listes d'espèces (config/catalogue.csv : les 707 classes ; config/especes.csv : Metz)."""

import csv
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class Espece:
    label_modele: str  # nom anglais exact d'une classe Birder « eu-common », ex. « Eurasian blue tit »
    # sert à interroger iNaturalist ; c'est aussi l'id_oiseau du catalogue oiseaux.json (branche fatih)
    nom_scientifique: str
    nom_francais: str  # pour les affichages et la documentation
    # autres classes du modèle européen qui désignent la même espèce, séparées par « ; »
    # (ex. « Feral pigeon » pour « Rock pigeon » : Columba livia domestica est un Columba livia)
    equivalents_europeens: str = ""


def equivalences(especes: list[Espece]) -> dict[str, str]:
    """{classe européenne équivalente: notre classe}, ex. {"Feral pigeon": "Rock pigeon"}."""
    return {autre: e.label_modele for e in especes for autre in e.equivalents_europeens.split(";") if autre}


def lire_especes(fichier: Path) -> list[Espece]:
    with open(fichier, encoding="utf-8-sig", newline="") as f:  # -sig : accepte un CSV enregistré par Excel
        return [Espece(**ligne) for ligne in csv.DictReader(f)]
