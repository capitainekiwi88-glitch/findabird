# Fonctionnement de l'entraînement

Ce fichier résume comment fonctionne le pipeline d'entraînement et comment le modèle est évalué avant d'être intégré dans l'appli.

## 1. Transfert d'apprentissage (linear probing)

L'appli utilise `regnet_y_1_6g_eu-common` (environ 11 millions de paramètres, entrée en 256 × 256), déjà entraîné par Birder sur plus de 560 000 photos de 707 classes européennes (706 espèces + `Unknown`).

Plutôt que de tout réentraîner à zéro avec ~2 100 photos (ce qui ferait du surapprentissage et serait très long sans GPU), on fait du *linear probing* :

1. On charge les poids européens (`--pretrained`).
2. On remplace la dernière couche (707 sorties) par une nouvelle tête à **20 sorties** (`--reset-head`).
3. On gèle tout le reste du réseau (`--freeze-body` et `--freeze-bn` pour bloquer aussi les moyennes/variances des BatchNorm).

Seule la tête (~18 000 paramètres) est entraînée sur 10 époques, par paquets de 32 images, avec des augmentations légères (recadrage, petite rotation, luminosité/contraste, retournement horizontal) et un taux d'apprentissage à décroissance cosinus.

## 2. Les 5 lots de photos

| Lot | Source | Rôle |
|---|---|---|
| `training` (~70 %) | Europe (hors zone de Metz) | Apprentissage |
| `validation` (~15 %) | Europe (hors zone de Metz) | Choix de la meilleure époque |
| `testing` (~15 %) | Europe (hors zone de Metz) | Évaluation finale (jamais utilisée pour régler le modèle) |
| `terrain` | Cercle de 25 km autour de Metz | Mesure sur des photos locales, jamais apprises |
| `hors_catalogue` | 5 espèces communes à Metz non apprises | Vérifier si le modèle répond avec trop de confiance sur un oiseau inconnu |

Pour éviter les fuites entre lots, toutes les photos d'une même **sortie** (même photographe, même jour, même espèce) vont toujours dans le même lot. L'affectation se fait par un hachage SHA-256 de `graine | espèce | sortie`, ce qui rend la répartition stable même si on ajoute ou retire une photo.

## 3. Évaluation et comparaison

Les scripts mesurent le **1er choix** (top 1) et le **top 3** (puisque l'appli propose 3 espèces), avec le même recadrage que l'appli (`--center-crop 0.875 --simple-crop`, soit petit côté à 292 px puis carré central de 256 px).

Pour savoir si l'entraînement apporte vraiment quelque chose, on compare notre modèle au **modèle européen d'origine filtré** sur nos 20 espèces. Comme le modèle européen sépare *Rock pigeon* et *Feral pigeon* (qui sont deux formes de *Columba livia*), on additionne leurs deux scores avant de renormaliser (`equivalents_europeens` dans `config/especes.csv`).

Un **test de McNemar** vérifie ensuite sur les mêmes photos si la différence entre les deux modèles est significative (`p < 0,05`) ou peut simplement venir du hasard.

## 4. Export et vérification côté appli

L'étape 6 convertit l'époque retenue en ONNX (`birder.tools convert-model --onnx`) et génère :
- `bird.onnx` : le modèle exécuté par `onnxruntime-react-native` sur le téléphone ;
- `labels.json` : les noms de classes dans l'ordre exact des sorties du modèle (ordre alphabétique des dossiers) ;
- `model_config.json` : taille (256), `crop_ratio` (1.14) et stats RGB lues dans les poids de départ.

Le script recharge ensuite `bird.onnx` en Python en reproduisant `preprocess()` et `identify()` de `findabird/src/lib/birdModel.ts`, pour vérifier que les scores restent cohérents après conversion. Sur téléphone, les pourcentages peuvent varier de quelques points à cause de la recompression JPEG et du redimensionnement natif d'Android.

## 5. Limites connues

- **Modèle fermé à 20 espèces** : devant un oiseau hors catalogue (tourterelle, canard, sittelle…), le modèle choisit forcément une des 20 classes. Sur notre lot témoin de 48 photos, **18,8 %** dépassent le seuil de 50 % de confiance.
- **Plus de classe `Unknown`** : sur une photo sans oiseau, l'appli n'a plus la sortie `Unknown` pour faire baisser les scores et déclencher automatiquement « Je ne suis pas sûr ».
- **Lot terrain déséquilibré** : il y a peu de photos iNaturalist à moins de 25 km de Metz pour certaines espèces (1 mouette rieuse, 5 geais, 5 pics verts, 5 martins-pêcheurs).
- **Licences** : 90 % des photos collectées sont sous licence **CC BY-NC** (usage non commercial), ce qui convient pour le projet IUT mais pas pour une diffusion commerciale.
