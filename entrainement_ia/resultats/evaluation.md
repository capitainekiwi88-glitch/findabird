# Résultats de l'entraînement

Fichier produit par les étapes 5 et 6 le 2026-12-29 (ne pas modifier à la main).

Le nouveau modèle garde les 707 classes du modèle européen (706 oiseaux et « Unknown ») ; il est
comparé au modèle européen d'origine sur les mêmes photos. « Feral pigeon » et « Rock pigeon »
désignent la même espèce (pigeon biset) : leurs scores sont additionnés pour les deux modèles.

## Photos utilisées

| Lot | Photos |
|---|---:|
| training | 13134 |
| validation | 2909 |
| testing | 2813 |
| terrain | 315 |

## Choix de l'époque (lot de validation, 1er choix)

| Époque | Espèces de Metz | Autres oiseaux | Moyenne (critère) |
|---:|---:|---:|---:|
| 1 | 84,5 % | 73,5 % | 79,0 % |
| 2 | 82,3 % | 74,3 % | 78,3 % |
| 3 | 83,2 % | 74,5 % | 78,8 % |
| 4 (retenue) | 83,4 % | 74,6 % | 79,0 % |
| 5 | 83,4 % | 74,6 % | 79,0 % |

## Comparaison avec le modèle européen d'origine

