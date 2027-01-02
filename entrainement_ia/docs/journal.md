# Journal de réalisation

Tout ce qui a été fait pour créer ce dossier, dans l'ordre, avec les vérifications et les
résultats. Les choix eux-mêmes sont justifiés dans [choix.md](choix.md).

**Attention** : jusqu'au 15 décembre, le dossier entraînait une **première version** à 20 classes
(dernière couche remplacée par nos 20 espèces). Le 29 décembre, l'équipe a précisé que le modèle
doit garder tous les oiseaux européens : la **version actuelle**, à 707 classes, est décrite à la
fin de ce journal. Les sections intermédiaires restent comme historique.

## 13 décembre 2026 : préparation

### 1. Mise à jour du dépôt SAE5.01

- Copie de la branche `main` du dépôt commun `findabird` (commit `e1729de` du 10/12/2026) dans
  SAE5.01. Le dépôt commun a seulement été lu : aucune modification, branche, fork ni commentaire.
- Contrôle : le contenu copié est identique au dépôt commun (même empreinte Git de l'arborescence).
- La branche `fatih` (pages Profil et Réglages, Supabase, catalogue `oiseaux.json`) n'est pas
  copiée. Elle a seulement servi à vérifier les noms d'espèces.

### 2. Lecture du projet

- Les 11 rapports, `rapports/utilisation_dIA.md`, le README et le code de l'appli.
- Ce que l'appli attend du modèle (`findabird/src/lib/birdModel.ts`, `export_assets.py`) :
  - `bird.onnx` : entrée de 1 x 3 x 256 x 256, sortie = un score par classe ;
  - `labels.json` : noms des classes dans l'ordre des sorties ;
  - `model_config.json` : `size`, `crop_ratio` (1,14), `mean`, `std` ;
  - prétraitement : petit côté ramené à 292 px, carré central de 256 px, normalisation ;
    puis softmax, top 3, et « Je ne suis pas sûr » sous 50 %.
- Le plan d'entraînement du rapport 10 : RegNet européen, 20 espèces de Metz, photos
  iNaturalist avec manifeste, dernière couche seulement, comparaison avec le modèle européen
  filtré, export des trois fichiers et vérification sur téléphone.
- Le « pilote Birder Metz v0.1.0 » cité dans le rapport 10 n'existe dans aucun dépôt : tout
  est reparti de zéro.

### 3. Lecture de la documentation de Birder (version 0.9.0)

Pages lues : `README.md`, `docs/getting_started.md` (installation), `docs/training_scripts.md`,
`docs/training.md` (recettes RegNet, dont le « linear probing »), `docs/pretrained_models.md`,
`docs/tools/convert-model.md`, `docs/evaluation.md`, `docs/tools/results.md`,
`docs/api/model_loading.md`.

Points vérifiés dans le code de Birder pour éviter les surprises :

- `--pretrained` télécharge les poids `regnet_y_1_6g_eu-common` (42 Mo, depuis Hugging Face,
  avec contrôle d'empreinte SHA-256) ; les sauvegardes prennent le nom
  `regnet_y_1_6g_eu-common_<époque>.pt` ;
- `--device` vaut `cuda` par défaut : il faut passer `cpu` sur un PC sans carte NVIDIA ;
- Birder numérote les classes dans l'ordre alphabétique des dossiers d'apprentissage ;
- la validation interne de l'entraînement étire l'image en 256 x 256, alors que l'appli recadre ;
  `predict --center-crop 0.875 --simple-crop` reproduit le recadrage de l'appli à un pixel près
  (Birder redimensionne en bicubique ; l'étape 6 en bilinéaire avec Pillow ; le téléphone Android
  aussi en bilinéaire, mais avec son propre outil) ;
- une image rangée sous un nom qui n'est pas une classe du modèle reçoit l'étiquette « sans
  classe » : d'où le test hors catalogue fait avec `bird.onnx` à l'étape 6.

### 4. Accès réseau de l'environnement de travail

L'environnement cloud utilisé bloquait `huggingface.co` et `api.inaturalist.org`. Un
environnement dédié « SAE5.01 » a été créé. Il autorise uniquement `huggingface.co`,
`cas-bridge.xethub.hf.co`, `api.inaturalist.org` et `inaturalist-open-data.s3.amazonaws.com`
(photos sous licence Creative Commons). La session en cours ne pouvait pas basculer sur ce nouvel
environnement : l'entraînement réel a donc tourné dans une session séparée (voir plus bas).
Lors du premier essai de l'étape 4, `huggingface.co` a redirigé le téléchargement des poids vers
`us.aws.cdn.hf.co`, et non vers `cas-bridge.xethub.hf.co` comme prévu. Cet hôte a été ajouté à
l'environnement après approbation.

### 5. Installation

Machine de travail : Linux, processeur 4 cœurs, 15 Go de mémoire, pas de carte graphique.
Python 3.13, torch 2.15.0, torchvision 0.29.2, birder 0.9.0, onnx 1.23.2, onnxruntime 1.32.0,
pytest 9.2.0.

### 6. Écriture du code et des tests

- `parametres.py`, `config/especes.csv` (20 espèces), `config/hors_catalogue.csv` (5 espèces) ;
- `fab_ia/` (12 modules, un par responsabilité) et les six scripts `etapeN_*.py` ;
- `verifier_photo.py` ;
- 18 tests `pytest` dans cette première version, tous verts : répartition sans fuite, lecture de l'API (fausse API),
  scores, fichiers de l'appli, prétraitement, commandes Birder.

### 7. Répétition complète hors réseau

Avant le vrai entraînement, les étapes 3 à 6 ont tourné de bout en bout avec le vrai Birder,
sur de fausses photos (une forme colorée par espèce) et un faux modèle « européen » entraîné
en une minute. Le but : valider l'enchaînement, les noms de fichiers et les formats, pas les
scores. Limite de cette répétition : sans réseau, l'étape 4 y partait du faux modèle avec
`--resume-epoch 0` au lieu de `--pretrained`, sur 2 époques. Le téléchargement des poids n'a donc
pas été testé (il a échoué au premier essai réel, voir plus bas).

- Tout s'est exécuté sans erreur : entraînement, choix de l'époque, comparaison avec le modèle
  filtré, conversion ONNX, fichiers de l'appli et vérification.
- Contrôle clé : avec le prétraitement de l'appli, `bird.onnx` obtient les mêmes scores que
  Birder sur les mêmes photos (13,95 % au 1er choix et 20,93 % dans le top 3, des scores bas car
  les fausses photos sont aléatoires). L'export et le recadrage sont donc conformes. Sur de vraies
  photos, l'égalité n'est plus parfaite (bicubique contre bilinéaire) : quelques photos changent
  de réponse, voir plus bas.
- Vitesse mesurée sur cette machine : environ 35 photos par seconde à l'entraînement (corps
  gelé) et 27 photos par seconde en prédiction.
- Corrections faites grâce à la répétition :
  - appel de `Results.to_dataframe()` ;
  - nombre de processus de `predict` limité au nombre de cœurs ;
  - mise en forme du rapport (ordre des lots, virgule décimale, présentation des confusions).

## 14 décembre 2026 : première exécution réelle (invalidée)

Les six étapes ont tourné dans une session cloud ouverte sur l'environnement « SAE5.01 »
(4 cœurs, 15 Go, sans carte graphique). Durées : 14 min 16 s pour l'étape 1, 18 min 21 s pour
l'étape 2, 16 min 34 s pour l'étape 4, 4 min 38 s pour l'étape 5 et 53 s pour l'étape 6.
Résultat annoncé : 80,2 % au 1er choix sur le test européen, contre 75,5 % pour le modèle
européen filtré. Ces chiffres sont faux, pour deux raisons découvertes ensuite.

### Comment le problème a été repéré

Deux scores étaient anormaux : la pie bavarde n'était reconnue que dans 13,6 % des cas par le
modèle européen filtré, et la confusion pie / pic épeiche était massive dans les deux modèles.
Les 22 photos de test « pie » ont donc été téléchargées et passées dans `bird.onnx`, puis
regardées une à une sur une planche. Seules 3 montraient une pie : les autres étaient des pics
épeiches, des sittelles, des pipits, une grive... Plusieurs photos apparaissaient même à la fois
dans le dossier « pie » et dans le dossier « pic épeiche ».

### Cause 1 : la recherche par nom d'iNaturalist n'est pas exacte

Le paramètre `taxon_name` de l'API compare aussi les synonymes et les noms communs dans toutes
les langues. « Pica pica » ressemble par exemple à « Pica-pau », le nom portugais des pics. La
vérification de l'espèce réelle des 3 377 observations, une par une via l'API, a donné
**383 photos d'une autre espèce (11,3 %)** :

| Classe | Photos d'une autre espèce (Europe / Metz) | Espèces trouvées à la place |
|---|---|---|
| Pie bavarde | 112 / 150 et 20 / 30 | pic épeiche, sittelle, pipit des arbres... |
| Corneille noire | 103 / 150 et 0 / 17 | corneille mantelée (*Corvus cornix*) |
| Chardonneret élégant | 97 / 150 et 7 / 16 | verdier, linotte, tarin (anciens synonymes *Carduelis*) |
| Cygne tuberculé | 21 / 150 et 1 / 30 | cygne chanteur |
| Pic vert | 15 / 150 et 0 / 5 | pic de Sharpe (*Picus sharpei*) |
| Pinson des arbres | 7 / 150 et 0 / 15 | pinson des Açores |
| les 14 autres espèces et le hors catalogue | 0 | |

Correction (commit `3f86ab3`) :
- recherche par l'identifiant exact de chaque espèce (`taxon_id`, obtenu en comparant le nom
  scientifique à l'identique) ;
- vérification de l'espèce de chaque observation reçue ;
- retrait des photos en double ou partagées entre deux espèces ;
- deux tests ajoutés.

### Cause 2 : normalisation des couleurs différente de celle des poids de départ

Le journal de l'étape 4 contenait cet avertissement de Birder : « Training with RGB stats
(0.5191, 0.5306, 0.4877) / (0.2316, 0.2304, 0.2588), but pretrained checkpoint was saved with
(0.5248, 0.5372, 0.5086) / (0.2135, 0.2103, 0.2622) ». Par défaut, Birder normalise avec ses
propres valeurs, alors que le modèle européen a été appris avec d'autres. Le corps figé voyait
donc des images légèrement différentes. Correction (commit `f46a796`) : l'étape 4 lit la
normalisation dans les poids de départ et la passe à l'entraînement (`--rgb-mean`, `--rgb-std`).

## 14 décembre 2026 : relecture approfondie du code et de la doc

Pendant ce temps, le dossier a été relu par quatre agents d'IA (des sous-agents Claude lancés par
la session de travail), puis chaque constat a été vérifié par un autre agent chargé de le
réfuter, à l'aide d'expériences. Les quatre angles :
- la correction du code ;
- la fidélité à Birder ;
- le contrat avec l'appli ;
- la doc et la conception.

