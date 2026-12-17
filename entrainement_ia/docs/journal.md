# Journal d'avancement

Suivi chronologique de la mise en place du pipeline d'entraînement, des problèmes rencontrés et des résultats obtenus.

## 13 décembre 2026 — Mise en place

- Analyse du contrat avec l'appli (`findabird/src/lib/birdModel.ts` et `export_assets.py`) : entrée `1 × 3 × 256 × 256`, `labels.json`, `model_config.json` (`crop_ratio = 1.14`, stats RGB), softmax + top 3 + seuil de confiance à 50 %.
- Lecture de la documentation de Birder 0.9.0 (`train`, `predict`, `convert-model`, `download-model`).
- Écriture du pipeline complet : `parametres.py`, `config/*.csv`, les 12 modules de `fab_ia/`, les 6 scripts `etape1..6_*.py`, `verifier_photo.py` et les tests unitaires `pytest`.
- Premier test à blanc hors réseau sur de fausses images colorées pour valider l'enchaînement des étapes 3 à 6, les formats de fichiers et la correspondance entre `birder.scripts.predict` et l'inférence ONNX.

## 14 décembre 2026 — Premier entraînement (invalidé) et corrections

Un premier lancement complet des 6 étapes a eu lieu, mais les résultats contenaient deux anomalies importantes :

1. **Bug de collecte (`taxon_name` sur iNaturalist)** : la pie bavarde avait un score anormalement bas (13,6 %) avec une grosse confusion pie / pic épeiche. En vérifiant les images et les observations via l'API, on a constaté que `taxon_name` matche aussi les synonymes et noms communs étrangers (ex. *Pica pica* remontait des pics à cause de *Pica-pau* en portugais). Au total, **383 photos sur 3 377 (11,3 %)** n'étaient pas de la bonne espèce, et 56 photos apparaissaient sous deux espèces.
2. **Mauvaise normalisation RGB** : Birder affichait un avertissement car il utilisait ses stats RGB par défaut au lieu de celles avec lesquelles `regnet_y_1_6g_eu-common` avait été entraîné.

**Corrections apportées avant de relancer :**
- Recherche par `taxon_id` exact + vérification du nom scientifique sur chaque observation + suppression des doublons et photos partagées entre espèces.
- Ajout de `--freeze-bn` (sinon les statistiques BatchNorm continuaient de bouger malgré `--freeze-body`) et passage explicite de `--rgb-mean` et `--rgb-std` lus dans le checkpoint européen.
- Répartition stabilisée par hachage SHA-256 de la sortie (avant, une photo manquante décalait 20 à 30 % des lots).
- Petites améliorations de robustesse : retry sur coupure réseau, détection des JPEG tronqués, support du BOM UTF-8 sur les CSV, `--force` sur la conversion ONNX, quota mensuel équilibré sur les 12 mois.

## 14 décembre 2026 — Second entraînement (modèle actuel)

Relance complète des 6 étapes avec le code corrigé (sur CPU 4 cœurs : ~15 min collecte, ~3 min pour les nouvelles photos, ~17 min entraînement, ~5 min évaluation, ~1 min export).

- **3 350 photos** retenues (7 doublons retirés), **0 erreur d'espèce** après vérification sur l'API.
- Lots : 2 108 apprentissage, 423 validation, 462 test européen, 309 terrain Metz, 48 hors catalogue.
- **Époque retenue : époque 5** (89,1 % en validation au 1er choix).

### Correction de la comparaison (regroupement du pigeon)

Lors de la première évaluation, le modèle européen filtré était pénalisé sur le pigeon biset : il prédisait souvent `Feral pigeon` (pigeon des villes), une classe supprimée lors du filtrage sur nos 20 espèces. On a ajouté la colonne `equivalents_europeens` dans `config/especes.csv` pour regrouper `Feral pigeon` avec `Rock pigeon`, puis relancé les étapes 5 et 6 sur le même modèle (33 tests `pytest` verts).

| Jeu d'essai | RegNet européen filtré | RegNet spécialisé Metz | Test de McNemar (1er choix) |
|---|---|---|---|
| Test européen (462 photos) | 86,6 % / 92,4 % (top 3) | **87,0 %** / **93,3 %** | p = 0,856 (non significatif) |
| Terrain messin (309 photos) | 86,1 % / 92,6 % (top 3) | **87,7 %** / **94,5 %** | p = 0,332 (non significatif) |
| Vérif ONNX (`bird.onnx`) | — | 86,6 % (test) / 87,1 % (terrain) | — |

## Conclusions

- **Gain non démontré statistiquement** : le modèle spécialisé est devant sur les 4 mesures (+0,4 à +1,9 pt), mais aucun écart n'est significatif au test de McNemar. Une fois limité à nos 20 espèces avec le regroupement du pigeon, le modèle européen fait déjà presque aussi bien.
- **Ce qui fonctionne bien** : pipeline reproductible, modèle propre à 20 classes prêt pour l'appli (44 Mo en ONNX), bonne cohérence entre les scores Birder et `bird.onnx`.
- **Points faibles restants** :
  - confusion principale : mésange bleue → mésange charbonnière (7 erreurs au test, 4 à Metz) ;
  - espèces hors catalogue : 9 photos sur 48 (18,8 %) dépassent 50 % de confiance (surtout des tourterelles prises pour des pigeons ramiers, et des colverts/foulques pris pour des cormorans) ;
  - lot terrain trop petit sur certaines espèces (1 mouette, 5 geais, 5 pics verts, 5 martins-pêcheurs).

Pour dépasser ce plateau, il faudra surtout plus de photos (notamment à Metz), un dégel partiel du réseau (`--freeze-stages`), ou un meilleur cadrage de l'oiseau côté appli.