| Groupe | Photos | 1er choix : européen | 1er choix : nouveau | Top 3 : européen | Top 3 : nouveau |
|---|---:|---:|---:|---:|---:|
| Espèces de Metz, test (photos d'Europe) | 450 | 70,2 % | 82,7 % | 80,9 % | 89,6 % |
| Espèces de Metz, terrain (photos prises près de Metz) | 315 | 66,0 % | 77,8 % | 77,1 % | 87,9 % |
| Autres oiseaux, test (ne pas les oublier) | 2341 | 72,5 % | 74,8 % | 83,0 % | 85,1 % |
| Sans oiseau (classe « Unknown »), test | 22 | 68,2 % | 77,3 % | 86,4 % | 90,9 % |

L'écart est-il dû au hasard ? (test de McNemar sur les mêmes photos, 1er choix)

- Espèces de Metz, test (photos d'Europe) : seul le nouveau modèle a raison sur 57 photos, seul le modèle européen sur 1 ; p = 0,000 (écart significatif)
- Espèces de Metz, terrain (photos prises près de Metz) : seul le nouveau modèle a raison sur 38 photos, seul le modèle européen sur 1 ; p = 0,000 (écart significatif)
- Autres oiseaux, test (ne pas les oublier) : seul le nouveau modèle a raison sur 101 photos, seul le modèle européen sur 46 ; p = 0,000 (écart significatif)
- Sans oiseau (classe « Unknown »), test : seul le nouveau modèle a raison sur 4 photos, seul le modèle européen sur 2 ; p = 0,688 (écart non significatif)

## Détail des espèces de Metz (1er choix, nombre de photos entre parenthèses)

| Espèce | Test : européen | Test : nouveau | Terrain : européen | Terrain : nouveau |
|---|---:|---:|---:|---:|
| Pigeon biset | 66,7 % (21) | 76,2 % (21) | 72,7 % (22) | 72,7 % (22) |
| Pigeon ramier | 73,7 % (19) | 78,9 % (19) | 60,0 % (15) | 86,7 % (15) |
| Moineau domestique | 38,5 % (13) | 76,9 % (13) | 50,0 % (14) | 71,4 % (14) |
| Merle noir | 84,6 % (26) | 80,8 % (26) | 64,3 % (28) | 71,4 % (28) |
| Rougegorge familier | 85,2 % (27) | 96,3 % (27) | 69,2 % (13) | 76,9 % (13) |
| Mésange bleue | 63,0 % (27) | 77,8 % (27) | 71,4 % (21) | 76,2 % (21) |
| Mésange charbonnière | 61,1 % (18) | 72,2 % (18) | 78,9 % (19) | 78,9 % (19) |
| Pie bavarde | 84,2 % (38) | 92,1 % (38) | 81,2 % (16) | 93,8 % (16) |
| Corneille noire | 55,0 % (20) | 70,0 % (20) | 76,5 % (17) | 88,2 % (17) |
| Étourneau sansonnet | 42,9 % (21) | 61,9 % (21) | 36,8 % (19) | 57,9 % (19) |
| Pinson des arbres | 68,8 % (32) | 87,5 % (32) | 60,0 % (15) | 66,7 % (15) |
| Chardonneret élégant | 79,2 % (24) | 79,2 % (24) | 80,0 % (10) | 90,0 % (10) |
| Geai des chênes | 57,9 % (19) | 68,4 % (19) | 40,0 % (5) | 80,0 % (5) |
| Pic vert | 80,0 % (25) | 88,0 % (25) | 66,7 % (6) | 83,3 % (6) |
| Pic épeiche | 73,3 % (15) | 93,3 % (15) | 71,4 % (14) | 92,9 % (14) |
| Cygne tuberculé | 71,4 % (21) | 90,5 % (21) | 66,7 % (30) | 76,7 % (30) |
| Héron cendré | 82,4 % (17) | 94,1 % (17) | 70,0 % (30) | 76,7 % (30) |
| Grand Cormoran | 57,7 % (26) | 76,9 % (26) | 46,7 % (15) | 80,0 % (15) |
| Mouette rieuse | 65,0 % (20) | 85,0 % (20) | 100,0 % (1) | 100,0 % (1) |
| Martin-pêcheur d'Europe | 85,7 % (21) | 95,2 % (21) | 80,0 % (5) | 80,0 % (5) |

## Confusions les plus fréquentes du nouveau modèle (vraie espèce → réponse)

- Espèces de Metz, test (photos d'Europe) : Mésange bleue → Mésange charbonnière (3 photos)
- Espèces de Metz, test (photos d'Europe) : Corneille noire → Hooded crow (2 photos)
- Espèces de Metz, test (photos d'Europe) : Pinson des arbres → Hawfinch (2 photos)
- Espèces de Metz, test (photos d'Europe) : Geai des chênes → Unknown (2 photos)
- Espèces de Metz, test (photos d'Europe) : Grand Cormoran → Pygmy cormorant (2 photos)
- Espèces de Metz, terrain (photos prises près de Metz) : Étourneau sansonnet → Spotless starling (3 photos)
- Espèces de Metz, terrain (photos prises près de Metz) : Moineau domestique → Italian sparrow (3 photos)
- Espèces de Metz, terrain (photos prises près de Metz) : Merle noir → Corneille noire (2 photos)
- Espèces de Metz, terrain (photos prises près de Metz) : Pigeon biset → Unknown (2 photos)
- Espèces de Metz, terrain (photos prises près de Metz) : Corneille noire → Étourneau sansonnet (1 photos)
- Autres oiseaux, test (ne pas les oublier) : Common snipe → Jack snipe (3 photos)
- Autres oiseaux, test (ne pas les oublier) : Eurasian coot → Red-knobbed coot (3 photos)
- Autres oiseaux, test (ne pas les oublier) : Green warbler → Greenish warbler (3 photos)
- Autres oiseaux, test (ne pas les oublier) : Lesser white-fronted goose → Greater white-fronted goose (3 photos)
- Autres oiseaux, test (ne pas les oublier) : Sykess warbler → Booted warbler (3 photos)
- Sans oiseau (classe « Unknown »), test : Unknown → White-throated kingfisher (1 photos)
- Sans oiseau (classe « Unknown »), test : Unknown → Rougegorge familier (1 photos)
- Sans oiseau (classe « Unknown »), test : Unknown → Golden pheasant (1 photos)
- Sans oiseau (classe « Unknown »), test : Unknown → Lady Amhersts pheasant (1 photos)
- Sans oiseau (classe « Unknown »), test : Unknown → Cygne tuberculé (1 photos)

## Vérification avec le modèle exporté (bird.onnx et prétraitement de l'appli)

| Groupe | Photos | 1er choix | Top 3 |
|---|---:|---:|---:|
| Espèces de Metz, test | 450 | 82,7 % | 89,6 % |
| Espèces de Metz, terrain | 315 | 76,2 % | 86,3 % |
| Autres oiseaux, test | 2341 | 75,0 % | 85,1 % |

Photos sans oiseau : sur 22 photos, 4,5 % reçoivent pour un oiseau un score d'au moins 50,0 % : l'appli afficherait alors un oiseau sans « Je ne suis pas sûr ».

Taille de bird.onnx : 47 Mo.
