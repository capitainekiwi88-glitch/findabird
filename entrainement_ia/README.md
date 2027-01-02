# Entraînement du modèle de Find AI Bird

Ce dossier améliore le modèle de reconnaissance d'oiseaux de l'appli sur les
**20 espèces de Metz et de ses environs** (rapport 10), **sans lui faire oublier les autres
oiseaux européens**, en suivant la
[documentation officielle de Birder](https://github.com/birder-project/birder/tree/main/docs).

En résumé : on part du modèle européen `regnet_y_1_6g_eu-common` déjà utilisé par l'appli
(707 classes : 706 oiseaux et « Unknown »). On garde tout ce qu'il a appris, ses 707 classes
comprises, et on **réentraîne seulement sa dernière couche** avec beaucoup de photos des 20
espèces de Metz et quelques photos de « révision » de tous les autres oiseaux. Le résultat sort
sous la forme des trois fichiers que l'appli charge déjà : `bird.onnx`, `labels.json` et
`model_config.json`.

| Document | Contenu |
|---|---|
| ce README | installer, lancer les étapes, mettre le modèle dans l'appli |
| [docs/fonctionnement.md](docs/fonctionnement.md) | comment marche l'entraînement, expliqué pas à pas |
| [docs/choix.md](docs/choix.md) | tous les choix (modèle, espèces, photos, réglages, code) et leurs raisons |
| [docs/journal.md](docs/journal.md) | tout ce qui a été fait, dans l'ordre, avec les résultats |
| [resultats/evaluation.md](resultats/evaluation.md) | les scores obtenus (produit par les étapes 5 et 6) |

**Modèle actuel** (29/12/2026, époque 4, 707 classes). Bonnes réponses au 1er choix, modèle
européen d'origine → nouveau modèle, sur les mêmes photos :

| Groupe | Photos | Européen | Nouveau | Écart significatif ? |
|---|---:|---:|---:|---|
| 20 espèces de Metz, photos d'Europe (test) | 450 | 70,2 % | **82,7 %** | oui (p < 0,001) |
| 20 espèces de Metz, photos prises près de Metz | 315 | 66,0 % | **77,8 %** | oui (p < 0,001) |
| Autres oiseaux européens (test) | 2 341 | 72,5 % | **74,8 %** | oui (p < 0,001) |
| Photos sans oiseau (« Unknown ») | 22 | 68,2 % | 77,3 % | non (trop peu de photos) |

Le nouveau modèle reconnaît nettement mieux les espèces de Metz et n'a pas oublié les autres
oiseaux. Limites et détails : [docs/fonctionnement.md](docs/fonctionnement.md) et
[resultats/evaluation.md](resultats/evaluation.md). Les fichiers pour l'appli sont dans
`resultats/app/`.

## 1. Installation (une seule fois)

Prérequis : Python 3.11 ou plus récent (3.12 sur le PC du projet), comme le demande Birder.

```powershell
cd <dossier du dépôt SAE5.01>\entrainement_ia
py -m venv .venv
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.venv\Scripts\activate
py -m pip install --upgrade pip wheel
```

`Set-ExecutionPolicy` n'agit que sur la fenêtre PowerShell ouverte : par défaut, Windows bloque
le script d'activation. Une fois l'environnement activé, l'invite commence par `(.venv)` et
`py -c "import sys; print(sys.prefix)"` affiche un chemin qui finit par `.venv`. Sinon, `py`
installerait tout hors de l'environnement virtuel.

Installer ensuite **PyTorch 2.10 ou plus récent** en choisissant la commande adaptée au PC sur
<https://pytorch.org/get-started/locally/> (doc Birder, « Setup »). Sans carte graphique NVIDIA :

```powershell
py -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cpu
```

Puis Birder et les autres outils :

```powershell
py -m pip install -r requirements.txt
py -c "import birder; print(birder.__version__)"
```

La dernière commande doit afficher `v0.9.0`. Sous Linux ou macOS : `python3 -m venv .venv` puis
`source .venv/bin/activate` ; ensuite, `python` remplace `py` dans toutes les commandes.

## 2. Les six étapes

Chaque étape est un petit script à lancer depuis ce dossier, dans l'ordre. Une étape
lit ce que la précédente a produit ; on peut relancer n'importe laquelle sans tout refaire.

| Étape | Commande | Ce qu'elle fait | Produit |
|---|---|---|---|
| 1 | `py etape1_collecter.py` | cherche les photos sur iNaturalist (observations confirmées, licences CC0, CC BY ou CC BY-NC) : beaucoup pour les 20 espèces de Metz, 30 de « révision » pour chacun des autres oiseaux, et des photos sans oiseau pour « Unknown » | `data/manifeste_brut.csv` |
| 2 | `py etape2_telecharger.py` | télécharge les photos (relançable après une coupure) | `data/photos/` |
| 3 | `py etape3_preparer.py` | répartit les photos en lots, sans jamais séparer les photos d'une même sortie (même photographe, même jour, même espèce) | `data/training`... et `resultats/manifeste.csv` |
| 4 | `py etape4_entrainer.py` | réentraîne la dernière couche avec Birder en gardant les 707 classes, une sauvegarde par époque | `models/regnet_y_1_6g_eu-common_<époque>.pt` |
| 5 | `py etape5_evaluer.py` | choisit la meilleure époque, la compare au modèle européen d'origine (espèces de Metz, autres oiseaux, photos sans oiseau) | `resultats/evaluation.md` |
| 6 | `py etape6_exporter.py` | exporte pour l'appli et vérifie le modèle exporté comme l'appli l'utilisera | `resultats/app/` |

Durées mesurées le 29/12/2026 sur un processeur à 4 cœurs sans carte graphique : environ 2 h 10
pour l'étape 1 (iNaturalist limite le nombre de requêtes), 1 h 45 pour l'étape 2 (19 171 photos),
quelques secondes pour l'étape 3, 52 min pour l'étape 4, 13 min pour l'étape 5 et 3 min pour
l'étape 6, soit environ 5 h (détail dans [resultats/journal_execution.md](resultats/journal_execution.md)).
Une fois les photos téléchargées, refaire l'entraînement (étapes 3 à 6) prend environ 1 h 10.

Accès Internet nécessaire :

- étapes 1 et 2 : `api.inaturalist.org` et `inaturalist-open-data.s3.amazonaws.com` ;
- étape 4 (premier lancement seulement) : les poids européens, 42 Mo. Birder les télécharge
  depuis `huggingface.co`, qui redirige vers un serveur de diffusion (`us.aws.cdn.hf.co` lors de
  notre exécution). Si ce téléchargement est bloqué, récupérer `regnet_y_1_6g_eu-common.pt` dans
  l'onglet « Files » de <https://huggingface.co/birder-project/regnet_y_1_6g_eu-common> et le
  placer dans `models/`. Plus simple encore : copier `C:\fab\findabird\models\regnet_y_1_6g_eu-common.pt`,
  déjà téléchargé pour l'appli (README racine). Birder vérifie son empreinte SHA-256 et ne le
  retélécharge pas.

Les réglages qu'on peut ajuster (nombre de photos, époques, taux d'apprentissage...) sont dans
[parametres.py](parametres.py). Les choix de méthode (gel du corps, planificateur cosinus, sauvegarde à
chaque époque) sont écrits avec un commentaire dans [fab_ia/commandes.py](fab_ia/commandes.py) ; la liste des espèces est dans [config/especes.csv](config/especes.csv).
Modifier les fichiers `config/*.csv` avec VS Code ou le Bloc-notes, pas avec Excel : en français,
Excel enregistre les CSV avec des points-virgules, que les scripts ne lisent pas.

