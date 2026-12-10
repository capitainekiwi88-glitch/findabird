"""Fabrique supabase/catalogue.sql à partir des trois fichiers de assets/data/.

Les fichiers JSON sont la référence : on les modifie, on relance ce script, puis on colle
le fichier obtenu dans Supabase (SQL Editor > Run). Chaque ligne est ajoutée, ou mise à
jour si elle existe déjà : on peut donc relancer le fichier autant de fois qu'on veut.

Lancer depuis le dossier findabird/ :

    py generer_sql.py
"""
import json
import os

SORTIE = "supabase/catalogue.sql"

# table de la base, fichier JSON, colonne qui sert d'identifiant
TABLES = [
    ("oiseau", "assets/data/oiseaux.json", "id_oiseau"),
    ("badge", "assets/data/badges.json", "id_badge"),
    ("defi", "assets/data/defis.json", "id_defi"),
]


def sql(valeur):
    """Écrit une valeur Python sous sa forme SQL."""
    if valeur is None:
        return "null"
    if isinstance(valeur, (int, float)):
        return str(valeur)
    if isinstance(valeur, dict):                      # objet JSON (les couleurs d'un oiseau)
        return sql(json.dumps(valeur, ensure_ascii=False)) + "::jsonb"
    return "'" + valeur.replace("'", "''") + "'"      # texte : les apostrophes sont doublées


morceaux = ["-- Fichier fabriqué par generer_sql.py : ne pas le modifier à la main.\n"]
for table, fichier, identifiant in TABLES:
    with open(fichier, encoding="utf-8") as f:
        lignes = json.load(f)
    colonnes = list(lignes[0].keys())
    valeurs = ["  (" + ", ".join(sql(ligne[c]) for c in colonnes) + ")" for ligne in lignes]
    autres = [c for c in colonnes if c != identifiant]
    morceaux.append(
        "insert into public." + table + " (" + ", ".join(colonnes) + ") values\n"
        + ",\n".join(valeurs) + "\n"
        + "on conflict (" + identifiant + ") do update set\n"
        + ",\n".join("  " + c + " = excluded." + c for c in autres) + ";\n"
    )
    print("Table", table, ":", len(lignes), "ligne(s)")

os.makedirs(os.path.dirname(SORTIE), exist_ok=True)
with open(SORTIE, "w", encoding="utf-8") as f:
    f.write("\n".join(morceaux))
print("Fichier écrit :", SORTIE)
