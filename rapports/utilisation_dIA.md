Tableau d'utilisation de l'IA pour chaque fonctionnalité, dans l'ordre chronologique d'utilisation

| Fonctionnalités et étapes | Pourcentage d'utilisation IA | Détail |
| --- | --- | --- |
| Style des pages <br> (Fatih & Mathieu) | 60% | Depuis la maquette, nous avons utilisé l'IA afin d'avoir un style le plus proche de notre maquette, mais avec beaucoup de correction et d'ajustement apporté à la main (IA générative, au fur et à mesure). |
| Code de l'interface <br> (Fatih & Simon) | 20% | Expo (React Native) permettant de coder une page très simplement, nous avons pu coder aisément, mais nous avons tout de même dû avoir recours parfois pour des bugs incompris ou des éléments un peu plus complexes, qui nécessiteraient de l'entraînement ou de la précision pour mieux coller à notre maquette. |
| Intégration de l'IA de reconnaissance dans l'app <br> (Simon et Fatih) | 80% | Comme détaillé dans les prompts en dessous, l'intégration de l'IA avec ONNX était une tâche assez complexe lorsque l'on ne dispose pas d'expérience suffisante ; nous avons donc utilisé l'IA pour nous informer et pouvoir adopter des pratiques facilitant notre travail (`export_assets.py`, documentation sur le fonctionnement, ...). |
| Entraînement de l'IA <br> (Fatih & Simon)| 20% | L'entraînement du modèle, détaillé dans les rapports. |
| Base de données <br> (Fatih, Simon & Alice) | 10% partie application<br>80% partie "oiseaux" | **Partie application :** l'utilisation principale de la BDD a été réalisée à la main, à l'exception des règles RLS de Supabase, nécessitant une maîtrise approfondie. Nous avons donc eu recours à l'IA pour instaurer ces règles de sécurité d'accès.<br>**Partie "oiseaux" :** les parties de la base de données nécessitant de la traduction en grande quantité ont été réalisées avec l'assistance de l'IA et auraient nécessité une durée beaucoup trop longue à la main, notamment au niveau du formatage (passage de texte au SQL ou JSON). |
| Autres fonctions courtes <br> (Fatih & Simon)| 10% d'IA - voir plus | Pour les fonctions de reconnaissance, d'affichage, d'intégration des "cards" dans les pages, l'affichage des listes, nous avons procédé de deux manières : la rédaction simple avec une assistance IA face à des bugs et la réutilisation/inspiration d'anciennes applications, d'où l'incertitude sur le pourcentage, car il y a un risque que de l'IA ait été utilisée dans les anciennes apps, même si ça reste très faible. Ex. : page de login, capture des images en direct, enregistrement des données en local, export JSON/CSV, utilisation de la fonction de reconnaissance fournie par l'API Birder, ... |
| Documentation et rapports <br> (Fatih & Simon) | 0% - 10% | Toutes les rédactions ont été faites à la main, à l'exception du `README.md` qui a nécessité l'intervention de l'IA pour la correction de certains bugs et l'application de certains patchs. |
|Adaptation des photos <br> (Fatih)|40%| Tout comme certaines fonctions précédemment décrites, les photos enregistrées sont formatées (réduction de la taille) et le code provient d'une autre application utilisant la même mécanique et qui avait impliquée une assistance d'IA, mais elle a été adaptée à la main pour notre application
|Tests unitaires (Fatih et Simon) | 60% | Afin d'obtenir un data coverage convenable, d'assurer le bon fonctionnement de nos fonctions après les modifications, nous avons fait usage de l'IA pour optimiser nos tests (pour la partie application mais également pour la partie entraînement IA). Nous avons tout de même vérifier que ces tests étaient cohérents avec l'application et qu'il couvrait assez de situation critique
| Architecture de l'application | 10% | Nous avons essayé un maximum de respecter les principes SOLID et notamment le Single Responsability Principle. Après avoir procédé manuellement, nous avons effectué une relecture assisté par IA afin d'avoir un résultat encore plus satisfaisant même si le résultat que nous avions été suffisant pour avoir un code lisible en diagonale.


Résumé des prompts d'utilisation de l'IA (parmis les plus importants)

// Utilisé par TOPAL Fatih, le 15/10/2026
- prompt donné à Claude (Navigateur) - Modèle Sonnet 5.5 Medium : 
" Je dispose d'un API fonctionnelle sur Render (configuré à l'avance), 
voici les fichiers qui y sont déjà présents (fichier en pièces jointes), 
je voudrais savoir comment procéder pour que l'API Birder (description courte pour 
préciser de quel API il s'agit), fonctionne dessus,
comme si il était sur mon pc"

