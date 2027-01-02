"""Outils de l'entraînement du modèle Find AI Bird.

Un module = une responsabilité :
    especes         lire la liste des espèces (config/*.csv)
    photos          décrire une photo et lire/écrire le manifeste
    http            accès réseau (JSON et fichiers)
    inaturalist     chercher des photos sur iNaturalist
    telechargement  télécharger les photos
    repartition     répartir les photos en lots (apprentissage, validation, test...)
    jeu_birder      ranger les photos dans les dossiers lus par Birder
    commandes       construire et lancer les commandes Birder
    evaluation      calculer les scores à partir des résultats Birder
    rapport         mettre les scores en forme dans resultats/evaluation.md
    export_app      écrire labels.json et model_config.json pour l'appli
    modele_app      prédire comme l'appli (bird.onnx + même prétraitement)
"""
