"""Fabrique le catalogue des oiseaux de l'appli : assets/data/oiseaux.json

Principe : le modèle ne connaît que des noms ANGLAIS ("Eurasian blue tit"). Pour trouver le
nom français, on passe par le nom scientifique, qui est le même dans toutes les langues :

    nom anglais du modèle  ->  nom scientifique     ->  nom français
    "Eurasian blue tit"    ->  Cyanistes caeruleus  ->  "Mésange bleue"

Les deux correspondances viennent des listes multilingues publiques de BirdNET
(une ligne = "Nom scientifique_Nom courant"). Les espèces que BirdNET nomme autrement
sont rangées à la main dans le tableau ALIAS plus bas.

Lancer depuis le dossier findabird/ (après export_assets.py, qui crée assets/labels.json) :

    py generer_oiseaux.py

Puis lancer generer_sql.py pour refaire le fichier destiné à Supabase.
"""
import json
import os
import re
import unicodedata
import urllib.request

LABELS = "assets/labels.json"      # les 707 classes du modèle, créées par export_assets.py
SORTIE = "assets/data/oiseaux.json"
CACHE = "noms_birdnet"             # dossier des listes téléchargées (à ne pas versionner)

BASE = "https://raw.githubusercontent.com/birdnet-team/BirdNET-Analyzer"
LISTE = "BirdNET_GLOBAL_6K_V2.4_Labels"
SOURCES = {
    "fr.txt": BASE + "/v2.0.0/birdnet_analyzer/labels/V2.4/" + LISTE + "_fr.txt",
    "en_uk.txt": BASE + "/v2.0.0/birdnet_analyzer/labels/V2.4/" + LISTE + "_en_uk.txt",
    "en_us.txt": BASE + "/v1.3.0/checkpoints/V2.4/" + LISTE + ".txt",
}

