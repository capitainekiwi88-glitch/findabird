# Choix techniques

Résumé des principaux choix faits dans `parametres.py` et dans le code, en lien avec le rapport 10 et la doc de Birder (v0.9.0).

## 1. Modèle de départ : `regnet_y_1_6g_eu-common`

On part du même modèle que l'appli actuelle : léger pour un smartphone (~44 Mo en ONNX, images 256 × 256) et déjà préentraîné sur la faune européenne.

Un modèle comme `convnext_v2_tiny` est un peu plus précis sur les benchmarks de Birder (+3,9 pts), mais il travaille en 384 × 384, demande environ 6 fois plus de calcul et pèse ~115 Mo en ONNX (trop lourd pour GitHub sans LFS et plus lent sur téléphone). Il reste possible de le tester plus tard en changeant les constantes dans `parametres.py` et l'optimiseur dans `fab_ia/commandes.py`.

## 2. Réglages d'entraînement

On suit la recette de *linear probing* de la doc Birder pour RegNet, adaptée à un entraînement sur une seule machine :

| Paramètre | Valeur | Pourquoi |
|---|---|---|
| `--freeze-body` + `--freeze-bn` | activés | On garde le corps européen intact (poids + stats BatchNorm) et on n'entraîne que la tête sur nos ~2 100 photos |
| `--epochs` | 10 | Une simple couche linéaire converge vite |
| `--batch-size` | 32 | Adapté à un PC sans GPU (la recette Birder utilise 128 sur 2 GPU) |
| `--lr` | 0,025 | 0,1 dans la recette, divisé par 4 pour suivre la taille de batch (128 → 32) |
| `--lr-scheduler` | `cosine` | Décroissance progressive du learning rate |
| `--aug-level` | 2 | Augmentations légères (recadrage, rotation légère, luminosité/contraste, flip horizontal, effacement partiel) |
| `--smoothing-alpha` | 0,1 | Évite un modèle trop confiant sur ses prédictions |
| `--rgb-mean` / `--rgb-std` | lues dans le `.pt` de départ | Par défaut Birder utilise d'autres stats RGB : on force celles des poids européens pour ne pas décaler les entrées du corps figé |
| `--save-frequency` | 1 | Sauvegarde à chaque époque pour pouvoir choisir la meilleure en validation |
| `--seed` | 2026 | Rend les lancements reproductibles |

Les options `--mixup-alpha`, `--cutmix`, `--amp` et `--compile` de la recette d'origine ne sont pas reprises : peu utiles sur un *linear probing* court sur un petit modèle, et orientées GPU multi-cartes.

## 3. Espèces et labels

- **20 espèces** issues de la sélection du rapport 10 (oiseaux courants des parcs, rues et berges de Metz).
- **Labels anglais de Birder conservés** dans `config/especes.csv` pour rester directement compatibles avec `birdModel.ts` et le catalogue `oiseaux.json` de l'appli.
- **Pigeon biset** : on garde `Rock pigeon` (*Columba livia*). Sur iNaturalist, la recherche sur *Columba livia* inclut aussi les pigeons des villes (*Feral pigeon*). Pour une comparaison équitable à l'étape 5, `equivalents_europeens` regroupe `Feral pigeon` dans `Rock pigeon` côté modèle européen filtré.
- **5 espèces hors catalogue** (`config/hors_catalogue.csv`) : tourterelle turque, rougequeue noir, sittelle torchepot, canard colvert et foulque macroule — choisies parce qu'elles sont fréquentes à Metz et visuellement proches de certaines espèces apprises.

## 4. Collecte iNaturalist et répartition

- **Qualité « recherche » uniquement** (identifications confirmées) et licences **CC0, CC BY, CC BY-NC** (auteurs conservés dans `resultats/manifeste.csv`).
- **Recherche par `taxon_id` exact** puis double vérification sur le nom scientifique de chaque observation : le paramètre `taxon_name` d'iNaturalist est trop permissif et renvoyait d'autres espèces (voir `docs/journal.md`).
- **Déduplication** : on supprime toute photo apparaissant sous deux espèces différentes (ex. deux oiseaux sur la même photo) et les doublons d'une même espèce.
- **Variété** : 1 photo par observation, max 3 observations par observateur/espèce/zone, taille `medium` (500 px max, largement suffisant pour du 256 × 256), réparties sur les 12 mois de l'année (150 photos/espèce en Europe hors Metz, jusqu'à 30 à Metz dans un rayon de 25 km).
- **Respect de l'API** : pause d'1 seconde entre requêtes (limite de 60 req/min d'iNaturalist).
- **Split par sortie (SHA-256)** : environ 70 % train / 15 % val / 15 % test, en gardant toujours ensemble les photos prises par un même observateur le même jour. Les coordonnées GPS exactes ne sont pas stockées dans le manifeste (uniquement la distance à Metz).

## 5. Évaluation et organisation du code

- **Choix de l'époque via `birder.scripts.predict`** : la validation interne de `train` n'utilise pas le même recadrage que l'appli. Passer par `predict --center-crop 0.875 --simple-crop` évalue chaque époque dans les vraies conditions d'usage.
- **Pas de réécriture de Birder** : les scripts appellent directement les commandes officielles (`birder.scripts.train`, `birder.scripts.predict`, `birder.tools convert-model`) ; `fab_ia/` gère la collecte, le split, les métriques, le rapport et l'export.
- **Code découpé et testable** : un module par rôle dans `fab_ia/`, réglages centralisés dans `parametres.py`, bibliothèque standard (`urllib`, `csv`) pour la collecte, et injection des dépendances réseau/prédiction pour que les 33 tests `pytest` tournent sans Internet.
- **Versionnement Git** : on versionne le code, la doc et `resultats/` (manifeste, scores, et les 3 fichiers de `resultats/app/`). Les dossiers lourds ou régénérables (`data/`, `models/`, `results/`, `runs/`, `.venv/`) sont dans `.gitignore`.

## 6. Pistes pour la suite

Le *linear probing* seul ne montre pas de gain significatif par rapport au modèle européen filtré. Pistes à tester ensuite :
- compléter le lot terrain de Metz avec nos propres photos prises à l'appli (surtout pour les espèces sous-représentées) ;
- augmenter le nombre de photos d'apprentissage et dégeler les derniers étages du réseau (`--freeze-stages`) pour améliorer les espèces les plus faibles (mésange bleue, chardonneret, corneille, pic vert) ;
- ajouter une classe `Unknown` ou remonter le seuil de confiance de l'appli pour limiter les faux positifs hors catalogue ;
- tester un backbone plus précis (ex. `convnext_v2_tiny`) si la taille et la vitesse restent acceptables sur Android.
