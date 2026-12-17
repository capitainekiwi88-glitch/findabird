from collections import Counter

from fab_ia.photos import Photo
from fab_ia.repartition import repartir, tirage_stable


def photo(numero: int, observateur: str = "obs", date: str = "2026-05-01", origine: str = "europe") -> Photo:
    return Photo(
        espece="Great tit",
        nom_scientifique="Parus major",
        observation_id=numero,
        photo_id=numero,
        url="https://exemple/photo.jpg",
        licence="cc-by",
        auteur="(c) X",
        observateur=observateur,
        date=date,
        distance_metz_km=300.0,
        origine=origine,
    )


def test_une_seance_ne_traverse_jamais_deux_lots():
    photos = [photo(n, observateur=f"obs{n % 40}", date=f"2026-05-0{n % 3 + 1}") for n in range(300)]
    repartir(photos, 0.15, 0.15, graine=1)

    lots_par_seance: dict[str, set[str]] = {}
    for p in photos:
        lots_par_seance.setdefault(p.seance, set()).add(p.ensemble)
    assert all(len(lots) == 1 for lots in lots_par_seance.values())


def test_proportions_et_lots_fixes():
    photos = [photo(n, observateur=f"obs{n}") for n in range(3000)]
    photos += [photo(10_000, origine="metz"), photo(10_001, origine="hors_catalogue")]
    repartir(photos, 0.15, 0.15, graine=1)

    compte = Counter(p.ensemble for p in photos)
    assert 0.12 < compte["validation"] / 3000 < 0.18  # tirage au hasard : proportions approchées
    assert 0.12 < compte["testing"] / 3000 < 0.18
    assert (compte["terrain"], compte["hors_catalogue"]) == (1, 1)


def test_une_photo_en_moins_ne_change_pas_les_autres():
    photos = [photo(n, observateur=f"obs{n}") for n in range(200)]
    repartir(photos, 0.15, 0.15, graine=3)
    avant = {p.photo_id: p.ensemble for p in photos}

    sans_la_premiere = [photo(n, observateur=f"obs{n}") for n in range(1, 200)]
    repartir(sans_la_premiere, 0.15, 0.15, graine=3)
    assert all(avant[p.photo_id] == p.ensemble for p in sans_la_premiere)


def test_tirage_stable():
    assert tirage_stable("2026|Great tit|obs|2026-05-01") == tirage_stable("2026|Great tit|obs|2026-05-01")
    assert 0 <= tirage_stable("n'importe quoi") < 1