# Espèces introuvables automatiquement :
#     label du modèle -> (noms scientifiques possibles, nom français de secours)
# Le nom de secours ne sert que si BirdNET ne connaît aucun des noms scientifiques.
ALIAS = {
    "African desert warbler": (["Curruca deserti", "Sylvia deserti"], "Fauvette du désert"),
    "Algerian nuthatch": (["Sitta ledanti"], "Sittelle kabyle"),
    "Arabian babbler": (["Argya squamiceps", "Turdoides squamiceps"], "Cratérope écaillé"),
    "Arabian green bee-eater": (["Merops cyanophrys"], "Guêpier d'Arabie"),
    "Arabian warbler": (["Curruca leucomelaena", "Sylvia leucomelaena"], "Fauvette d'Arabie"),
    "Armenian gull": (["Larus armenicus"], "Goéland d'Arménie"),
    "Asian crimson-winged finch": (["Rhodopechys sanguineus"], "Roselin à ailes roses"),
    "Asian desert warbler": (["Curruca nana", "Sylvia nana"], "Fauvette naine"),
    "Atlas pied flycatcher": (["Ficedula speculigera"], "Gobemouche de l'Atlas"),
    "Atlas wheatear": (["Oenanthe seebohmi"], "Traquet de Seebohm"),
    "Baikal teal": (["Sibirionetta formosa", "Anas formosa"], "Sarcelle élégante"),
    "Balearic shearwater": (["Puffinus mauretanicus"], "Puffin des Baléares"),
    "Balearic warbler": (["Curruca balearica", "Sylvia balearica"], "Fauvette des Baléares"),
    "Barolo shearwater": (["Puffinus baroli"], "Puffin de Macaronésie"),
    "Bearded vulture": (["Gypaetus barbatus"], "Gypaète barbu"),
    "Bimaculated lark": (["Melanocorypha bimaculata"], "Alouette monticole"),
    "Black lark": (["Melanocorypha yeltoniensis"], "Alouette nègre"),
    "Black-throated accentor": (["Prunella atrogularis"], "Accenteur à gorge noire"),
    "Black-throated loon": (["Gavia arctica"], "Plongeon arctique"),
    "Black-winged pratincole": (["Glareola nordmanni"], "Glaréole à ailes noires"),
    "Bolles pigeon": (["Columba bollii"], "Pigeon de Bolle"),
    "Bonellis eagle": (["Aquila fasciata", "Hieraaetus fasciatus"], "Aigle de Bonelli"),
    "Brown-throated martin": (["Riparia paludicola"], "Hirondelle paludicole"),
    "Canary Islands chiffchaff": (["Phylloscopus canariensis"], "Pouillot des Canaries"),
    "Canary Islands stonechat": (["Saxicola dacotiae"], "Tarier des Canaries"),
    "Caspian plover": (["Anarhynchus asiaticus", "Charadrius asiaticus"], "Pluvier asiatique"),
    "Caspian snowcock": (["Tetraogallus caspius"], "Tétraogalle de Perse"),
    "Caucasian grouse": (["Lyrurus mlokosiewiczi", "Tetrao mlokosiewiczi"], "Tétras du Caucase"),
    "Chestnut bunting": (["Emberiza rutila"], "Bruant roux"),
    "Chukar partridge": (["Alectoris chukar"], "Perdrix choukar"),
    "Common blackbird": (["Turdus merula"], "Merle noir"),
    "Common buttonquail": (["Turnix sylvaticus"], "Turnix d'Andalousie"),
    "Cream-colored courser": (["Cursorius cursor"], "Courvite isabelle"),
    "Crowned sandgrouse": (["Pterocles coronatus"], "Ganga couronné"),
    "Cyprus warbler": (["Curruca melanothorax", "Sylvia melanothorax"], "Fauvette de Chypre"),
    "Cyprus wheatear": (["Oenanthe cypriaca"], "Traquet de Chypre"),
    "Dalmatian pelican": (["Pelecanus crispus"], "Pélican frisé"),
    "Dark chanting goshawk": (["Melierax metabates"], "Autour sombre"),
    "Dunns lark": (["Eremalauda dunni"], "Alouette de Dunn"),
    "Eastern imperial eagle": (["Aquila heliaca"], "Aigle impérial"),
    "Eastern subalpine warbler": (
        ["Curruca cantillans", "Sylvia cantillans"],
        "Fauvette des Balkans",
    ),
    "Egyptian nightjar": (["Caprimulgus aegyptius"], "Engoulevent du désert"),
    "Egyptian vulture": (["Neophron percnopterus"], "Vautour percnoptère"),
    "Eleonoras falcon": (["Falco eleonorae"], "Faucon d'Éléonore"),
    "Eurasian stone-curlew": (["Burhinus oedicnemus"], "Œdicnème criard"),
    "Eurasian teal": (["Anas crecca"], "Sarcelle d'hiver"),
    "Eurasian whimbrel": (["Numenius phaeopus"], "Courlis corlieu"),
    "European green woodpecker": (["Picus viridis"], "Pic vert"),
    "European herring gull": (["Larus argentatus"], "Goéland argenté"),
    "European nightjar": (["Caprimulgus europaeus"], "Engoulevent d'Europe"),
    "European shag": (["Gulosus aristotelis", "Phalacrocorax aristotelis"], "Cormoran huppé"),
    "Feas petrel": (["Pterodroma feae"], "Pétrel gongon"),
    # Le pigeon des villes est la forme domestique du Pigeon biset :
    # on lui donne son propre identifiant.
    "Feral pigeon": (["Columba livia domestica"], "Pigeon biset domestique"),
    "Finschs wheatear": (["Oenanthe finschii"], "Traquet de Finsch"),
    "Fulvous babbler": (["Argya fulva", "Turdoides fulva"], "Cratérope fauve"),
    "Great bustard": (["Otis tarda"], "Outarde barbue"),
    "Great shearwater": (["Ardenna gravis", "Puffinus gravis"], "Puffin majeur"),
    "Great white pelican": (["Pelecanus onocrotalus"], "Pélican blanc"),
    "Grey hypocolius": (["Hypocolius ampelinus"], "Hypocolius gris"),
    "Hooded wheatear": (["Oenanthe monacha"], "Traquet à capuchon"),
    "Houbara bustard": (["Chlamydotis undulata"], "Outarde houbara"),
    "Humes leaf warbler": (["Phylloscopus humei"], "Pouillot de Hume"),
    "Iraq babbler": (["Argya altirostris", "Turdoides altirostris"], "Cratérope d'Irak"),
    "Ivory gull": (["Pagophila eburnea"], "Mouette blanche"),
    "Kittlitzs plover": (["Anarhynchus pecuarius", "Charadrius pecuarius"], "Pluvier pâtre"),
    "Kurdish wheatear": (["Oenanthe xanthoprymna"], "Traquet kurde"),
    "Lanner falcon": (["Falco biarmicus"], "Faucon lanier"),
    "Lappet-faced vulture": (["Torgos tracheliotos"], "Vautour oricou"),
    "Laughing dove": (
        ["Spilopelia senegalensis", "Streptopelia senegalensis"],
        "Tourterelle maillée",
    ),
    "Laurel pigeon": (["Columba junoniae"], "Pigeon des lauriers"),
    "Levant sparrowhawk": (
        ["Tachyspiza brevipes", "Accipiter brevipes"],
        "Épervier à pieds courts",
    ),
    "Lichtensteins sandgrouse": (["Pterocles lichtensteinii"], "Ganga de Lichtenstein"),
    "Little auk": (["Alle alle"], "Mergule nain"),
    "Long-legged buzzard": (["Buteo rufinus"], "Buse féroce"),
    "MacQueens bustard": (["Chlamydotis macqueenii"], "Outarde de Macqueen"),
    "Marbled duck": (["Marmaronetta angustirostris"], "Marmaronette marbrée"),
    "Marmoras warbler": (["Curruca sarda", "Sylvia sarda"], "Fauvette sarde"),
    "Marsh owl": (["Asio capensis"], "Hibou du Cap"),
    "Menetriess warbler": (["Curruca mystacea", "Sylvia mystacea"], "Fauvette de Ménétries"),
    "Mongolian finch": (
        ["Bucanetes mongolicus", "Eremopsaltria mongolica"],
        "Roselin de Mongolie",
    ),
    "Mourning wheatear": (["Oenanthe lugens"], "Traquet deuil"),
    "Nubian nightjar": (["Caprimulgus nubicus"], "Engoulevent de Nubie"),
    "Pallass gull": (["Ichthyaetus ichthyaetus", "Larus ichthyaetus"], "Goéland ichthyaète"),
    "Pallid scops owl": (["Otus brucei"], "Petit-duc de Bruce"),
    "Pharaoh eagle-owl": (["Bubo ascalaphus"], "Grand-duc ascalaphe"),
    "Pygmy cormorant": (["Microcarbo pygmaeus", "Microcarbo pygmeus"], "Cormoran pygmée"),
    "Red-breasted goose": (["Branta ruficollis"], "Bernache à cou roux"),
    "Red-rumped wheatear": (["Oenanthe moesta"], "Traquet à tête grise"),
    "Red-tailed wheatear": (["Oenanthe chrysopygia"], "Traquet de Perse"),
    "Ruppells vulture": (["Gyps rueppelli", "Gyps rueppellii"], "Vautour de Rüppell"),
    "Ruppells warbler": (
        ["Curruca ruppeli", "Sylvia ruppeli", "Sylvia rueppelli"],
        "Fauvette de Rüppell",
    ),
    "Saker falcon": (["Falco cherrug"], "Faucon sacre"),
    "Sand partridge": (["Ammoperdix heyi"], "Perdrix de Hey"),
    "See-see partridge": (["Ammoperdix griseogularis"], "Perdrix si-si"),
    "Siberian sand plover": (
        ["Anarhynchus mongolus", "Charadrius mongolus"],
        "Pluvier de Mongolie",
    ),
    "Sociable lapwing": (["Vanellus gregarius"], "Vanneau sociable"),
    "Sooty falcon": (["Falco concolor"], "Faucon concolore"),
    "Sooty gull": (["Ichthyaetus hemprichii", "Larus hemprichii"], "Goéland de Hemprich"),
    "Spanish imperial eagle": (["Aquila adalberti"], "Aigle ibérique"),
    "Stellers eider": (["Polysticta stelleri"], "Eider de Steller"),
    "Streaked scrub warbler": (["Scotocerca inquieta"], "Dromoïque du désert"),
    "Syrian serin": (["Serinus syriacus"], "Serin syriaque"),
    "Tawny eagle": (["Aquila rapax"], "Aigle ravisseur"),
    "Temmincks lark": (["Eremophila bilopha"], "Alouette bilophe"),
    "Tenerife blue chaffinch": (["Fringilla teydea"], "Pinson bleu"),
    "Thick-billed lark": (["Ramphocoris clotbey"], "Alouette de Clot-Bey"),
    "Tibetan sand plover": (["Anarhynchus atrifrons", "Charadrius atrifrons"], "Pluvier du Tibet"),
    "Tristrams warbler": (["Curruca deserticola", "Sylvia deserticola"], "Fauvette de l'Atlas"),
    "Trocaz pigeon": (["Columba trocaz"], "Pigeon trocaz"),
    "Verreauxs eagle": (["Aquila verreauxii"], "Aigle de Verreaux"),
    "Western jackdaw": (["Coloeus monedula", "Corvus monedula"], "Choucas des tours"),
    "White-eyed gull": (
        ["Ichthyaetus leucophthalmus", "Larus leucophthalmus"],
        "Goéland à iris blanc",
    ),
    "White-faced storm petrel": (["Pelagodroma marina"], "Océanite frégate"),
    "White-headed duck": (["Oxyura leucocephala"], "Érismature à tête blanche"),
    "White-winged lark": (
        ["Alauda leucoptera", "Melanocorypha leucoptera"],
        "Alouette leucoptère",
    ),
    "White-winged redstart": (["Phoenicurus erythrogastrus"], "Rougequeue de Güldenstädt"),
    "White-winged scoter": (["Melanitta deglandi"], "Macreuse à ailes blanches"),
    "Wilsons storm petrel": (["Oceanites oceanicus"], "Océanite de Wilson"),
    "Yelkouan shearwater": (["Puffinus yelkouan"], "Puffin yelkouan"),
}