## 3. Mettre le modèle dans l'appli

Copier les trois fichiers de `resultats/app/` dans le dossier `assets/` de l'appli que vous
compilez, c'est-à-dire votre clone du dépôt de l'appli (par exemple `C:\fab\findabird\assets\`).
Le dossier `findabird/` de SAE5.01 n'en est qu'une copie. Ils remplacent les fichiers générés
par `export_assets.py` :

```powershell
copy resultats\app\bird.onnx C:\fab\findabird\assets\
copy resultats\app\labels.json C:\fab\findabird\assets\
copy resultats\app\model_config.json C:\fab\findabird\assets\
```

Le code de l'appli n'a pas à changer : mêmes noms de fichiers, même format, mêmes 707 classes
et mêmes noms d'espèces en anglais que le modèle européen (ceux du catalogue `oiseaux.json` de la
branche `fatih`). L'écran d'identification affiche ces noms en anglais tant que ce catalogue n'y
est pas relié. L'appli reconnaît toujours tous les oiseaux européens et garde la sortie
« Unknown » ; seuls les scores changent : le modèle privilégie davantage les espèces de Metz et
les oiseaux courants.

Voir les limites dans [docs/fonctionnement.md](docs/fonctionnement.md). Le README à la racine du
dépôt décrit toujours la génération du modèle européen avec `export_assets.py` : pour utiliser
le nouveau modèle, il suffit de remplacer ensuite les trois fichiers par ceux de `resultats/app/`.

Pour comparer une même photo sur PC et sur téléphone (rapport 10) :

```powershell
py verifier_photo.py C:\chemin\vers\photo.jpg
```

Le script refait les calculs de `findabird/src/lib/birdModel.ts`. On doit retrouver en gros les mêmes
propositions que sur le téléphone, sans égalité parfaite : le téléphone enregistre la photo en JPEG
(qualité 0,8), puis la recompresse après l'avoir réduite. Les pourcentages peuvent donc différer de
plusieurs points, et deux espèces aux scores proches peuvent échanger leur place.

## 4. Tests

```powershell
py -m pytest
```

Les 36 tests vérifient sans Internet la répartition (les photos d'une même sortie restent dans le même
lot), la lecture de l'API iNaturalist (espèce exacte, ancien nom scientifique, classe « Unknown »), le
téléchargement, les scores (fusion des classes équivalentes, groupes), les commandes Birder, le format
des fichiers de l'appli et le prétraitement.

## 5. Organisation du dossier

```text
entrainement_ia/
├── parametres.py          les réglages ajustables
├── config/                catalogue.csv (les 707 classes), especes.csv (les 20 espèces de Metz)
├── etape1_...py à etape6  les six étapes (courtes : elles enchaînent les outils de fab_ia/)
├── verifier_photo.py      prédire une photo comme l'appli
├── fab_ia/                les outils, un fichier par responsabilité (voir docs/choix.md)
├── tests/                 tests automatiques (pytest)
├── docs/                  documentation
├── resultats/             versionné : manifeste des photos, scores, fichiers de l'appli
└── data/ models/ results/ non versionnés : photos et poids, régénérés par les étapes
```

Les photos ne sont pas mises dans Git : chacune appartient à son auteur. Le manifeste
`resultats/manifeste.csv` garde pour chaque photo l'auteur, la licence, l'URL et l'observation
iNaturalist, ce qui permet de les citer.

Pour refaire l'entraînement avec exactement les mêmes photos, sans relancer la recherche :
copier `resultats\manifeste.csv` vers `data\manifeste_brut.csv`, puis lancer les étapes 2 à 6.
La répartition en lots dépend seulement de chaque sortie et de la graine : on retrouve donc les
mêmes lots.
