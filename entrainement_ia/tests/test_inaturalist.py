from fab_ia.especes import Espece
from fab_ia.inaturalist import API_TAXA, INaturalist, Zone, distance_km

METZ = (49.1193, 6.1757)
MESANGE = Espece("Great tit", "Parus major", "Mésange charbonnière")
PIGEON = Espece("Rock pigeon", "Columba livia", "Pigeon biset")
# Réponse de la recherche d'espèces : des noms proches, un seul exact
TAXA = [{"id": 1, "name": "Parus minor"}, {"id": 13094, "name": "Parus major"}, {"id": 3017, "name": "Columba livia"}]


def observation(
    numero: int,
    login: str = "obs",
    lieu: str = "48.8566,2.3522",
    licence: str | None = "cc-by",
    taxon: str = "Parus major",
) -> dict:
    """Une observation telle que la renvoie l'API iNaturalist (seulement les champs utilisés)."""
    url = f"https://inaturalist-open-data.s3.amazonaws.com/photos/{10 * numero}/square.jpg"
    return {
        "id": numero,
        "taxon": {"name": taxon},
        "location": lieu,
        "observed_on": "2026-05-01",
        "user": {"login": login},
        "photos": [{"id": 10 * numero, "url": url, "license_code": licence, "attribution": "(c) X (CC BY)"}],
    }


def fausse_source(pages: list[list[dict]]) -> tuple[INaturalist, list[dict]]:
    """INaturalist branché sur une fausse API qui renvoie les pages données (aucun accès réseau)."""
    appels: list[dict] = []

    def lire_json(url: str, parametres: dict) -> dict:
        if url == API_TAXA:
            return {"results": TAXA}
        appels.append(parametres)
        return {"results": pages.pop(0) if pages else []}

    source = INaturalist(METZ, 25, ("cc0", "cc-by", "cc-by-nc"), "medium", 2, pause_s=0, lire_json=lire_json)
    return source, appels


def test_convertir_une_observation():
    source, _ = fausse_source([])
    photo = source.convertir(observation(1), MESANGE, "europe")
    assert photo.url.endswith("/10/medium.jpg")
    assert (photo.espece, photo.licence, photo.observateur) == ("Great tit", "cc-by", "obs")
    assert 275 < photo.distance_metz_km < 285  # Paris - Metz


def test_photo_sans_licence_acceptee_ignoree():
    source, _ = fausse_source([])
    assert source.convertir(observation(1, licence=None), MESANGE, "europe") is None


def test_observation_d_une_autre_espece_ignoree():
    source, _ = fausse_source([])
    assert source.convertir(observation(1, taxon="Sitta europaea"), MESANGE, "europe") is None
    assert source.convertir(observation(2, taxon="Parus majorus"), MESANGE, "europe") is None
    # une sous-espèce ou une forme de l'espèce reste acceptée
    assert source.convertir(observation(3, taxon="Columba livia domestica"), PIGEON, "europe") is not None


def test_recherche_par_identifiant_exact():
    source, appels = fausse_source([[observation(1)]])
    source.chercher(MESANGE, Zone({"place_id": 97391}), 1, "europe")
    assert appels[0]["taxon_id"] == 13094  # « Parus major » exact, pas « Parus minor »
    assert "taxon_name" not in appels[0]


def test_espece_introuvable():
    source, appels = fausse_source([[observation(1)]])
    assert source.taxon("Avis inexistens") is None
    assert source.chercher(Espece("X", "Avis inexistens", "X"), Zone({}), 10, "revision") == []
    assert appels == []  # aucune recherche d'observations pour une espèce introuvable


def test_ancien_nom_scientifique():
    # « Sylvia nana » est un ancien nom : iNaturalist renvoie l'espèce sous son nom actuel
    def lire_json(url: str, parametres: dict) -> dict:
        if url == API_TAXA:
            return {"results": [{"id": 7, "name": "Curruca nana", "matched_term": "Sylvia nana"}]}
        return {"results": [observation(1, taxon="Curruca nana")]}

    source = INaturalist(METZ, 25, ("cc-by",), "medium", 3, pause_s=0, lire_json=lire_json)
    fauvette = Espece("Asian desert warbler", "Sylvia nana", "Fauvette naine")
    photos = source.chercher(fauvette, Zone({}), 5, "revision")
    assert [p.espece for p in photos] == ["Asian desert warbler"]


def test_classe_sans_oiseau():
    # « Unknown » n'a pas de nom scientifique : on cherche d'autres êtres vivants, jamais un oiseau
    papillon = observation(1, taxon="Vanessa atalanta")
    papillon["taxon"]["iconic_taxon_name"] = "Insecta"
    pie = observation(2, taxon="Pica pica")
    pie["taxon"]["iconic_taxon_name"] = "Aves"
    source, appels = fausse_source([[papillon, pie]])
    photos = source.chercher(Espece("Unknown", "", "Pas d'oiseau"), Zone({}), 10, "sans_oiseau")
    assert [p.observation_id for p in photos] == [1]
    assert "Aves" not in appels[0]["iconic_taxa"] and "taxon_id" not in appels[0]


def test_exclusion_de_metz_et_plafond_par_observateur():
    page = [
        observation(1, login="a"),
        observation(2, login="a"),
        observation(3, login="a"),  # 3e photo du même observateur : refusée (plafond de 2)
        observation(4, login="b", lieu="49.12,6.18"),  # prise à Metz : refusée pour l'Europe
    ]
    source, appels = fausse_source([page])
    photos = source.chercher(MESANGE, Zone({"place_id": 97391}, exclure_metz=True), 10, "europe")
    assert [p.observation_id for p in photos] == [1, 2]
    assert appels[0]["place_id"] == 97391


def test_repartition_sur_les_douze_mois():
    source, appels = fausse_source([[observation(n, login=f"o{n}")] for n in range(12)])
    photos = source.chercher(MESANGE, Zone({}, par_mois=True), 12, "europe")
    assert len(photos) == 12
    assert [appel["month"] for appel in appels] == list(range(1, 13))


def test_quota_equitable_entre_les_mois():
    pages = [[observation(100 * mois + n, login=f"o{mois}-{n}") for n in range(20)] for mois in range(12)]
    source, _ = fausse_source(pages)
    photos = source.chercher(MESANGE, Zone({}, par_mois=True), 150, "europe")
    par_mois = [sum(1 for p in photos if p.observation_id // 100 == mois) for mois in range(12)]
    assert par_mois == [13] * 6 + [12] * 6  # 150 photos, décembre compris


def test_distance_km():
    assert distance_km(METZ, METZ) == 0
    assert 275 < distance_km(METZ, (48.8566, 2.3522)) < 285
