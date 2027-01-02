# Journal d'exécution du pipeline d'entraînement (707 classes)

- **Date** : 29 décembre 2026 (heures en UTC)
- **Machine** : conteneur cloud Linux, 4 cœurs, 15 Go de mémoire, **pas de carte graphique**
  (entraînement sur processeur)
- **Versions** : Python 3.13.18, torch 2.16.0 (roue PyPI, utilisée sur processeur), birder v0.9.0,
  onnxruntime 1.32.0
- **Code** : branche `claude/entrainement-707-run`, partie du commit `cf51ba1` (« Entraînement à 707
  classes »). `python -m pytest -q` : 35 tests réussis avant l'étape 1, 36 après les corrections
  décrites dans « Incidents ».
- **Lancement** : depuis `entrainement_ia/`, avec `OMP_NUM_THREADS=4`, chaque étape en arrière-plan
  (`nohup python etapeN_….py > logs/etapeN.log 2>&1 &`)
- **But** : réentraîner la dernière couche du modèle européen `regnet_y_1_6g_eu-common` **en gardant
  ses 707 classes** (pas de `--reset-head`). On ajoute des photos de « révision » pour tous les
  oiseaux et davantage de photos pour les 20 espèces de Metz. On compare ensuite le résultat au
  modèle européen d'origine.

## Vérification des classes (avant l'étape 1)

`python -m birder.tools download-model regnet_y_1_6g_eu-common` a téléchargé les poids européens
(42 Mo, sans blocage réseau). Les classes du modèle (`class_to_idx`) ont été comparées à la colonne
`label_modele` de `config/catalogue.csv` : **707 classes de chaque côté, identiques**, sans doublon.
Le catalogue n'a pas été modifié.

## Durée de chaque étape

| Étape | Début | Fin | Durée | Résultat |
|---|---|---|---|---|
| 1 collecter (essai 1, échoué) | 10:52:13 | 11:45:49 | 53 min 36 s | arrêt sur une erreur HTTP 429 à la classe 530/707 (voir « Incidents ») |
| 1 collecter | 11:54:12 | 14:03:22 | 2 h 09 min 10 s | 19 273 photos trouvées, 100 retirées (doublons) : 19 173 listées |
| 2 télécharger | 14:04:52 | 15:50:21 | 1 h 45 min 29 s | 19 173/19 173 photos téléchargées |
| 3 préparer (essai 1) | 15:50:42 | 15:50:56 | 14 s | lots créés (puis refaits, voir étape 4) |
| 4 entraîner (essai 1, échoué) | 15:51:00 | ≈ 15:54 | ≈ 3 min | arrêt à l'époque 1 : GIF animé dans les photos |
| 2 télécharger (relance) | 16:03:28 | 16:04:12 | 44 s | 2 GIF animés écartés : 19 171 photos utilisables |
| 3 préparer | 16:04:12 | 16:04:18 | 6 s | 4 lots créés |
| 4 entraîner | 16:04:26 | 16:56:14 | 51 min 48 s | 5 époques sauvegardées |
| 5 évaluer (essai 1, échoué) | 16:56:52 | 17:10:56 | 14 min 04 s | arrêt sur le groupe « autres oiseaux » du lot terrain, qui est vide |
| 5 évaluer | 17:11:49 | 17:25:08 | 13 min 19 s | époque 4 retenue |
| 6 exporter | 17:26:07 | 17:28:55 | 2 min 48 s | `resultats/app/` (bird.onnx : 47 Mo) |

Durée des exécutions réussies : 5 h 03 min, dont 3 h 55 min pour la collecte et le téléchargement.
De la première commande à la fin, il s'est écoulé 6 h 37 min, essais échoués compris.

## Étapes 1 à 3 : photos par lot et par origine

Après les étapes 1 et 2, 19 171 photos sont utilisables : europe 2 984, metz 315, revision 15 723,
sans_oiseau 149.

| Lot | europe | metz | revision | sans_oiseau | Total |
|---|---:|---:|---:|---:|---:|
| training | 2 088 | — | 10 935 | 111 | 13 134 |
| validation | 446 | — | 2 447 | 16 | 2 909 |
| testing | 450 | — | 2 341 | 22 | 2 813 |
| terrain (Metz) | — | 315 | — | — | 315 |
| **Total** | **2 984** | **315** | **15 723** | **149** | **19 171** |

