Find AI Bird (Made with [Expo](https://docs.expo.dev/))
--------------------------------------------------
  Projet SAE 5.01
     IUT Metz
--------------------------------------------------

Application de reconnaissance d'oiseaux par 
Intelligence Artificielle entraînée.

--------------------------------------------------

Fonctionnalités : identification par photo, galerie ou mode direct,
carnet, carte communautaire, compte de sauvegarde, corrections de l'IA.

--------------------------------------------------

Dernier rapport* : 26/12/2026

* ./rapports/rapport_******

--------------------------------------------------

Configuration unique (Windows & Android)

1. **Outils à installer :** **Git**, **Node.js (LTS)**, **Python 3.11+** (pour générer le modèle d'IA) et **Android Studio** (laisser l'installation par défaut du SDK).
2. **Dans Android Studio** (*Settings → Languages & Frameworks → Android SDK → SDK Tools*, cocher *Show Package Details*), installer :
   - `Android SDK Platform-Tools` & `Build-Tools`
   - `NDK (Side by side)`
   - `CMake 3.31.6` (obligatoire pour gérer les chemins longs) - version obligatoire
3. **Variables d'environnement Windows (Utilisateur) :**
   - `ANDROID_HOME` = `C:\Users\<username>\AppData\Local\Android\Sdk` (le dossier `Sdk`, **sans** `\platform-tools` à la fin)
   - `JAVA_HOME` = `C:\Program Files\Android\Android Studio\jbr` (**sans** `\bin`)
   - Ajouter `C:\Users\<username>\AppData\Local\Android\Sdk\platform-tools` au `Path`
   - Fermer et rouvrir PowerShell / VS Code après modification
4. **Activer les chemins longs Windows** (PowerShell en **Administrateur**, puis redémarrer le PC) :
   ```powershell
   New-ItemProperty -Path "HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem" -Name "LongPathsEnabled" -Value 1 -PropertyType DWORD -Force
   git config --global core.longpaths true
   New-Item -ItemType Directory -Force "$env:USERPROFILE\.gradle" | Out-Null
   Add-Content "$env:USERPROFILE\.gradle\gradle.properties" "android.cmakeVersion=3.31.6"
   ```
5. **Téléphone Android :** Activer le **débogage USB** (Options développeur) et accepter l'autorisation au branchement (`adb devices` doit afficher `device`).
6. **Antivirus :** ajouter une exclusion pour le dossier du projet et pour `C:\Users\<username>\.gradle` (il peut bloquer Metro et ralentir la compilation).

---

Installation et lancement

> **Important :** Cloner dans un dossier très court sans espaces (`C:\fab`), sinon la compilation C++ peut échouer.

```powershell
git clone https://github.com/capitainekiwi88-glitch/findabird.git C:\fab
cd C:\fab\findabird
npm install
```
*(Applique automatiquement les patchs ONNX via `postinstall`.)*

### Génération du modèle d'IA (une seule fois, obligatoire)

Le modèle n'est **pas** dans Git (`assets/bird.onnx`, `assets/labels.json` et `assets/model_config.json` sont dans le `.gitignore`).
Sans lui, l'app affiche `Unable to resolve module ../../assets/labels.json`.

Deux possibilités. Toujours depuis `C:\fab\findabird` :

**A. Modèle réentraîné (celui de notre application)** : copier les 3 fichiers de `entrainement_ia/resultats/app/` (`bird.onnx`, `labels.json`, `model_config.json`) dans `assets/`. Ne **pas** lancer `export_assets.py` ensuite : il remet le modèle d'origine.

**B. Modèle Birder d'origine :**
```powershell
py -m pip install birder onnx onnxruntime pillow
py -m birder.tools download-model regnet_y_1_6g_eu-common
py -m birder.tools convert-model -n regnet_y_1_6g -t eu-common --onnx
py export_assets.py
```

Les commandes créent :
- `models/` : modèle téléchargé et converti (temporaire, ne pas le versionner)
- `assets/` : `bird.onnx`, `labels.json` et `model_config.json`, utilisés par l'app

### Première compilation (10 à 25 min)
Téléphone branché et déverrouillé, avec autorisation de transferts :
```powershell
npx expo prebuild --clean --platform android
npx expo run:android
```

### Au quotidien
Une fois l'app installée sur le téléphone, plus besoin de recompiler pour modifier le code :
```powershell
cd C:\fab\findabird
npx expo start --dev-client
```
*(Ajouter `--clear` pour vider le cache, ou `--tunnel` si le PC et le téléphone ne sont pas sur le même Wi-Fi.)*

> **Expo Go ne fonctionne pas** : l'IA utilise du code natif (ONNX Runtime).
> Ne relancer `npx expo run:android` que si une librairie native est ajoutée ou mise à jour.

---

Fonctionnement

- **Identifier** : photo (caméra, zoom en pinçant, ou galerie) → l'IA tourne **sur le téléphone** (ONNX, aucun serveur) → les espèces les plus probables, avec leur nom français. Au-dessus de 60 %, l'observation est enregistrée toute seule, avec sa position et sa photo. Le **mode direct** analyse en continu et ajoute l'oiseau au carnet. « Ce n'est pas la bonne espèce » permet de choisir la bonne ; la photo et le choix sont envoyés à Supabase pour réentraîner l'IA.
- **Carnet** : espèces observées (coloriées), recherche, fiche avec les photos prises.
- **Carte** : Leaflet dans une WebView (**connexion Internet nécessaire**, fond OpenStreetMap). Mes observations en repères, celles de la communauté en zones floutées (80 m ou 700 m selon le réglage).
- **Profil** et **Réglages** : statistiques, badges, défi de la semaine, partage et flou de la position, export du carnet, suppression des données. **Mon compte** sauvegarde le carnet (e-mail + mot de passe). Les données sont enregistrées sur le téléphone puis envoyées à Supabase (voir [docs/TECHNIQUE.md](docs/TECHNIQUE.md)).
- `plugins/withOnnxruntimePackage.js` enregistre le module natif ONNX à chaque `prebuild` (obligatoire).
- `patches/` contient les correctifs de `onnxruntime-react-native` (Gradle 9), appliqués par `npm install`.

---

Pour les développeurs

Le `.gitignore` doit exclure : `node_modules/`, `android/`, `ios/`, `.expo/`, `/models/`, `/noms_birdnet/`, `/assets_out/`, `/assets/bird.onnx`, `/assets/labels.json`, `/assets/model_config.json`, `.env*.local`.
Le dépôt doit contenir : `export_assets.py`, `plugins/`, `patches/`, `metro.config.js`, `app.json` (plugins `onnxruntime-react-native`, `./plugins/withOnnxruntimePackage`, `expo-camera`, `expo-location`, `expo-sqlite`, `expo-sharing`) et `package.json` avec `"postinstall": "patch-package"`.

Supabase (fichiers SQL, `.env.local`), catalogue des oiseaux, photos, corrections, éléments provisoires : voir [docs/TECHNIQUE.md](docs/TECHNIQUE.md).

Tests : `npm test` (avec couverture : `npm run test:coverage`), détail dans `TESTS.md`.

Pour un APK autonome (sans PC, avec `.env.local` présent au moment du build) : `cd android` puis `.\gradlew assembleRelease` → `android\app\build\outputs\apk\release\app-release.apk`.

> **Licences :** les poids préentraînés de Birder viennent en partie d'ImageNet (usage non commercial). OK pour un projet d'école, à vérifier avant tout usage commercial.
> Les cartes utilisent Leaflet et les données © contributeurs OpenStreetMap. Le réentraînement du modèle utilise des photos iNaturalist.
> Les noms français des oiseaux viennent des listes publiques de [BirdNET](https://github.com/birdnet-team/BirdNET-Analyzer) (Cornell Lab of Ornithology et Chemnitz University of Technology).