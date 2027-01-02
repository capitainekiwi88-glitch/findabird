# Notes techniques

Ce que l'on fait souvent, ou ce qu'il faut savoir avant de toucher au code.

## Comment les données circulent

L'appli lit et écrit toujours **sur le téléphone** (SQLite), tout de suite et même sans réseau. Chaque modification est aussi notée dans une file d'attente, gardée sur le téléphone. Dès qu'il y a du réseau, un service l'envoie à Supabase. Rien n'est perdu si l'appli est fermée.

Le catalogue (oiseaux, badges, défis) fait le chemin inverse : il est livré avec l'appli (`assets/data/`), puis remplacé par la copie de Supabase quand elle existe.

Le pattern Strategy est utilisé pour la synchronisation (hors ligne / Supabase), l'export du carnet (CSV / JSON) et les règles des badges.

## Brancher Supabase

Sans configuration, l'appli marche à 100 % en local. C'est voulu, il n'y a pas d'erreur.

1. Créer un projet sur database.new (région d'Europe).
2. SQL Editor : lancer dans cet ordre `supabase/schema.sql`, `supabase/catalogue.sql`, puis :
   - `supabase/photos.sql` : dossier privé des photos (une par observation) ;
   - `supabase/communaute.sql` : fonction qui donne à la carte les observations des autres (partagées, position arrondie) ;
   - `supabase/corrections.sql` : table des corrections d'espèce faites par les utilisateurs.
3. Authentication > Sign In / Providers : activer *Allow anonymous sign-ins*.
4. Créer `.env.local` à côté de `package.json` (pas de guillemets, pas d'espace autour du `=`) :

   ```
   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxxx
   ```

5. Relancer : `npx expo start --dev-client --clear`

Chaque membre crée son propre `.env.local`. Il ne se pousse **jamais** sur Git. Ne jamais mettre la clé « secret » dans l'appli.

Si ça ne marche pas, la console Expo affiche « Envoi refusé pour la table… » avec la cause. Dans Supabase, *Authentication > Users* doit montrer un utilisateur anonyme après le premier lancement.

## Photos et corrections

- Une photo est réduite (1024 px, JPEG), gardée sur le téléphone, puis envoyée à Supabase Storage (`<utilisateur>/<observation>.jpg`). Les envois ratés repartent au lancement (`uploadPendingPhotos`).
- Quand l'IA se trompe, l'utilisateur choisit la bonne espèce : la photo et l'espèce vont dans `correction` (+ Storage, dossier `corrections/`).
- Récupérer ces photos pour réentraîner le modèle : `py outils/exporter_corrections.py` (clé « secret » en variable d'environnement, jamais dans l'appli). Elles sont rangées par espèce ; à trier avant usage.

## Tests

`npm test` lance Jest (règles, données locales, synchronisation, hook du carnet). `npm run test:coverage` affiche la couverture. Voir `TESTS.md`.

## Modifier le catalogue des oiseaux

Les fichiers de `assets/data/` (`oiseaux.json`, `badges.json`, `defis.json`) sont la référence. Ne pas modifier les tables à la main dans Supabase.

```powershell
py generer_sql.py
```

Puis recoller `supabase/catalogue.sql` dans le SQL Editor.

Si le modèle d'IA change :

```powershell
py export_assets.py
py generer_oiseaux.py
py generer_sql.py
```

Les noms français viennent des listes BirdNET, via le nom scientifique (nom anglais du modèle → nom scientifique → nom français). 101 noms ont été écrits à la main (tableau `ALIAS` de `generer_oiseaux.py`) : à relire sur Oiseaux.net ou Avibase.

## Quand recompiler

- Code JS/TS modifié : rien à faire, l'appli se recharge.
- Fichier de config ou `.env.local` modifié : `npx expo start --dev-client --clear`.
- Librairie native ajoutée ou mise à jour (`expo-sqlite`, `expo-network`, `expo-sharing`, `expo-crypto`, `react-native-svg`, ONNX…) : `npm install`, puis
  ```powershell
  npx expo prebuild --clean --platform android
  npx expo run:android
  ```
- Ajouter une librairie : toujours `npx expo install <nom>` (pas `npm install`), pour avoir la version compatible avec notre SDK.

## Organisation de `src/`

```
app/(tabs)/   les 5 onglets (index, explore, identifier, carte, profil)
app/reglages  la page Réglages, au-dessus des onglets
components/   dessiner ce qu'on leur donne, rien d'autre
hooks/        rassembler les données d'un écran
lib/rules/    calculs (stats, badges, défi), sans lire ni écrire
lib/data/     lecture et écriture locale (profil, réglages, observations)
lib/sync/     file d'attente et stratégies d'envoi
lib/export/   export du carnet
lib/photos, lib/corrections   photos et corrections (stockage Supabase)
```

Chaque couche ne connaît que celle du dessous : un écran ne sait pas que SQLite existe.

## Provisoire

- Profil de démonstration « Camille Martin » (212 observations), installé au premier lancement : `src/lib/data/demo.ts`, appelé dans `src/app/_layout.tsx`. À retirer quand l'appli enregistre de vraies observations.
- Comptes Supabase anonymes par défaut ; l'écran « Mon compte » permet de les relier à un e-mail pour retrouver son carnet.
- 20 badges sur 24 et un seul défi : exemples à valider en équipe.
- « Supprimer mes données » efface les lignes et les photos, pas le compte Supabase ni les corrections envoyées pour l'IA.