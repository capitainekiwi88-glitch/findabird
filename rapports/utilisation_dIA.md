Résumé des prompts d'utilisation de l'IA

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

Je veut un code simple et cohérent avec le reste de mon application, 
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