IGNORES = {"Unknown"}   # classe « autre chose qu'un oiseau connu » : ce n'est pas une espèce


def simplifier(nom):
    """Met un nom anglais sous une forme comparable :
    minuscules, sans accents, sans apostrophes, sans ponctuation."""
    nom = unicodedata.normalize("NFKD", nom).encode("ascii", "ignore").decode()
    nom = nom.lower().replace("'", "")
    nom = re.sub(r"[^a-z0-9]+", " ", nom).strip()
    return nom.replace("gray", "grey").replace("colored", "coloured")


def charger(fichier):
    """Lit une liste BirdNET et renvoie un dictionnaire {nom scientifique: nom courant}."""
    chemin = os.path.join(CACHE, fichier)
    if not os.path.exists(chemin):
        os.makedirs(CACHE, exist_ok=True)
        print("Téléchargement de", fichier)
        urllib.request.urlretrieve(SOURCES[fichier], chemin)
    noms = {}
    with open(chemin, encoding="utf-8") as f:
        for ligne in f:
            if "_" in ligne:
                scientifique, courant = ligne.rstrip("\n").split("_", 1)
                noms[scientifique] = courant
    return noms


def majuscule(nom):
    return nom[0].upper() + nom[1:]


francais = charger("fr.txt")
anglais = {}                                 # nom anglais simplifié -> nom scientifique
noms_anglais = {}                            # nom scientifique -> ses noms anglais
# La liste britannique passe en dernier : en cas de désaccord, elle a le dernier mot.
for fichier in ("en_us.txt", "en_uk.txt"):
    for scientifique, courant in charger(fichier).items():
        anglais[simplifier(courant)] = scientifique
        noms_anglais.setdefault(scientifique, set()).add(courant)


