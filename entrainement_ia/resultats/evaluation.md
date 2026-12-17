# Résultats de l'entraînement

Fichier produit par les étapes 5 et 6 le 2026-12-14 (ne pas modifier à la main).

## Photos utilisées

| Lot | Photos |
|---|---:|
| training | 2108 |
| validation | 423 |
| testing | 462 |
| terrain | 309 |
| hors_catalogue | 48 |

## Choix de l'époque (lot de validation)

| Époque | 1er choix | Top 3 |
|---:|---:|---:|
| 1 | 87,7 % | 92,4 % |
| 2 | 87,7 % | 93,4 % |
| 3 | 88,7 % | 94,6 % |
| 4 | 87,5 % | 94,3 % |
| 5 (retenue) | 89,1 % | 94,6 % |
| 6 | 88,9 % | 94,1 % |
| 7 | 87,7 % | 94,3 % |
| 8 | 87,9 % | 94,6 % |
| 9 | 87,9 % | 94,3 % |
| 10 | 87,9 % | 94,3 % |

## Comparaison avec le modèle européen filtré

| Jeu d'essai | Modèle | Photos | 1er choix | Top 3 |
|---|---|---:|---:|---:|
| Test européen | RegNet européen filtré | 462 | 86,6 % | 92,4 % |
| Test européen | RegNet spécialisé Metz | 462 | 87,0 % | 93,3 % |
| Terrain messin | RegNet européen filtré | 309 | 86,1 % | 92,6 % |
| Terrain messin | RegNet spécialisé Metz | 309 | 87,7 % | 94,5 % |

Modèle européen filtré : ses réponses sont limitées à nos 20 espèces, et une classe européenne qui
désigne la même espèce qu'une des nôtres compte pour elle (« Feral pigeon » pour « Rock pigeon »).

Le gain est-il dû au hasard ? (test de McNemar sur les mêmes photos, 1er choix)

- Test européen : seul le modèle spécialisé a raison sur 16 photos, seul le modèle européen sur 14 ; p = 0,856 (écart non significatif)
- Terrain messin : seul le modèle spécialisé a raison sur 11 photos, seul le modèle européen sur 6 ; p = 0,332 (écart non significatif)

## Détail par espèce (1er choix, nombre de photos entre parenthèses)

| Espèce | Test : filtré | Test : spécialisé | Terrain : filtré | Terrain : spécialisé |
|---|---:|---:|---:|---:|
| Pigeon biset | 90,9 % (22) | 90,9 % (22) | 76,2 % (21) | 85,7 % (21) |
| Pigeon ramier | 73,7 % (19) | 78,9 % (19) | 80,0 % (15) | 93,3 % (15) |
| Moineau domestique | 100,0 % (19) | 100,0 % (19) | 100,0 % (14) | 100,0 % (14) |
| Merle noir | 77,8 % (27) | 81,5 % (27) | 85,7 % (28) | 85,7 % (28) |
| Rougegorge familier | 93,3 % (30) | 93,3 % (30) | 92,3 % (13) | 92,3 % (13) |
| Mésange bleue | 72,0 % (25) | 68,0 % (25) | 81,0 % (21) | 81,0 % (21) |
| Mésange charbonnière | 90,0 % (20) | 85,0 % (20) | 88,9 % (18) | 88,9 % (18) |
| Pie bavarde | 95,2 % (21) | 85,7 % (21) | 100,0 % (16) | 100,0 % (16) |
| Corneille noire | 73,3 % (15) | 73,3 % (15) | 88,2 % (17) | 88,2 % (17) |
| Étourneau sansonnet | 84,0 % (25) | 92,0 % (25) | 73,7 % (19) | 73,7 % (19) |
| Pinson des arbres | 81,8 % (33) | 81,8 % (33) | 80,0 % (15) | 80,0 % (15) |
| Chardonneret élégant | 73,7 % (19) | 68,4 % (19) | 90,0 % (10) | 100,0 % (10) |
| Geai des chênes | 77,8 % (18) | 83,3 % (18) | 80,0 % (5) | 100,0 % (5) |
| Pic vert | 87,5 % (24) | 75,0 % (24) | 80,0 % (5) | 80,0 % (5) |
| Pic épeiche | 100,0 % (20) | 100,0 % (20) | 85,7 % (14) | 85,7 % (14) |
| Cygne tuberculé | 100,0 % (20) | 100,0 % (20) | 86,7 % (30) | 86,7 % (30) |
| Héron cendré | 94,7 % (19) | 94,7 % (19) | 90,0 % (30) | 86,7 % (30) |
| Grand Cormoran | 93,9 % (33) | 100,0 % (33) | 91,7 % (12) | 91,7 % (12) |
| Mouette rieuse | 76,7 % (30) | 90,0 % (30) | 100,0 % (1) | 100,0 % (1) |
| Martin-pêcheur d'Europe | 95,7 % (23) | 91,3 % (23) | 80,0 % (5) | 80,0 % (5) |

## Confusions les plus fréquentes du modèle spécialisé (vraie espèce → réponse)

- Test européen : Mésange bleue → Mésange charbonnière (7 photos)
- Test européen : Pic vert → Mésange charbonnière (4 photos)
- Test européen : Mésange charbonnière → Mésange bleue (3 photos)
- Test européen : Merle noir → Pic épeiche (2 photos)
- Test européen : Pinson des arbres → Geai des chênes (2 photos)
- Terrain messin : Mésange bleue → Mésange charbonnière (4 photos)
- Terrain messin : Héron cendré → Cygne tuberculé (2 photos)
- Terrain messin : Pigeon biset → Pigeon ramier (2 photos)
- Terrain messin : Corneille noire → Étourneau sansonnet (1 photos)
- Terrain messin : Corneille noire → Grand Cormoran (1 photos)

## Vérification avec le modèle exporté (bird.onnx et prétraitement de l'appli)

| Jeu d'essai | Photos | 1er choix | Top 3 |
|---|---:|---:|---:|
| Test européen | 462 | 86,6 % | 93,5 % |
| Terrain messin | 309 | 87,1 % | 94,5 % |

Espèces hors catalogue : sur 48 photos d'oiseaux que le modèle n'a pas appris, 18,8 % reçoivent un score d'au moins 50,0 % : l'appli afficherait alors une réponse fausse sans « Je ne suis pas sûr ».

Taille de bird.onnx : 44 Mo.
