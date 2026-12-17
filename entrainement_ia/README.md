# Entraînement du modèle — Find AI Bird

Ce dossier contient les scripts pour adapter le modèle de reconnaissance d'oiseaux de l'application (`regnet_y_1_6g_eu-common` de Birder) aux **20 espèces de Metz et des environs**.

Le principe : on garde le modèle européen déjà utilisé dans l'appli et on réentraîne uniquement la dernière couche sur nos 20 espèces. À la fin, on récupère les trois fichiers attendus par l'appli : `bird.onnx`, `labels.json` et `model_config.json` (dans `resultats/app/`).

**Résultats du modèle actuel (14/12/2026, époque 5) :**
- Test européen (462 photos) : **87,0 %** en 1er choix, **93,3 %** en top 3 (vs 86,6 % / 92,4 % pour le modèle européen simplement filtré sur nos 20 espèces).
- Lot terrain de Metz (309 photos) : **87,7 %** en 1er choix, **94,5 %** en top 3 (vs 86,1 % / 92,6 % pour le modèle filtré).

Le détail complet est dans [resultats/evaluation.md](resultats/evaluation.md).

## Documentation

- [docs/fonctionnement.md](docs/fonctionnement.md) : fonctionnement général du pipeline et limites connues
- [docs/choix.md](docs/choix.md) : principaux choix techniques (modèle, photos, réglages)
- [docs/journal.md](docs/journal.md) : suivi de ce qui a été fait et problèmes rencontrés
- [resultats/journal_execution.md](resultats/journal_execution.md) : détails du dernier lancement

## Installation

Prérequis : **Python 3.11+** (3.12 ou 3.13) et PyTorch 2.10+.

```powershell
cd entrainement_ia
py -m venv .venv
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.venv\Scripts\activate
py -m pip install --upgrade pip wheel
```

Installer PyTorch adapté à la machine (<https://pytorch.org/get-started/locally/>). Par exemple sans carte NVIDIA :

```powershell
py -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
```

Puis installer Birder et les dépendances :

```powershell
py -m pip install -r requirements.txt
py -c "import birder; print(birder.__version__)"
```

*(Sous Linux/macOS : `python3 -m venv .venv`, `source .venv/bin/activate`, puis `python` à la place de `py`.)*

## Lancer les 6 étapes

Chaque script lit le résultat du précédent, donc on peut relancer une étape sans tout refaire depuis le début :

1. `py etape1_collecter.py` — récupère la liste des photos sur iNaturalist (qualité « recherche », licences CC0 / CC BY / CC BY-NC) → `data/manifeste_brut.csv`
2. `py etape2_telecharger.py` — télécharge les images dans `data/photos/` (reprend là où ça s'est arrêté en cas de coupure)
3. `py etape3_preparer.py` — répartit les photos en lots (`training`, `validation`, `testing`, `terrain`, `hors_catalogue`) et écrit `resultats/manifeste.csv`
4. `py etape4_entrainer.py` — lance l'entraînement Birder (10 époques) → `models/`
5. `py etape5_evaluer.py` — choisit la meilleure époque sur la validation et compare au modèle européen filtré → `resultats/evaluation.md`
6. `py etape6_exporter.py` — convertit en ONNX et vérifie le modèle avec le prétraitement de l'appli → `resultats/app/`

Les paramètres (nombre de photos, époques, learning rate, etc.) sont centralisés dans [parametres.py](parametres.py), et les listes d'espèces sont dans `config/especes.csv` et `config/hors_catalogue.csv` (à éditer dans VS Code plutôt qu'Excel pour garder les virgules comme séparateur).

Pour refaire l'entraînement avec exactement les mêmes photos sans relancer l'étape 1, il suffit de copier `resultats/manifeste.csv` vers `data/manifeste_brut.csv` puis de lancer les étapes 2 à 6.

> Note : au premier lancement de l'étape 4, Birder télécharge `regnet_y_1_6g_eu-common.pt` (42 Mo) depuis Hugging Face. S'il est déjà présent dans `findabird/models/`, on peut simplement le copier dans `models/`.

## Utiliser le modèle dans l'appli

Copier les trois fichiers générés dans le dossier `assets/` du dépôt de l'appli (`findabird`) :

```powershell
copy resultats\app\bird.onnx C:\fab\findabird\assets\
copy resultats\app\labels.json C:\fab\findabird\assets\
copy resultats\app\model_config.json C:\fab\findabird\assets\
```

Rien n'est à changer côté code React Native : les noms de fichiers, le format JSON et les labels anglais sont identiques au modèle européen. À noter quand même : le modèle ne connaît plus que nos 20 espèces et n'a plus la classe `Unknown` (voir [docs/fonctionnement.md](docs/fonctionnement.md)).

Pour tester une photo sur PC avec les mêmes calculs que l'appli (`birdModel.ts`) :

```powershell
py verifier_photo.py chemin\vers\photo.jpg
```

## Tests

```powershell
py -m pytest
```

Les tests vérifient hors-ligne le parsing iNaturalist, la répartition par sortie, les calculs de scores, l'export JSON et le prétraitement image.

## Structure du dossier

```text
entrainement_ia/
├── parametres.py        réglages principaux
├── config/              espèces apprises et espèces hors catalogue
├── etape1..6_*.py       les 6 scripts du pipeline
├── verifier_photo.py    test rapide d'une photo sur PC
├── fab_ia/              modules utilitaires (API, split, Birder, eval, export)
├── tests/               tests pytest
├── docs/                explications, choix et journal
├── resultats/           manifeste, scores et modèle exporté (versionné)
└── data/ models/ ...    fichiers temporaires générés (ignorés par Git)
```