- Les 20 espèces de Metz ont chacune 150 photos d'Europe (2 984 après le retrait des doublons) et
  1 à 30 photos prises à moins de 25 km de Metz. La Mouette rieuse n'en a qu'une.
- Sur les 686 autres oiseaux, 476 ont 30 photos de révision, 106 en ont de 1 à 29 et **104 n'en ont
  aucune**.
- **598 classes sur 707** ont au moins une photo d'apprentissage. Cinq classes n'ont de photos qu'en
  validation ou en test : Mésange nord-africaine, Alouette monticole, Engoulevent du désert, Grive
  solitaire, Locustelle de Pallas.

### Classes sans aucune photo (104)

Les 102 classes signalées par l'étape 1 :

Sittelle kabyle, Cratérope écaillé, Guêpier d'Arabie, Fauvette d'Arabie, Gobemouche brun, Roselin à
ailes roses, Gobemouche de l'Atlas, Rousserolle d'Irak, Pipit de Berthelot, Moinelette à front blanc,
Tchagra à tête noire, Traquet à queue noire, Pigeon de Bolle, Kétoupa brun, Hirondelle paludicole,
Pouillot des Canaries, Tarier des Canaries, Tétraogalle de Perse, Héron garde-boeufs, Bruant cendré,
Rousserolle stentor, Turnix d'Andalousie, Ganga couronné, Petit-duc de Chypre, Fauvette de Chypre,
Traquet de Chypre, Autour sombre, Moineau de la mer Morte, Ammomane isabelline, Moineau blanc,
Francolin à double éperon, Alouette de Dunn, Sittelle des rochers, Corbeau à queue courte, Pétrel
gongon, Cratérope fauve, Prinia gracile, Rhynchée peinte, Hypocolius gris, Traquet à capuchon, Outarde
houbara, Cratérope d'Irak, Pluvier pâtre, Vautour oricou, Pigeon des lauriers, Pic de Levaillant,
Ganga de Lichtenstein, Mergule nain, Pipit à long bec, Outarde de Macqueen, Roitelet de Madère, Hibou
du Cap, Roselin de Mongolie, Traquet deuil, Tourtelette masquée, Grive de Naumann, Souimanga du Nil,
Engoulevent de Nubie, Alouette gulgule, Moineau pâle, Souimanga de Palestine, Petit-duc de Bruce,
Grand-duc ascalaphe, Martin-pêcheur pie, Accenteur de Radde, Traquet à tête grise, Traquet de Perse,
Grive à gorge rousse, Hirondelle isabelline, Perdrix de Hey, Perdrix si-si, Coucal du Sénégal,
Oedicnème du Sénégal, Grue de Sibérie, Pluvier de Mongolie, Grive de Sibérie, Mésange de Weigold,
Roselin du Sinaï, Faucon concolore, Goéland de Hemprich, Ganga tacheté, Dromoïque vif-argent, Héron
strié, Bruant striolé, Serin syriaque, Aigle ravisseur, Alouette bilophe, Pinson bleu, Alouette de
Clot-Bey, Rousserolle à gros bec, Rufipenne de Tristram, Fauvette de l'Atlas, Pigeon trocaz, Hypolaïs
d'Upcher, Aigle de Verreaux, Sterne à joues blanches, Goéland à iris blanc, Bulbul d'Arabie,
Martin-chasseur de Smyrne, Iranie à gorge blanche, Moineau à gorge jaune, Pétrel de Madère.

Il faut y ajouter **Sizerin blanchâtre et Sizerin flammé**. L'étape 1 a trouvé 30 photos pour
chacun, mais iNaturalist regroupe désormais ces deux espèces : ce sont les mêmes photos, que
`retirer_doublons` écarte puisqu'elles apparaissent sous deux espèces. C'est l'essentiel des 100
doublons retirés.

La plupart de ces espèces vivent hors du lieu « Europe » d'iNaturalist (Afrique du Nord,
Moyen-Orient, Canaries, Madère, Chypre) ou y sont très rares. Quelques espèces courantes en Europe
(Héron garde-bœufs, Mergule nain…) n'ont sans doute aucune photo parce que leur nom scientifique ne
correspond plus à la taxonomie d'iNaturalist. Pour ces 104 classes, la tête est quand même ajustée,
mais sans aucun exemple de l'espèce.

## Étape 4 : validation affichée par Birder à chaque époque

