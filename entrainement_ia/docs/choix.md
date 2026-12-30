# Les choix et leurs raisons

Chaque réglage de [parametres.py](../parametres.py) et chaque décision du code est expliqué
ici. Les références « rapport 10 » renvoient à `rapports/rapport_10_031226.pdf`, et
« doc Birder » à <https://github.com/birder-project/birder/tree/main/docs> (version 0.9.0).

## 1. Le modèle de départ : `regnet_y_1_6g_eu-common`

Ce choix reprend la conclusion du rapport 10 : le modèle est déjà intégré à l'appli
(`findabird/export_assets.py`), il couvre le catalogue européen (707 classes) et il reste
léger pour un téléphone (10,9 millions de paramètres, images de 256 x 256).

ConvNeXt V2 Tiny obtient de meilleurs scores sur les photos de validation de Birder
(+3,9 points au 1er choix), mais il compte 28,4 millions de paramètres et travaille en
384 x 384, ce qui le rend plus lent sur téléphone. Pour l'essayer, on change trois lignes de
`parametres.py` (`RESEAU = "convnext_v2_tiny"`, `TAG = "eu-common"`, `TAILLE_IMAGE = 384`) ; l'appli
lit la taille dans `model_config.json`. Deux conséquences à prévoir : chaque photo demande environ six
fois plus de calculs (13 milliards d'opérations en 384 x 384, contre 2 pour RegNet en 256 x 256),
et son `bird.onnx` pèse environ 115 Mo, au-delà
de la limite de 100 Mo par fichier de GitHub. Il ne faut donc pas le commiter : le retirer de
`resultats/app/` avant le commit, ou passer par Git LFS. Enfin, nos réglages viennent de la recette
RegNet. Pour ConvNeXt v2, la doc Birder donne un autre « linear probing » : `--opt adamw --lr 0.0002`
(pour des paquets de 128 sur chacune de deux cartes graphiques) et `--unfreeze-features`. Il faudrait donc aussi ajouter ces options dans
`fab_ia/commandes.py`.

## 2. Garder les 707 classes et ne réentraîner que la dernière couche

**Le but** : l'appli doit continuer à reconnaître tous les oiseaux européens, et mieux reconnaître
les 20 espèces de Metz. Une première version (14/12/2026, voir le journal) remplaçait la dernière
couche par une couche à 20 sorties (`--reset-head`) : le modèle ne connaissait plus que nos 20
espèces, ce qui ne correspondait pas à ce que l'équipe voulait. La version actuelle garde la couche
de sortie européenne et ses 707 classes.

Réentraîner seulement la dernière couche reste la « procédure proposée pour RegNet » du rapport 10.
Birder la permet avec ces options de `birder.scripts.train` :

- `--pretrained` : partir des poids publiés `<réseau>_<tag>`, téléchargés s'ils sont absents ;
- **pas de `--reset-head`** : Birder garde la couche de sortie publiée et vérifie que `data/training`
  contient exactement les mêmes classes (c'est ainsi que sa doc poursuit l'entraînement d'un modèle
  existant, recette « Intermediate training: fine-tuning »). D'où `config/catalogue.csv`, la liste
  des 707 classes, et un dossier par classe dans `data/training` et `data/validation` ;
- `--allow-empty` : accepter une classe sans photo (104 espèces rares n'ont aucune photo sur
  iNaturalist en Europe) ;
- `--freeze-body` : geler tout le réseau sauf cette couche de sortie ;
- `--freeze-bn` : geler aussi les statistiques des couches de normalisation (*BatchNorm*). Sans
  cette option, ces statistiques s'adaptent à nos photos pendant l'entraînement et le corps
  change un peu, contrairement à ce que prévoit le rapport 10. Avec elle, le corps reste
  exactement celui du modèle européen.

Pourquoi ne pas tout réentraîner :

- avec environ 13 000 photos d'apprentissage (contre 569 855 pour le modèle européen),
  réentraîner 11 millions de paramètres risquerait d'abîmer ce que le modèle sait déjà ;
- l'entraînement doit tenir sur le PC du projet, sans carte graphique.

Un réentraînement plus profond deviendra possible avec davantage de photos (option
`--freeze-stages` de Birder, ou recette « Intermediate training: fine-tuning » de la doc).

## 3. Les réglages d'entraînement

Ils partent de la recette « Intermediate training: linear probing » que la doc Birder
(`docs/training.md`, section RegNet) donne pour RegNet Y 8 GF, adaptée à une tête qui sait déjà
reconnaître les 707 classes (moins d'époques, taux plus faible) :
`--reset-head --freeze-body --batch-size 128 --lr 0.1 --lr-scheduler cosine --epochs 10 --aug-level 2 --smoothing-alpha 0.1`
(la recette complète ajoute `--size 384 --mixup-alpha 0.2 --cutmix --amp --compile --resume-epoch 0` :
voir ci-dessous pour ce qui n'est pas repris, et `--pretrained` remplace `--resume-epoch 0`, qui
suppose une sauvegarde locale du réseau).

| Réglage | Valeur | Raison |
|---|---|---|
| `--epochs` | 5 | 10 dans la recette, pour une tête neuve. Notre tête de départ sait déjà presque tout : dès la 1re époque, le score de validation est proche du meilleur (voir `resultats/evaluation.md`) |
| `--batch-size` | 32 | taille des paquets. La recette traite 128 photos sur chacune de deux cartes graphiques (`torchrun --nproc_per_node=2`), soit 256 photos par correction ; ici, un seul processus et des paquets de 32 pour un PC sans carte graphique |
| `--lr` | 0,01 | 0,1 dans la recette pour une tête neuve et 2 x 128 photos par correction. Ici, on ajuste une tête déjà apprise avec des paquets de 32 : un taux plus faible évite de défaire ce qu'elle sait. 0,01 n'a pas été comparé à d'autres valeurs |
| `--lr-scheduler` | cosine | recette Birder : décroissance douce. Le minimum par défaut (`--lr-cosine-min 0`) est atteint à la dernière époque, qui n'apprend donc plus rien ; nous gardons le réglage de la recette |
| `--aug-level` | 2 | recette Birder : augmentations légères (recadrage gardant 70 à 100 % de l'image, deux tirages parmi « aucune retouche », petite rotation, luminosité ou contraste, effacement d'un petit rectangle une fois sur quatre, retournement une fois sur deux) |
| `--freeze-bn` | oui | corps entièrement figé (voir section 2) ; ajout par rapport à la recette |
| `--rgb-mean`, `--rgb-std` | lues dans les poids de départ : (0,5248 ; 0,5372 ; 0,5086) et (0,2135 ; 0,2103 ; 0,2622) | sans elles, Birder normalise les couleurs avec ses valeurs par défaut (0,5191 ; 0,5306 ; 0,4877) et (0,2316 ; 0,2304 ; 0,2588), différentes de celles avec lesquelles `regnet_y_1_6g_eu-common` a été appris : le corps figé verrait des images légèrement différentes. L'étape 4 lit ces valeurs dans le fichier des poids, ce qui reste juste avec un autre modèle de départ |
| `--smoothing-alpha` | 0,1 | recette Birder : lissage des étiquettes, évite un modèle trop sûr de lui |
| `--size` | 256 | 384 dans la recette (écrite pour RegNet Y 8 GF) ; 256 est la résolution de notre modèle européen et de l'appli |
| `--save-frequency` | 1 | une sauvegarde par époque, pour choisir la meilleure |
| `--seed` | 2026 | même graine = même entraînement, résultats reproductibles |
| `--device` | `cuda` si disponible, sinon `cpu` | Birder utilise `cuda` par défaut, ce qui échoue sans carte NVIDIA |

Options de la recette volontairement **non** reprises :

- `--mixup-alpha` et `--cutmix` : la doc Birder conseille d'éviter cutmix sur les modèles
  compacts (« It's best to avoid cutmix on compact models »), et pour une simple tête sur
  quelques époques ces mélanges d'images ralentissent l'apprentissage sans réel bénéfice ;
- `--amp` et `--compile` : accélérations pensées pour les cartes graphiques ;
- `torchrun --nproc_per_node=2` : répartition sur deux cartes graphiques, inutile ici.

## 4. Les espèces

- **Les 707 classes du modèle européen** (`config/catalogue.csv`) : nom anglais exact, nom
  scientifique et nom français, tirés du catalogue `oiseaux.json` de l'appli (branche `fatih`,
  706 oiseaux), plus « Unknown ». La liste a été vérifiée avant l'exécution : elle est identique aux
  classes du modèle publié. L'étape 4 refait cette vérification avant d'entraîner.
- **Les 20 espèces de Metz du rapport 10** (`config/especes.csv`), sélectionnées à partir de
  l'inventaire de la LPO à Metz-Bellecroix et des oiseaux des bords de Seille : oiseaux des rues,
  des parcs boisés et des berges. Ce sont elles qui reçoivent le plus de photos, et sur elles qu'on
  juge le progrès.
- **Les noms des classes sont les labels anglais exacts du modèle européen** (« Eurasian blue
  tit »...). Ainsi le `labels.json` exporté reste compatible avec l'appli, qui charge le modèle
  sans modification, et avec le catalogue `oiseaux.json` et `findBirdByLabel()` de la branche
  `fatih`. Aujourd'hui, l'écran d'identification affiche encore le label anglais, sur `main` comme
  sur `fatih` : le nom français n'apparaîtra qu'une fois ce catalogue relié à l'écran. Les 20
  labels ont été vérifiés dans `oiseaux.json` ; l'étape 5 vérifie aussi qu'ils existent dans le
  modèle européen.
- **Pigeon biset** : le modèle européen a deux classes, « Rock pigeon » (*Columba livia*,
  pigeon sauvage) et « Feral pigeon » (*Columba livia domestica*, pigeon des villes). Nous gardons
  « Rock pigeon », comme le rapport 10 (« Pigeon biset, *Columba livia* ») et le catalogue
  (« Rock pigeon » donne « Pigeon biset »). La recherche iNaturalist sur *Columba livia* inclut les
  pigeons des villes : devant un pigeon de Metz, le modèle répondra donc « Rock pigeon » (« Pigeon
  biset » une fois le catalogue relié). Pour répondre plutôt « Feral pigeon » (« Pigeon biset
  domestique »), il faut, dans la ligne du pigeon biset de `config/especes.csv`, mettre « Feral
  pigeon » dans la colonne `label_modele`, « Pigeon biset domestique » dans `nom_francais` et
  « Rock pigeon » dans `equivalents_europeens`. Sinon, l'évaluation compterait deux fois
  « Feral pigeon » et plus du tout « Rock pigeon ». Modifier ce fichier avec VS Code ou le
  Bloc-notes (Excel en français l'enregistrerait avec des points-virgules).
- **Classe « Unknown »** : elle n'a pas de nom scientifique. On lui donne des photos
  d'iNaturalist d'autres êtres vivants (insectes, mammifères, plantes, champignons...), jamais
  d'oiseaux. C'est une approximation : Birder ne dit pas ce que contient cette classe dans
  eu-common.

## 5. Les photos

| Choix | Raison |
|---|---|
| Source iNaturalist, qualité « recherche » | rapport 10 ; l'espèce est confirmée par la communauté et il n'y a pas d'animaux captifs |
| Recherche par identifiant exact de l'espèce (`taxon_id`), puis vérification de l'espèce de chaque observation reçue | le paramètre `taxon_name` de l'API n'est pas une recherche exacte. À la première collecte, la classe « Pie bavarde » contenait surtout des pics, des sittelles et des pipits (voir le journal). Un ancien nom scientifique est accepté si iNaturalist l'indique (`matched_term`) ; une espèce introuvable n'a simplement aucune photo |
| Photos en double retirées | une même photo peut être jointe à deux observations (une pie et un pic sur la même mangeoire) : elle est ambiguë. Une photo vue deux fois pour la même espèce n'est gardée qu'une fois, pour qu'elle ne se retrouve pas à la fois en apprentissage et en test |
| Licences CC0, CC BY, CC BY-NC | réutilisation permise en citant l'auteur (CC0 : sans condition) ; « NC » interdit l'usage commercial mais convient à un projet scolaire. 90 % des photos retenues sont en CC BY-NC. Exclues : « tous droits réservés », « ND » (pas de modification) et « SA » (obligation de partager à l'identique). Ce sont aussi les trois licences hébergées sur le serveur de données ouvertes d'iNaturalist |
| Taille « medium » (500 px) | suffisant pour du 256 x 256, quatre fois plus léger que « large » |
| Une photo par observation | la première, choisie par l'observateur ; on évite les quasi-doublons |
| 3 observations au plus par observateur, par espèce et par zone | varier les appareils, les lieux et les façons de photographier |
| Europe hors zone de Metz, répartie également sur 12 mois (13 ou 12 photos par mois) | plus de photos et tous les plumages de l'année (mouette rieuse sans capuchon l'hiver...) |
| 150 photos d'Europe par espèce de Metz | environ 105 pour apprendre, 22 pour valider et 22 pour tester ; le pilote évoqué dans le rapport 10 n'en avait qu'environ 60 |
| 30 photos de « révision » pour chacun des 686 autres oiseaux, en une seule requête | sans elles, la tête ne verrait que nos 20 espèces et oublierait les autres. Une requête par espèce (les observations les plus récentes) au lieu de douze : la collecte reste de l'ordre de deux heures, au prix d'une surreprésentation de la saison en cours |
| 150 photos sans oiseau pour « Unknown », réparties sur 12 mois | pour que la classe « Unknown » garde son rôle (l'appli affiche alors « Je ne suis pas sûr ») |
| Cercle de 25 km autour de Metz, 30 photos par espèce au plus | lot « terrain » réservé à l'évaluation (rapport 10 : « les prises de vue messines serviront en priorité à l'évaluation de terrain ») |
| Une requête par seconde, User-Agent du projet, 60 s d'attente sur une réponse 429 | l'API iNaturalist demande au plus 60 requêtes par minute, et renvoie 429 (« trop de requêtes ») quand elle veut qu'on ralentisse : la première collecte du 29/12 s'est arrêtée sur cette erreur |
| GIF animés écartés au téléchargement | une image à plusieurs vues bloque l'entraînement Birder (incident du 29/12) |

Le manifeste (`resultats/manifeste.csv`) garde pour chaque photo l'espèce, l'auteur, la
licence, l'URL, l'observation, l'observateur, la date et la distance à Metz. Les coordonnées
exactes ne sont pas conservées : elles ne servent à rien après la collecte, et le rapport 7
soulignait le risque de publier les lieux d'observation.

## 6. La répartition

Environ 70 % apprentissage, 15 % validation, 15 % test, **par sortie** (même photographe, même
jour) et par espèce. Garder toutes les photos d'une même sortie dans le même lot, c'est la
consigne du rapport 10. Sans cela, le score de test serait gonflé par des oiseaux déjà vus
pendant l'apprentissage.

Le lot d'une sortie vient d'une empreinte SHA-256 de « graine | espèce | sortie », ramenée entre
0 et 1 (fonction `tirage_stable`). Une première version mélangeait les sorties puis remplissait
les lots dans l'ordre : il suffisait alors d'une photo manquante pour que 20 à 30 % des photos
d'une espèce changent de lot. Avec l'empreinte, le lot d'une sortie ne dépend que d'elle-même ;
en contrepartie, les proportions sont approchées et non exactes.

## 7. L'évaluation

- **Choix de l'époque avec `birder.scripts.predict` sur le lot de validation**, et non avec la
  validation affichée pendant l'entraînement : celle-ci étire l'image en 256 x 256 (recadrage
  1,0), alors que l'appli recadre (292 puis 256). `predict` reproduit l'appli avec
  `--center-crop 0.875 --simple-crop`.
- **Choix de l'époque** : la meilleure moyenne, sur le lot de validation, du 1er choix des 20
  espèces de Metz et de celui des autres oiseaux. Un critère sur Metz seul pourrait retenir une
  époque qui progresse à Metz en oubliant le reste.
- **Comparaison avec le modèle européen d'origine** (« Comment nous évaluerons RegNet », rapport 10) :
  les deux modèles ont les mêmes 707 classes, aucun filtrage n'est nécessaire. Les mêmes photos
  passent dans les deux, et on compare trois groupes : les 20 espèces de Metz (test et terrain),
  les autres oiseaux (pour vérifier l'absence d'oubli) et les photos sans oiseau.
- **Une espèce, une classe** : « Feral pigeon » (*Columba livia domestica*) et « Rock pigeon »
  (*Columba livia*) désignent le pigeon biset. Pour les deux modèles, leurs scores sont additionnés
  et une photo de l'une compte pour l'autre (colonne `equivalents_europeens`, fonction
  `fusionner_equivalents`).
- **Test de McNemar** : un gain de quelques points sur quelques centaines de photos peut venir du hasard.
  Le test compare les photos où un seul des deux modèles a raison. Il ne demande aucune nouvelle
  bibliothèque (`scipy`, déjà installé avec Birder).
- **Mesures** : 1er choix et top 3 (classe `Results` de Birder, `TOP_K = 3` comme l'affichage
  de l'appli), détail par espèce et confusions les plus fréquentes.
- **Contrôle côté appli** (étape 6) : `bird.onnx` relu avec les calculs de `birdModel.ts` ; on
  doit retrouver, à un point près, les scores de Birder (Birder redimensionne en bicubique, le
  téléphone autrement, d'où de petites différences). On mesure aussi, sur les photos sans oiseau,
  la part où l'appli afficherait un oiseau avec au moins 50 % (sans « Je ne suis pas sûr »).

## 8. Le code

### Suivre Birder plutôt que le réécrire

L'entraînement, la prédiction et la conversion passent par les commandes documentées de Birder
(`birder.scripts.train`, `birder.scripts.predict`, `birder.tools convert-model`). Notre code
prépare les données, construit ces commandes et analyse les résultats. Il reste court, il se
comporte comme la doc, et il profitera des corrections futures de Birder.

### SOLID

| Principe | Où on le voit |
|---|---|
| **S** : une responsabilité par module | `inaturalist` cherche, `telechargement` télécharge, `repartition` répartit, `jeu_birder` range, `commandes` parle à Birder, `evaluation` calcule, `rapport` met en forme, `export_app` écrit les fichiers de l'appli, `modele_app` prédit comme l'appli. Les scripts `etapeN` ne font qu'enchaîner ces modules |
| **O** : ouvert à l'extension, fermé à la modification | une autre source de photos (GBIF, photos de l'équipe) s'ajoute en écrivant une nouvelle classe avec une méthode `chercher` : `collecter()` de l'étape 1 n'a pas à changer. Seules la ligne qui crée la source et la description des zones changent, car les zones sont écrites en filtres iNaturalist (`place_id`, `lat`/`lng`/`radius`) |
| **L** : substitution | toute classe qui respecte `SourcePhotos` peut remplacer `INaturalist` : le test `test_etape1_avec_une_autre_source` fait tourner l'étape 1 avec une fausse source |
| **I** : petites interfaces | `SourcePhotos` n'a qu'une méthode ; un `Predicteur` est une simple fonction « photo -> propositions » |
| **D** : dépendre d'abstractions | `INaturalist` reçoit sa fonction d'accès réseau, `telecharger_photos` sa fonction de téléchargement, `scores_dossier` son prédicteur. Les tests leur passent des fausses versions et tournent sans Internet |

Ce que SOLID ne couvre pas ici : les réglages qu'on peut ajuster sont dans `parametres.py`, mais
les choix de méthode (gel du corps, planificateur cosinus, une sauvegarde par époque) et les
limites techniques de l'API (200 résultats par page, 3 pages au plus) sont écrits dans le code,
chacun avec un commentaire. Les changer, c'est changer la méthode, pas un simple réglage.

### Rester simple

- bibliothèque standard pour le réseau (`urllib`, comme `generer_oiseaux.py` sur la branche `fatih` de l'appli) et fichiers CSV
  ouvrables dans un tableur ;
- des `dataclass` pour les données, des fonctions quand une classe n'apporte rien ;
- des noms en français, comme les scripts Python de l'équipe ;
- un script par étape, lisible de haut en bas, sans valeur cachée : tout est dans `parametres.py` ;
- des commentaires qui expliquent **pourquoi**, pas seulement ce que fait le code.

### Ce qui est versionné

- **Dans Git** : le code, la doc et `resultats/` (manifeste, scores, et les trois fichiers de
  l'appli, dont `bird.onnx`, 47 Mo). Le rapport 10 le prévoit : « Une version du modèle pourra
  être publiée dans le dépôt Git dédié avec le manifeste des photos, les réglages, l'ordre des
  classes et les résultats par espèce. » Dans l'appli, au contraire, l'équipe a décidé de ne plus
  versionner les modèles (commit « chore: ne plus versionner les modèles ») : cette règle vaut
  pour le dépôt de l'appli, pas pour ce dépôt d'entraînement. Chaque nouvelle version commitée
  ajoute environ 45 Mo à l'historique : ne commiter que les versions qui comptent.
- **Hors de Git** : `data/` (photos des auteurs iNaturalist), `models/` (sauvegardes de
  42 Mo par époque), `results/` et `runs/` (fichiers de travail de Birder). Tout se régénère
  avec les étapes.

## 9. Pistes d'amélioration

Le modèle à 707 classes reconnaît nettement mieux les 20 espèces de Metz que le modèle européen
d'origine, sans oublier les autres oiseaux (voir `resultats/evaluation.md`). Pistes, aucune encore
testée :

- vérifier sur téléphone, avec des photos prises avec l'appli à Metz (`verifier_photo.py`), et
  compléter le lot terrain, presque vide pour certaines espèces (1 photo de mouette ; 5 de geai et
  de martin-pêcheur ; 6 de pic vert) ;
- donner des photos aux 104 classes qui n'en ont aucune (autres lieux qu'« Europe » sur
  iNaturalist, ou noms scientifiques à mettre à jour), et répartir les photos de révision sur
  l'année ;
- avec plus de photos, réentraîner aussi les dernières couches du corps (`--freeze-stages`) ;
- comparer quelques taux d'apprentissage et nombres d'époques sur le lot de validation ;
- essayer ConvNeXt V2 Tiny (voir la section 1, sans commiter son `bird.onnx` de 115 Mo).