- réponse (résumé) :

"Birder télécharge lui même le modèle depuis Hugging Face au premier chargement, 
avec le nom 'mvit_v2_t_il-all'. D'après sa fiche, ce modèle a été entraîné sur un dataset
non adapté pour les oiseaux européen.
Résumé du fichier requirements.txt => ignoré
Résumé du fichier main.py => lu et recopié (Code sur le git capitainekiwi88-glitch/birder-api)"
Il faut donc simplement définir le modèle souhaitait et l'adapté dans le code de main.py, 
puis enfin recompiler l'API"


// Utilisé par TOPAL Fatih, le 02/11/2026, voir rapport_6_06/11/2026.pdf
- prompt donné à Claude (Navigateur) - Modèle Sonnet 5.5 Medium :
"Je souhaite que l'IA Birder (explication retiré) soit présent sur l'application,
avec le framework Expo. Peut-tu me résumé les actions nécessaires et les documentations
qui pourront m'être utile ?"

- réponse (résumé) :
(liens vers documentation multiples)
"Plusieurs étapes sont nécessaires, tout d'abord, il faut vérifier que l'API Birder est
compatible avec onnx et qu'il dispose déjà d'outil pour convertir en onnx. 
(plusieurs étapes techniques, sans code, uniquement des commandes, les commandes
importantes sont présentes dans le Readme pour toute reproduction)
(Deux fichiers de code donnés : fichier export_assets.py qui permets d'avoir les assets nécessaires
au bon fonctionnement de l'IA et fichier plugins/withOnnxruntimePackage qui permets de fixe 
le problème de non-présence de l'onnx runtime natif dans android)"

// Utilisé par TOPAL Fatih, le 22/11/2026
- prompt donné à Claude (Navigateur) - Modèle Sonnet 5.5 Medium :
"J'ai une quantitée beaucoup trop importante a gérer, et je souhaite absolument que 
chacun ait une identité visuelle, mais je ne saurais le gérer avec uniquement des 
fichiers images. Saurait-tu me donner une solution afin de : 
- avoir un corps d'oiseau unique (un seul pour le moment) en svg avec la possiblité 
de colorié chaque partie du corps"
- pouvoir colorié les oiseaux (données en JSON) depuis un petit outil (page html) 
juste pour voir le rendu en direct des données sur le SVG.

Je veux un code simple et cohérent avec le reste de mon application, 
sans de dépendances à ajouter a mon application en plus?

- réponse (résumé) :
"Je génère l'oiseau SVG ...
Le fichier ici présent (projet/atelier-couleurs.html) est un outil que 
tu pourras utiliser pour colorier les oiseaux et récupérer le code 
qui y correspond et le placer dans un fichier assets pour les configurer individuellement.
"

// Utilisé par TOPAL Fatih, le 10/12/2026
- prompt donné à Claude (Navigateur) - Modèle Sonnet 5.5 Medium :

"J'ai un problème à resoudre : 
L'API génère les noms d'oiseaux reconnus en anglais,
(explication du fonctionnement actuelle et description
du modèle)
propose moi une solution solide et durable.

- réponse (résumé) :

(proposition de plusieurs solutions non intéressante)
Les correspondances viennent des listes publiques de BirdNET (Cornell et Chemnitz), qui donnent les noms de plus de 6 000 espèces dans plusieurs langues, au format Cyanistes caeruleus_Mésange bleue.


Le script generer_oiseaux.py télécharge les listes BirdNET et fait le rapprochement. C'est « deux dictionnaires et une boucle ». Il normalise les noms (minuscules, sans accents ni ponctuation) pour que « Audouin's Gull » et « Audouins gull » soient reconnus comme identiques. Il vérifie aussi qu'il n'y a pas de doublons.
Le catalogue oiseaux.json contient 706 espèces avec quatre champs :
id_oiseau : le nom scientifique, stable dans toutes les langues ;
label_oiseau : le nom anglais renvoyé par le modèle ;
nom_oiseau : le nom français ;
couleurs_oiseau : les couleurs pour l'oiseau à colorier.

L'affichage : findBirdByLabel() retrouve la fiche à partir du nom anglais du modèle. Dans identifier.tsx, on affiche nom_oiseau et, s'il n'y a pas de fiche, on retombe sur le nom anglais.