Commande : `--pretrained --allow-empty --freeze-body --freeze-bn --rgb-mean 0.5248 0.5372 0.5086
--rgb-std 0.2135 0.2103 0.2622`, 5 époques, lots de 32, taux 0,01 (cosinus), lissage 0,1,
augmentation 2, graine 2026. Soit 411 paquets par époque, environ 25 photos par seconde et à peu
près 10 min par époque.

| Époque | Perte de validation | Précision de validation (707 classes) |
|---:|---:|---:|
| 1 | 2,3351 | 67,72 % |
| 2 | 2,2932 | 68,13 % |
| 3 | 2,2663 | 68,65 % |
| 4 | 2,2574 | 68,55 % |
| 5 | 2,2574 | 68,55 % |

Les époques 4 et 5 donnent les mêmes résultats : avec 5 époques, le planificateur cosinus amène le
taux d'apprentissage à zéro pour la dernière. Comme lors de l'exécution du 14/12, Birder affiche
l'avertissement « Training with RGB stats … but pretrained checkpoint was saved with … » alors que
les valeurs sont identiques (liste comparée à un tuple).

## Étape 5 : époque retenue

**Époque 4.** Le critère est la moyenne du 1er choix sur le lot de validation, entre les espèces de
Metz et les autres oiseaux.

| Époque | Espèces de Metz | Autres oiseaux | Moyenne (critère) | Top 3 (moyenne) |
|---:|---:|---:|---:|---:|
| 1 | 84,5 % | 73,5 % | 79,00 % | 87,7 % |
| 2 | 82,3 % | 74,3 % | 78,29 % | 87,5 % |
| 3 | 83,2 % | 74,5 % | 78,84 % | 87,5 % |
| **4 (retenue)** | 83,4 % | 74,6 % | **79,02 %** | 88,0 % |
| 5 | 83,4 % | 74,6 % | 79,02 % | 88,0 % |

L'époque 1 est presque à égalité (79,00 %) : elle est un peu meilleure à Metz mais oublie davantage
les autres oiseaux.

### Comparaison avec le modèle européen d'origine (copie de `resultats/evaluation.md`)

