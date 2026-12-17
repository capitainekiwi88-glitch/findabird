from fab_ia.photos import Photo, ecrire_manifeste, lire_manifeste, retirer_doublons


def photo(photo_id: int, espece: str = "Great tit", observation_id: int | None = None) -> Photo:
    return Photo(
        espece=espece,
        nom_scientifique="x",
        observation_id=observation_id or photo_id,
        photo_id=photo_id,
        url="https://exemple/photo.jpg",
        licence="cc-by",
        auteur="(c) X",
        observateur="obs",
        date="2026-05-01",
        distance_metz_km=300.0,
        origine="europe",
    )


def test_photo_partagee_entre_deux_especes_retiree():
    photos = [photo(1, "Eurasian magpie"), photo(1, "Great spotted woodpecker"), photo(2, "Eurasian magpie")]
    assert [(p.photo_id, p.espece) for p in retirer_doublons(photos)] == [(2, "Eurasian magpie")]


def test_photo_en_double_gardee_une_fois():
    photos = [photo(1, observation_id=10), photo(1, observation_id=11), photo(2)]
    assert [p.photo_id for p in retirer_doublons(photos)] == [1, 2]


def test_manifeste_aller_retour(tmp_path):
    fichier = tmp_path / "manifeste.csv"
    photos = [photo(1), photo(2, "Eurasian magpie")]
    ecrire_manifeste(photos, fichier)
    assert lire_manifeste(fichier) == photos
