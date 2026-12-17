# Journal d'exécution — Run du 14/12/2026

Trace du lancement qui a produit les fichiers présents dans `resultats/`.

- **Environnement** : Linux 4 cœurs CPU, 15 Go RAM (sans GPU), Python 3.13, PyTorch 2.15, Birder v0.9.0, ONNX Runtime 1.32.0.
- **Tests** : `pytest` vert (33/33).

## Rappel sur le premier essai (invalidé)

Un premier run avait été fait avant le passage à la recherche par `taxon_id` exact : 383 photos sur 3 377 (11,3 %) appartenaient à une autre espèce (surtout sur la pie bavarde, la corneille noire et le chardonneret). Ce run a été écarté ; tout ce qui suit correspond au second lancement après correction.

## Durées mesurées

| Étape | Durée | Résultat |
|---|---:|---|
| 1. `etape1_collecter.py` | 15 min 00 s | 3 350 photos retenues (7 doublons retirés, 0 erreur d'espèce) |
| 2. `etape2_telecharger.py` | 2 min 56 s | 3 350 / 3 350 (reprise sur les photos déjà présentes) |
| 3. `etape3_preparer.py` | 1 s | 5 lots créés (`train` 2 108, `val` 423, `test` 462, `terrain` 309, `hors_cat` 48) |
| 4. `etape4_entrainer.py` | 16 min 51 s | 10 époques sauvegardées |
| 5. `etape5_evaluer.py` | 4 min 07 s | Époque 5 retenue (avec regroupement `Feral pigeon`) |
| 6. `etape6_exporter.py` | 53 s | `resultats/app/bird.onnx` (44 Mo) + vérification ONNX |

## Photos collectées par espèce (Europe / Metz)

| Espèce | taxon_id | Europe | Metz |
|---|---:|---:|---:|
| Pigeon biset (*Columba livia*) | 3017 | 150 | 21 |
| Pigeon ramier (*Columba palumbus*) | 3048 | 150 | 15 |
| Moineau domestique (*Passer domesticus*) | 13858 | 150 | 14 |
| Merle noir (*Turdus merula*) | 12716 | 150 | 28 |
| Rougegorge familier (*Erithacus rubecula*) | 13094 | 150 | 13 |
| Mésange bleue (*Cyanistes caeruleus*) | 144849 | 150 | 21 |
| Mésange charbonnière (*Parus major*) | 203153 | 150 | 18 |
| Pie bavarde (*Pica pica*) | 891696 | 150 | 16 |
| Corneille noire (*Corvus corone*) | 204496 | 150 | 17 |
| Étourneau sansonnet (*Sturnus vulgaris*) | 14850 | 150 | 19 |
| Pinson des arbres (*Fringilla coelebs*) | 10070 | 150 | 15 |
| Chardonneret élégant (*Carduelis carduelis*) | 9398 | 150 | 10 |
| Geai des chênes (*Garrulus glandarius*) | 8088 | 150 | 5 |
| Pic vert (*Picus viridis*) | 144243 | 150 | 5 |
| Pic épeiche (*Dendrocopos major*) | 17871 | 150 | 14 |
| Cygne tuberculé (*Cygnus olor*) | 6921 | 150 | 30 |
| Héron cendré (*Ardea cinerea*) | 4954 | 150 | 30 |
| Grand Cormoran (*Phalacrocorax carbo*) | 4270 | 150 | 12 |
| Mouette rieuse (*Chroicocephalus ridibundus*) | 144510 | 150 | 1 |
| Martin-pêcheur d'Europe (*Alcedo atthis*) | 2599 | 150 | 5 |

Hors catalogue (zone de Metz, 48 photos) : Tourterelle turque (7), Rougequeue noir (7), Sittelle torchepot (4), Canard colvert (20), Foulque macroule (10).

## Validation pendant l'entraînement (étape 4)

| Époque | Loss val | Précision val (interne) |
|---:|---:|---:|
| 1 | 1,0907 | 83,92 % |
| 2 | 1,1276 | 83,92 % |
| 3 | 1,0628 | 82,98 % |
| 4 | 1,0839 | 83,69 % |
| 5 | 1,0667 | 84,87 % |
| 6 | 1,0600 | 84,63 % |
| 7 | 1,0594 | 83,69 % |
| 8 | 1,0615 | 84,16 % |
| 9 | 1,0591 | 83,69 % |
| 10 | 1,0591 | 83,69 % |

*(Note : Birder affiche un warning RGB stats même quand les valeurs sont identiques parce qu'il compare une liste à un tuple.)*

## Résultats finaux (étapes 5 et 6)

Avec le recadrage de l'appli, **l'époque 5** obtient le meilleur score de validation (89,1 % top 1 / 94,6 % top 3).

| Jeu d'essai | Modèle | 1er choix | Top 3 | McNemar (1er choix) |
|---|---|---:|---:|---|
| Test européen (462) | Européen filtré (avec regroupement pigeon) | 86,6 % | 92,4 % | — |
| Test européen (462) | **Spécialisé Metz** | **87,0 %** | **93,3 %** | 16 vs 14, p = 0,856 |
| Terrain messin (309) | Européen filtré (avec regroupement pigeon) | 86,1 % | 92,6 % | — |
| Terrain messin (309) | **Spécialisé Metz** | **87,7 %** | **94,5 %** | 11 vs 6, p = 0,332 |
| Vérif `bird.onnx` | Test / Terrain | 86,6 % / 87,1 % | 93,5 % / 94,5 % | — |

- Hors catalogue : **18,8 %** (9/48) dépassent 50 % de confiance.
- Sans le regroupement `Feral pigeon` → `Rock pigeon`, le modèle européen filtré tombait à 85,9 % (test) et 83,8 % (terrain), ce qui faussait la comparaison en faveur du modèle spécialisé.
- Les détails par espèce et confusions sont dans [evaluation.md](evaluation.md).