| Groupe | Photos | 1er choix : européen | 1er choix : nouveau | Top 3 : européen | Top 3 : nouveau |
|---|---:|---:|---:|---:|---:|
| Espèces de Metz, test (photos d'Europe) | 450 | 70,2 % | 82,7 % | 80,9 % | 89,6 % |
| Espèces de Metz, terrain (photos prises près de Metz) | 315 | 66,0 % | 77,8 % | 77,1 % | 87,9 % |
| Autres oiseaux, test (ne pas les oublier) | 2341 | 72,5 % | 74,8 % | 83,0 % | 85,1 % |
| Sans oiseau (classe « Unknown »), test | 22 | 68,2 % | 77,3 % | 86,4 % | 90,9 % |

Ici, les deux modèles répondent parmi les 707 classes : le modèle européen n'est plus limité à nos
20 espèces comme le 14/12. Ses scores à Metz sont donc plus bas qu'à l'époque, et les deux tableaux
ne se comparent pas directement. « Feral pigeon » et « Rock pigeon » sont regroupés pour les deux
modèles.

Test de McNemar (1er choix, mêmes photos) :

| Groupe | Seul le nouveau a raison | Seul l'européen a raison | p |
|---|---:|---:|---:|
| Espèces de Metz, test | 57 | 1 | 4 × 10⁻¹⁶ (significatif) |
| Espèces de Metz, terrain | 38 | 1 | 1,5 × 10⁻¹⁰ (significatif) |
| Autres oiseaux, test | 101 | 46 | 6,7 × 10⁻⁶ (significatif) |
| Sans oiseau, test | 4 | 2 | 0,688 (non significatif) |

**Le nouveau modèle fait nettement mieux sur les 20 espèces de Metz** : +12,5 points au test et
+11,8 points sur le terrain en 1er choix. Les autres oiseaux ne sont pas oubliés : ils gagnent même
+2,3 points. Sur les photos sans oiseau, l'écart n'est pas significatif (22 photos seulement). Au
terrain, l'Étourneau (57,9 %) et le Moineau domestique (71,4 %) restent les espèces les plus
faibles. Ils sont surtout confondus avec des espèces proches que le modèle à 707 classes connaît :
Étourneau unicolore et Moineau cisalpin, 3 photos chacun. Le détail par espèce et les confusions
sont dans `evaluation.md`.

## Étape 6 : vérification « appli » (bird.onnx + prétraitement de l'appli, onnxruntime)

| Groupe | Photos | 1er choix | Top 3 |
|---|---:|---:|---:|
| Espèces de Metz, test | 450 | 82,7 % | 89,6 % |
| Espèces de Metz, terrain | 315 | 76,2 % | 86,3 % |
| Autres oiseaux, test | 2 341 | 75,0 % | 85,1 % |

On retrouve les scores de Birder, à 1,6 point près sur le terrain (77,8 % → 76,2 %). L'écart vient
du redimensionnement de l'appli, qui diffère légèrement de celui de Birder. Photos sans oiseau :
1 sur 22 (4,5 %) reçoit pour un oiseau un score d'au moins 50 %. L'appli afficherait alors un oiseau
sans « Je ne suis pas sûr ». `labels.json` contient les 707 classes. bird.onnx pèse 47 Mo.

## Incidents et remarques

1. **Installation de torch** : `download.pytorch.org` est bloqué par le proxy de l'environnement.
   torch et torchvision ont donc été installés depuis PyPI (`pip install torch torchvision`). Cette
   roue contient aussi les bibliothèques CUDA, mais fonctionne sur processeur. Résultat :
   torch 2.16.0, puis `pip install -r requirements.txt` sans erreur.
2. **Étape 1, erreur HTTP 429 « normal_throttling »** : après 53 min et 529 classes, iNaturalist a
   demandé de ralentir. `fab_ia/http.py` ne réessayait que 3 fois, après 2 s puis 4 s, et l'étape 1
   s'est arrêtée sans rien écrire. **Correction** (`fab_ia/http.py`) : sur une réponse 429, le
   script attend 60 s et fait jusqu'à 6 essais. Les autres erreurs sont traitées comme avant.
   L'étape 1 a été relancée depuis le début. L'API l'a ralentie : 2 h 09 au lieu d'environ 40 min.
3. **Étape 4, GIF animés** : deux « photos » d'iNaturalist (`584894852`, classe Unknown, 62 images ;
   `779082389`, Puffin fuligineux, 37 images) étaient des GIF animés enregistrés en `.jpg`. Pillow
   les lit sans erreur, mais torchvision en tire 37 ou 62 images, et Birder s'est arrêté pendant
   l'époque 1 (« stack expects each tensor to be equal size »). **Correction**
   (`fab_ia/telechargement.py`) : `image_lisible` refuse désormais les images à plusieurs trames.
   Un test a été ajouté (`test_etape2_ecarte_les_images_animees`). Les étapes 2 et 3 ont été
   relancées (les 2 GIF ont été supprimés, aucun nouveau téléchargement), puis l'étape 4. Les
   9 autres fichiers qui n'étaient pas des JPEG sont des PNG d'une seule image, que Birder lit sans
   problème.
4. **Étape 5, groupe vide** : le lot terrain ne contient que les espèces de Metz. Pour le groupe
   « autres oiseaux », `sous_ensemble` créait donc un `Results` vide, que Birder refuse
   (`IndexError` dans `Results.__init__`). Le test `if len(a) == 0` venait trop tard.
   **Correction** (`etape5_evaluer.py`) : on vérifie que le lot contient des photos du groupe
   *avant* de construire le sous-ensemble. L'étape 5 a été relancée et a refait toutes les
   prédictions.
5. Après ces trois corrections, `python -m pytest -q` donne 36 tests réussis (35 avant, plus le
   nouveau test).
6. Les époques 4 et 5 sont identiques (taux d'apprentissage nul à la dernière époque du
   planificateur cosinus). On pourrait faire une époque de moins sans rien changer au résultat.
7. Peu de photos de Metz pour plusieurs espèces : Mouette rieuse 1 ; Geai et Martin-pêcheur 5
   chacun ; Pic vert 6 ; Chardonneret 10. Leurs scores « terrain » sont donc peu fiables. Le lot sans
   oiseau du test ne compte que 22 photos.
8. 104 classes sur 707 n'ont aucune photo, dont les deux sizerins regroupés par iNaturalist (voir
   plus haut). Pour améliorer ces classes, il faudrait vérifier dans `config/catalogue.csv` le nom
   scientifique accepté par iNaturalist (par exemple *Ardea ibis* pour le Héron garde-bœufs), puis
   relancer l'étape 1.