def nom_francais(scientifique):
    """Nom français de BirdNET, ou None s'il manque ou s'il est resté en anglais."""
    nom = francais.get(scientifique)
    if nom is None or nom in noms_anglais.get(scientifique, ()):
        return None
    return nom


with open(LABELS, encoding="utf-8") as f:
    labels = json.load(f)

# On garde les couleurs déjà saisies à la main dans l'ancien fichier, s'il existe.
couleurs = {}
if os.path.exists(SORTIE):
    with open(SORTIE, encoding="utf-8") as f:
        for oiseau in json.load(f):
            couleurs[oiseau["id_oiseau"]] = oiseau.get("couleurs_oiseau")

oiseaux, a_verifier, introuvables = [], [], []
for label in labels:
    if label in IGNORES:
        continue
    if label in ALIAS:
        candidats, secours = ALIAS[label]
        connus = [s for s in candidats if nom_francais(s)]
        scientifique = connus[0] if connus else candidats[0]
        nom = nom_francais(scientifique)
        if nom is None:
            nom = secours
            a_verifier.append((label, scientifique, nom))
    else:
        scientifique = anglais.get(simplifier(label))
        nom = nom_francais(scientifique)
        if nom is None:
            introuvables.append(label)
            continue
    oiseaux.append({
        "id_oiseau": scientifique,
        "label_oiseau": label,
        "nom_oiseau": majuscule(nom),
        "couleurs_oiseau": couleurs.get(scientifique),
    })

# Deux contrôles simples : pas deux fois le même identifiant, ni le même nom français.
for champ in ("id_oiseau", "nom_oiseau"):
    vus = {}
    for oiseau in oiseaux:
        vus.setdefault(oiseau[champ], []).append(oiseau["label_oiseau"])
    for valeur, quels in vus.items():
        if len(quels) > 1:
            print("ATTENTION, doublon de", champ, ":", valeur, "<-", quels)

os.makedirs(os.path.dirname(SORTIE), exist_ok=True)
with open(SORTIE, "w", encoding="utf-8") as f:
    lignes = [json.dumps(o, ensure_ascii=False) for o in oiseaux]
    f.write("[\n" + ",\n".join(lignes) + "\n]\n")

print(len(oiseaux), "espèces écrites dans", SORTIE)
print(len(a_verifier), "noms de secours (BirdNET ne connaît pas l'espèce), à relire :")
for label, scientifique, nom in a_verifier:
    print("   ", label, "|", scientifique, "|", nom)
if introuvables:
    print(len(introuvables), "labels introuvables, à ajouter dans ALIAS :", introuvables)