Constats confirmés et corrigés :
- **collecte** : le défaut de `taxon_name` (trouvé aussi par la relecture), et les photos en
  double qui pouvaient se retrouver à la fois en apprentissage et en test ;
- **corps pas vraiment figé** : `--freeze-body` ne fige pas les statistiques BatchNorm. Sur les
  sauvegardes de la répétition, les 172 statistiques avaient changé. Ajout de `--freeze-bn` ;
- **étape 6** : impossible à relancer (Birder refuse d'écraser un `.onnx` existant sans
  `--force`) et dépendante du dossier courant ;
- **téléchargement des poids** : `birder.tools download-model` s'arrête en erreur si le fichier
  existe déjà. Trouvé par la répétition ; l'étape 4 ne télécharge plus que s'il manque ;
- **répartition instable** : une seule photo en moins faisait changer de lot 20 à 30 % des
  photos d'une espèce. Remplacée par un tirage stable (empreinte de la sortie) ;
- **robustesse** :
  - coupure réseau en cours de lecture non réessayée ;
  - JPEG tronqués non détectés ;
  - CSV enregistrés par Excel refusés à cause d'un BOM invisible ;
- **quota mensuel** : décembre n'avait que 7 photos par espèce. Jugé sans importance par la
  vérification, mais corrigé car la correction est simple ;
