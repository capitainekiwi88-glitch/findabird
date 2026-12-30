"""Accès réseau : lire une réponse JSON et télécharger un fichier.

Seulement la bibliothèque standard (urllib), comme generer_oiseaux.py (branche fatih du dépôt de l'appli).
"""

import http.client
import json
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ENTETES = {"User-Agent": "FindAIBird-entrainement/1.0 (projet etudiant SAE 5.01)"}
ESSAIS = 3
ESSAIS_LIMITE_API = 6  # réponse 429 : l'API demande de ralentir, on attend plus longtemps
PAUSE_LIMITE_API_S = 60


def lire_json(url: str, parametres: dict | None = None) -> dict:
    if parametres:
        url = f"{url}?{urllib.parse.urlencode(parametres)}"
    return json.loads(_lire(url))


def telecharger(url: str, destination: Path) -> None:
    contenu = _lire(url)
    destination.parent.mkdir(parents=True, exist_ok=True)
    destination.write_bytes(contenu)


def _lire(url: str) -> bytes:
    """Lit une URL ; réessaie en cas de coupure réseau ou de serveur surchargé."""
    essai = 0
    while True:
        essai += 1
        try:
            requete = urllib.request.Request(url, headers=ENTETES)
            with urllib.request.urlopen(requete, timeout=30) as reponse:
                return reponse.read()
        except (OSError, http.client.HTTPException) as erreur:  # coupure, délai dépassé, réponse tronquée
            limite = isinstance(erreur, urllib.error.HTTPError) and erreur.code == 429
            definitive = isinstance(erreur, urllib.error.HTTPError) and erreur.code < 500 and not limite
            if definitive or essai >= (ESSAIS_LIMITE_API if limite else ESSAIS):
                raise
            time.sleep(PAUSE_LIMITE_API_S if limite else 2**essai)  # 429 : 60 s ; sinon 2 s puis 4 s
