# Comment fonctionne l'entraînement

Ce document explique, sans prérequis en apprentissage profond, ce qui se passe quand on
lance les six étapes. Les choix eux-mêmes (pourquoi tel réglage plutôt qu'un autre) sont
détaillés dans [choix.md](choix.md).

## 1. Ce que fait le modèle

L'appli envoie au modèle une photo réduite à **256 x 256 pixels**. Le modèle,
**RegNet Y 1.6 GF** (environ 11 millions de paramètres et environ 2,1 milliards d'opérations
par photo de 256 x 256 ; le « 1.6 GF » de son nom correspond à des images de 224 x 224),
renvoie **un score par classe**. La fonction *softmax* transforme ces scores en
probabilités qui font 100 % au total ; l'appli retire « Unknown » et affiche les trois plus fortes.

Le réseau se compose de deux parties :

- **le corps** : une suite de couches de convolution qui transforme l'image en une liste de
  888 nombres décrivant ce qu'elle contient (formes, couleurs, motifs du plumage, bec...). C'est
  la partie qui demande le plus de photos et de calcul pour être apprise ;
- **la tête** : une seule couche « linéaire » qui lit ces 888 nombres et calcule le score de
  chaque classe.

Le modèle européen de Birder (`regnet_y_1_6g_eu-common`) a appris son corps et sa tête
sur **569 855 photos de 707 classes européennes** (rapport 10) : 706 classes d'oiseaux et une
classe « Unknown » pour les photos sans oiseau reconnaissable.

## 2. Le principe : garder le modèle européen et réajuster sa tête

Le but est un modèle qui **reconnaisse toujours tous les oiseaux européens**, mais qui soit
**meilleur sur les 20 espèces de Metz** du rapport 10. On fait donc du *transfert
d'apprentissage* sous sa forme la plus simple (en anglais *linear probing*) :

1. Birder charge les poids européens (`--pretrained`).
2. Il **garde la tête à 707 sorties** (pas de `--reset-head`). Il vérifie alors que les dossiers
   d'apprentissage contiennent exactement les mêmes 707 classes : c'est la façon prévue par
   Birder de poursuivre l'entraînement d'un modèle publié (recette « Intermediate training:
   fine-tuning » de sa documentation).
3. Il **gèle** le corps : ses poids ne bougent plus (`--freeze-body`), ni ses statistiques de
   normalisation (`--freeze-bn`). Seule la tête (888 x 707 + 707 = 628 523 paramètres) apprend.

Pourquoi `--freeze-bn` en plus : le corps contient des couches de normalisation (*BatchNorm*)
qui, pendant un entraînement, recalculent la moyenne et l'écart-type des valeurs qui les
traversent. `--freeze-body` ne fige que les poids ; sans `--freeze-bn`, ces statistiques
s'adapteraient à nos photos et le corps changerait un peu. Avec les deux options, le corps reste
exactement celui du modèle européen.

Ce que la tête apprend, concrètement :

- **beaucoup de photos des 20 espèces de Metz** (150 par espèce, prises en Europe sur toute
  l'année) : elle apprend à mieux les reconnaître, et à les préférer aux espèces voisines qui ne
  vivent pas à Metz (moineau cisalpin, étourneau unicolore, cormoran pygmée, mésange nord-africaine...) ;
- **quelques photos de « révision »** (30 au plus) de chacun des 686 autres oiseaux : sans elles,
  la tête ne verrait que nos 20 espèces et finirait par « oublier » les autres ;
- **des photos sans oiseau** (insectes, mammifères, plantes) pour la classe « Unknown ».

Une espèce sans aucune photo garde son dossier vide (option `--allow-empty` de Birder) : la classe
existe toujours, mais la tête n'en voit aucun exemple.

## 3. Une époque, concrètement

Une **époque** est un passage complet sur toutes les photos d'apprentissage. L'étape 4 en
fait 5. À chaque époque, Birder :

1. **mélange** les photos et les regroupe par **paquets de 32** (en anglais *batch*) ;
2. **déforme légèrement** chaque photo (augmentation de niveau 2 sur 10). Concrètement :
   - un recadrage aléatoire qui garde 70 à 100 % de l'image ;
   - deux tirages au hasard parmi : aucune retouche, légère rotation (jusqu'à 4,5°), luminosité
     (± 22,5 %) ou contraste (± 10 %) ; une photo reçoit donc 0, 1 ou 2 retouches ;
   - une fois sur quatre, un petit rectangle effacé (2 à 10 % de l'image) ;
   - un retournement horizontal une fois sur deux.

   Le réseau ne voit ainsi jamais deux fois exactement la même image : il doit reconnaître
   l'oiseau plutôt que mémoriser une photo ;
3. calcule les 707 scores, puis la **perte** (entropie croisée) : un nombre d'autant plus grand
   que la bonne classe a reçu une probabilité faible. Avec le **lissage des étiquettes**
   (0,1), la cible n'est pas « 100 % pour la bonne classe » mais environ 90 %, le reste
   étant réparti sur les autres. Cela évite un modèle trop sûr de lui ;
4. corrige les poids de la tête dans le sens qui fait baisser la perte (**descente de
   gradient**, optimiseur SGD de Birder). La taille du pas est le **taux d'apprentissage** :
   0,01 au départ (plus faible que pour une tête neuve, car on ajuste une tête qui sait déjà
   beaucoup), puis il diminue en suivant une courbe en cosinus. Avec les réglages par défaut de
   Birder (`--lr-cosine-min 0`), le taux vaut exactement 0 pendant la dernière époque : la 5e ne
   change donc plus la tête et donne le même modèle que la 4e ;
5. mesure la précision sur le **lot de validation** (photos jamais apprises) et **sauvegarde**
   le modèle de l'époque : `models/regnet_y_1_6g_eu-common_<époque>.pt`.

Avec 13 134 photos d'apprentissage, une époque représente 411 paquets (environ 10 minutes sur un
processeur à 4 cœurs), soit environ 1 640 corrections utiles de la tête sur tout l'entraînement.

## 4. Les lots de photos

Ici, un **lot** est un ensemble de photos avec un rôle précis (colonne `ensemble` du manifeste).
À ne pas confondre avec les paquets de 32 photos de la section 3.

| Lot | Origine | Rôle |
|---|---|---|
| `training` (environ 70 %) | Europe, hors zone de Metz | apprendre |
| `validation` (environ 15 %) | Europe, hors zone de Metz | choisir la meilleure époque |
| `testing` (environ 15 %) | Europe, hors zone de Metz | mesure finale, jamais utilisée pour régler le modèle |
| `terrain` | cercle de 25 km autour de Metz, 20 espèces de Metz | mesure dans la vraie zone d'utilisation, jamais appris |

Les photos d'Europe (espèces de Metz, révision des autres oiseaux, photos sans oiseau) sont
réparties entre les trois premiers lots. Toutes les photos d'une même **sortie** (même
photographe, même jour, pour une espèce donnée) vont dans le même lot. Sinon, le modèle pourrait
être testé sur un oiseau qu'il a déjà vu sous un autre angle, et le score serait trop optimiste :
c'est ce qu'on appelle une *fuite* entre les lots.

Le lot de chaque sortie est tiré au hasard, mais de façon **stable** : on calcule une empreinte
(SHA-256) du texte « graine | espèce | sortie », que l'on transforme en un nombre entre 0 et 1.
En dessous de 0,15, la sortie va en validation ; entre 0,15 et 0,30, en test ; au-delà, en
apprentissage. Le résultat est toujours le même pour une même sortie, quelles que soient les
autres photos.

Le lot de test et le lot terrain ne servent qu'**après** le choix de l'époque, et jamais pour
choisir ou régler le modèle. Réserve : Birder ne publie pas l'origine des 569 855 photos
d'eu-common ; le corps européen, commun aux deux modèles comparés, a donc pu voir certaines photos
de nos lots de test et de terrain, ce qui avantagerait plutôt le modèle européen.

## 5. Comment on juge le résultat

- **1er choix** (*top 1*) : part des photos où la bonne espèce arrive en tête.
- **Top 3** : part des photos où la bonne espèce figure parmi les trois proposées, ce qui
  correspond à l'affichage de l'appli.
- **Comparaison avec le modèle européen d'origine** : les deux modèles ont les mêmes 707 classes ;
  on leur passe les mêmes photos, groupe par groupe :
  - les **20 espèces de Metz** (photos d'Europe du lot de test, et lot terrain) : là où on veut
    progresser ;
  - les **autres oiseaux** : pour vérifier que le modèle ne les a pas oubliés ;
  - les **photos sans oiseau** : la classe « Unknown ».
- **Une espèce, une classe** : le modèle européen a deux classes pour le pigeon biset, « Rock
  pigeon » et « Feral pigeon » (*Columba livia domestica* est un *Columba livia*). Pour les deux
  modèles, leurs scores sont additionnés, et une réponse « Feral pigeon » devant un pigeon biset
  compte comme juste (colonne `equivalents_europeens` de `config/especes.csv`).
- **L'écart est-il dû au hasard ?** Sur les mêmes photos, on ne regarde que celles où un seul
  des deux modèles a raison. Si les deux modèles se valaient, ces photos se partageraient à peu
  près moitié-moitié entre eux. Le **test de McNemar** donne la probabilité (*p-value*) d'observer
  un écart au moins aussi grand par simple hasard. En dessous de 0,05, on parle d'écart
  significatif.
- **Choix de l'époque** : la meilleure moyenne, sur le lot de validation, du 1er choix des espèces
  de Metz et de celui des autres oiseaux. On évite ainsi une époque qui progresserait à Metz en
  oubliant le reste.
- **Détail par espèce et confusions** : quelles espèces sont confondues, et avec lesquelles.

Toutes les prédictions utilisent le **même recadrage que l'appli** : le petit côté de la photo
est ramené à 292 pixels, puis on garde le carré central de 256 pixels. Côté Birder, cela
s'écrit `--center-crop 0.875 --simple-crop` (256 / 0,875 = 292). Il reste de petites
différences : Birder redimensionne en bicubique et n'applique pas l'orientation EXIF des
photos (sans effet ici : les photos « medium » d'iNaturalist n'ont pas de balise
d'orientation), alors que le téléphone redimensionne autrement et recompresse l'image en JPEG.
Les scores sont donc très proches de ceux de l'appli, sans être identiques à la décimale près
(voir la vérification de l'étape 6).

## 6. Du modèle entraîné à l'appli

1. `birder.tools convert-model --onnx` convertit l'époque retenue au format **ONNX**, que
   `onnxruntime-react-native` sait exécuter sur le téléphone.
2. **`labels.json`** est lu dans le modèle lui-même : les 707 classes, dans l'ordre
   alphabétique où Birder les numérote. Écrire cette liste à la main risquerait de décaler tous
   les noms.
3. **`model_config.json`** donne la taille (256), le recadrage (1,14) et la moyenne et
   l'écart-type des couleurs. Ce sont ceux avec lesquels le modèle européen a été appris :
   l'étape 4 les lit dans les poids de départ et les réutilise, pour que le corps figé voie les
   photos exactement comme pendant son apprentissage.
4. L'étape 6 recharge `bird.onnx` en refaisant les calculs de `preprocess()` et `identify()`
   de `birdModel.ts` (mêmes arrondis, même recadrage, même normalisation, « Unknown » retiré des
   propositions), puis recalcule les scores. Le script `verifier_photo.py` fait la même chose pour
   une photo choisie, afin de la comparer avec le téléphone. On doit retrouver en gros les mêmes
   propositions, sans égalité parfaite : le téléphone enregistre la photo en JPEG (qualité 0,8),
   puis la recompresse après l'avoir réduite.

## 7. Limites à connaître

- **Le gain vient en partie de ce que le modèle « sait » qu'il est à Metz.** Le modèle européen
  se trompe souvent avec des espèces voisines (moineau domestique pris pour un moineau cisalpin,
  étourneau sansonnet pour un étourneau unicolore, grand cormoran pour un cormoran pygmée...) ; le nouveau modèle a vu nos 20 espèces bien plus souvent et les préfère. C'est le
  but pour une appli utilisée à Metz, mais devant une espèce rare et voisine, il la proposera
  moins volontiers.
- **104 classes n'ont aucune photo** (espèces d'Afrique du Nord, du Moyen-Orient, des îles
  atlantiques, ou dont le nom scientifique ne correspond plus à iNaturalist) : on ne peut pas
  mesurer si le modèle les reconnaît encore aussi bien.
- **Les photos de révision** viennent d'une seule requête par espèce (les observations les plus
  récentes) : en décembre, les plumages d'hiver y sont surreprésentés.
- **Les photos d'apprentissage et de test viennent toutes d'iNaturalist** : une partie du gain
  peut venir du « style » de ces photos. Le lot terrain (photos de Metz jamais apprises) confirme
  le gain, mais il vient lui aussi d'iNaturalist, il reste petit et inégal (une seule photo de
  mouette rieuse, cinq de geai ou de martin-pêcheur), et des photos prises avec l'appli seraient
  plus floues et moins bien cadrées.
- **« Unknown »** n'est mesuré que sur 22 photos de test, et les photos sans oiseau
  d'iNaturalist (insectes, mammifères, plantes) ne sont qu'une approximation de ce que contient
  cette classe dans eu-common.
- Sur iNaturalist, une même photo peut être jointe à plusieurs observations (une pie et un pic
  sur la même mangeoire) : l'étape 1 retire ces photos ambiguës.
- Licences : 90 % des photos (17 292 sur 19 171) sont en CC BY-NC, qui interdit l'usage
  commercial (voir `resultats/manifeste.csv`). Birder signale aussi que certains de ses modèles
  ont été pré-entraînés sur ImageNet (réservé à la recherche non commerciale) et conseille un avis
  juridique avant tout usage commercial ; rien n'indique que `regnet_y_1_6g_eu-common` en fasse
  partie. Un projet scolaire, non commercial, convient ; un usage commercial demanderait de revoir
  ces deux points.