- **doc** :
  - durées fausses ;
  - hôte réseau des poids manquant ;
  - activation du venv bloquée par défaut dans PowerShell ;
  - copie du modèle vers le mauvais dossier ;
  - égalité « exacte » avec l'appli surestimée ;
  - piste ConvNeXt incomplète (fichier de 115 Mo) ;
  - citation du rapport 10 retouchée ;
  - effacement aléatoire oublié dans la description des augmentations ;
  - disparition de la sortie « Unknown » non signalée.

Constats écartés par la vérification : le README racine (copie synchronisée du dépôt commun,
qu'il ne faut pas modifier), et l'orientation EXIF ignorée par Birder (les photos « medium »
d'iNaturalist n'ont pas de balise d'orientation).

Après la relecture, puis l'ajout de la comparaison équitable (voir ci-dessous), le code compte 33 tests, tous verts.

## 14 décembre 2026 : seconde exécution réelle (modèle actuel)

Toutes les étapes ont été relancées avec le code corrigé, dans la même session cloud (4 cœurs,
sans carte graphique). Les photos déjà téléchargées ont été gardées. Le détail complet est dans
[resultats/journal_execution.md](../resultats/journal_execution.md), et tous les scores dans
[resultats/evaluation.md](../resultats/evaluation.md).

- **Durées** : 15 min (étape 1), 3 min (étape 2, seules les nouvelles photos), 17 min (étape 4),
  5 min (étape 5) et 1 min (étape 6).
- **Photos** : 3 350, après le retrait par l'étape 1 de 7 doublons (3 357 trouvées). Une vérification après coup de
  l'espèce réelle de chaque observation, via l'API, ne trouve plus aucune erreur. Lots : 2 108
  photos d'apprentissage, 423 de validation, 462 de test, 309 de terrain et 48 hors catalogue.
- **Époque retenue** : la 5e (89,1 % au 1er choix sur la validation, avec le recadrage de l'appli).
- **Normalisation** : `model_config.json` contient bien celle des poids européens,
  (0,5248 ; 0,5372 ; 0,5086) et (0,2135 ; 0,2103 ; 0,2622).

Le modèle européen filtré est ici limité à nos 20 espèces, avec « Feral pigeon » compté comme
« Rock pigeon ». La première version de l'évaluation ne faisait pas ce regroupement et pénalisait à
tort le modèle européen sur le pigeon : la colonne `equivalents_europeens` a été ajoutée, puis les
étapes 5 et 6 relancées (même modèle, mêmes fichiers pour l'appli).

| Jeu d'essai | RegNet européen filtré | RegNet spécialisé Metz | Test de McNemar (1er choix, étape 5) |
|---|---|---|---|
| Test européen (462 photos) | 86,6 % au 1er choix, 92,4 % dans le top 3 | **87,0 %**, **93,3 %** | p = 0,86 |
| Terrain messin (309 photos) | 86,1 %, 92,6 % | **87,7 %**, **94,5 %** | p = 0,33 |
| Contrôle « appli » (`bird.onnx`), test / terrain | | 86,6 % / 87,1 % au 1er choix | |

### Ce qu'il faut en retenir

- **Pas de gain démontré.** Le modèle spécialisé est devant sur les quatre mesures, de +0,4 à +1,9
  point, mais aucun écart n'est statistiquement significatif. Les intervalles de confiance à 95 %
  (bootstrap apparié ; calculés, comme les tests de McNemar du top 3, par une analyse faite en
  dehors des six étapes et détaillée dans `resultats/journal_execution.md`) contiennent tous 0 : par exemple [−2,2 ; +2,8] points au 1er choix sur le
  test européen. Une fois limité à nos 20 espèces, le modèle européen fait donc presque aussi bien.
  Avant le regroupement du pigeon, le gain à Metz semblait significatif (+3,9 points, p = 0,023) :
  il venait surtout des réponses « Feral pigeon » : le regroupement rend 7 des 12 photos d'écart
  au modèle européen, et le gain retombe à +1,6 point (p = 0,33).
- **Ce que l'entraînement apporte quand même.**
  - Un modèle qui ne connaît que nos 20 espèces, avec les labels anglais du modèle européen (ceux
    du catalogue `oiseaux.json` de la branche `fatih`).
  - Devant un pigeon des villes, la réponse « Rock pigeon » (pigeon biset) au lieu de « Feral
    pigeon » (pigeon biset domestique). L'appli affiche encore ces labels en anglais : le
    catalogue n'est pas encore relié à l'écran d'identification.
  - Un léger mieux à Metz.
- **Ce qu'il fait un peu moins bien** : au test européen, la pie (95 % contre 86 %, soit 2 photos sur
  21), le pic vert et la mésange bleue. Avec 20 à 30 photos par espèce, une ou deux photos font varier
  le score de 5 à 10 points.
- **Confusion principale restante** : mésange bleue → mésange charbonnière (7 photos au test et 4
  sur le terrain), deux espèces proches souvent photographiées de loin.
- **Espèces hors catalogue** : 9 photos sur 48 (18,8 %) reçoivent une réponse fausse avec au moins
  50 % : 3 tourterelles prises pour des pigeons ramiers, 5 foulques ou colverts pris pour des grands
  cormorans, 1 rougequeue noir pris pour un merle. Sept de ces neuf réponses sont entre 50 et 60 %.
  L'appli les afficherait sans « Je ne suis pas sûr ».
- **Lot terrain inégal** : 1 photo de mouette, 5 de geai, de pic vert et de martin-pêcheur, 10 de
  chardonneret. Les scores terrain de ces espèces ne sont pas fiables.

### Et ensuite ?

Le simple « linear probing » prévu par le rapport 10 donne un modèle correct, mais il ne fait pas
mieux, de façon démontrée, que le modèle européen limité à nos espèces. Les mesures ne disent pas
encore ce qui apporterait un vrai gain : à Metz, les deux modèles font déjà aussi bien qu'au test
européen. Pistes, aucune encore testée :
1. mieux mesurer : ajouter des photos prises à Metz, en particulier pour les espèces rares dans le
   lot terrain ;
2. mieux reconnaître les espèces les plus faibles au test (mésange bleue, chardonneret, corneille,
   pic vert) : plus de photos, et réentraîner aussi les dernières couches du corps
   (`--freeze-stages` de Birder) ;
3. essayer ConvNeXt V2 Tiny (voir [choix.md](choix.md), section 1).

Une alternative sans entraînement : garder le modèle européen dans l'appli et n'afficher que nos 20
espèces. La précision serait presque la même, mais il faut alors traiter « Feral pigeon » comme
« Pigeon biset ».

## 14 décembre 2026 : rapport explicatif et vérification des chiffres

Un rapport explicatif de l'entraînement a été rédigé pour l'équipe. Avant sa livraison, des agents
d'IA (Claude) ont vérifié chacune de ses affirmations contre le code, les résultats, la doc de Birder
et les rapports, puis d'autres agents ont tenté de réfuter chaque constat. Les erreurs confirmées ont
été corrigées dans le rapport et, quand elles y figuraient aussi, dans cette documentation :

- RegNet Y 1.6 GF demande environ 2,1 milliards d'opérations par photo de 256 x 256 (le « 1.6 GF »
  du nom correspond à 224 x 224) ;
- le modèle européen a 707 classes, dont « Unknown », et non 707 espèces ;
- l'appli affiche encore les labels anglais : le catalogue `oiseaux.json` de la branche `fatih`
  n'est pas relié à l'écran d'identification ;
- la recette Birder tourne sur deux cartes graphiques (2 x 128 photos par correction) : passer de
  0,1 à 0,025 suit la taille des paquets de chaque carte, pas le nombre de photos par correction ;
- l'augmentation de niveau 2 fait deux tirages parmi « aucune retouche », rotation, luminosité et
  contraste ;
- sans le regroupement « Feral pigeon », le modèle européen filtré reconnaissait 4 pigeons bisets
  de moins au test et 7 de moins à Metz ;
- les lots de test et de terrain ont été mesurés deux fois (avant et après ce regroupement), sans
  jamais servir à régler le modèle ;
- 90 % des photos sont en CC BY-NC, licence qui n'est pas « libre » au sens strict (elle interdit
  l'usage commercial) ; et rien n'indique que les poids `eu-common` viennent d'ImageNet ;
- les relecteurs du 14 décembre étaient des agents d'IA ;
- les pistes séparent désormais « mieux mesurer » et « mieux reconnaître ».

## 29 décembre 2026 : version à 707 classes (modèle actuel)

### Pourquoi

Le modèle à 20 classes ne reconnaissait plus que nos 20 espèces. Ce que veut l'équipe : le modèle
européen avec tous ses oiseaux, amélioré par-dessus pour les oiseaux de Metz.

### Ce qui a changé dans le code

- `config/catalogue.csv` : les 707 classes du modèle (706 oiseaux tirés du catalogue `oiseaux.json`
  de la branche `fatih`, plus « Unknown »). `config/hors_catalogue.csv` est supprimé : ces 5 espèces
  font partie des 707 classes.
- Étape 1 : 150 photos d'Europe et 30 de Metz pour chacune des 20 espèces de Metz ; 30 photos de
  « révision » pour chacun des 686 autres oiseaux ; 150 photos sans oiseau pour « Unknown ».
  Anciens noms scientifiques et espèces introuvables gérés.
- Étape 3 : un dossier par classe dans `data/training` et `data/validation`.
- Étape 4 : `--pretrained` sans `--reset-head`, `--allow-empty`, 5 époques, taux 0,01 ; vérification
  du catalogue contre les classes du modèle avant d'entraîner.
- Étapes 5 et 6 : comparaison au modèle européen d'origine par groupe (Metz, autres oiseaux, sans
  oiseau), « Feral pigeon » fusionné avec « Rock pigeon ».

### Exécution réelle

Dans une session cloud séparée (environnement « SAE5.01 », 4 cœurs, sans carte graphique). Le détail
est dans [resultats/journal_execution.md](../resultats/journal_execution.md).

- Avant la collecte : `config/catalogue.csv` comparé aux classes du modèle téléchargé : 707 classes
  identiques.
- Trois incidents, corrigés au plus simple (36 tests, tous verts) :
  - iNaturalist a répondu 429 (« trop de requêtes ») à la classe 530 : `fab_ia/http.py` attend
    désormais 60 s et réessaie jusqu'à 6 fois sur cette réponse ;
  - deux GIF animés ont bloqué l'entraînement : `fab_ia/telechargement.py` les écarte ;
  - l'étape 5 s'arrêtait sur un groupe vide (aucun « autre oiseau » dans le lot terrain) : ce groupe
    est sauté.
- Durées : étape 1, 2 h 09 ; étape 2, 1 h 45 ; étape 4, 52 min ; étape 5, 13 min ; étape 6, 3 min.
- Photos : 19 171 (Metz : 2 984 d'Europe et 315 de Metz ; révision : 15 723 ; sans oiseau : 149).
  Lots : 13 134 d'apprentissage, 2 909 de validation, 2 813 de test, 315 de terrain.
  598 classes sur 707 ont au moins une photo d'apprentissage ; 104 n'ont aucune photo.
- Époque retenue : la 4e (la 5e est identique, son taux d'apprentissage valant 0).

### Résultats (1er choix, modèle européen d'origine → nouveau modèle)

| Groupe | Photos | Européen | Nouveau | McNemar |
|---|---:|---:|---:|---|
| 20 espèces de Metz, test (Europe) | 450 | 70,2 % | 82,7 % | 57 contre 1, p < 0,001 |
| 20 espèces de Metz, terrain (Metz) | 315 | 66,0 % | 77,8 % | 38 contre 1, p < 0,001 |
| Autres oiseaux, test | 2 341 | 72,5 % | 74,8 % | 101 contre 46, p < 0,001 |
| Sans oiseau, test | 22 | 68,2 % | 77,3 % | 4 contre 2, p = 0,69 |

Contrôle « appli » (`bird.onnx` et calculs de l'appli) : 82,7 % au test et 76,2 % à Metz pour les
espèces de Metz, 75,0 % pour les autres oiseaux ; 1 photo sans oiseau sur 22 recevrait un oiseau
avec au moins 50 %.

### Ce qu'il faut en retenir

- **Le gain sur les espèces de Metz est net et significatif** : +12,5 points au test, +11,8 à Metz.
  Le modèle européen se trompait souvent avec des espèces voisines qui ne vivent pas à Metz
  (moineau cisalpin, étourneau unicolore, cormoran pygmée...) ; le nouveau modèle les confond
  beaucoup moins.
- **Les autres oiseaux ne sont pas oubliés** : +2,3 points, significatif.
- Ces scores à 707 classes ne se comparent pas à ceux de la version à 20 classes (87 %) : avec 20
  classes, le modèle ne pouvait pas se tromper avec une espèce absente de la liste.
- Limites : 104 classes sans photo (non mesurées), photos de révision de la saison en cours, toutes
  les photos viennent d'iNaturalist, « Unknown » mesuré sur 22 photos seulement, aucun essai encore
  sur téléphone. Détails dans [fonctionnement.md](fonctionnement.md), section 7.
