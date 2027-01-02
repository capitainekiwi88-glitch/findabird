"""Les étapes 1 et 2 testées sans Internet, avec de fausses versions de leurs dépendances."""

from PIL import Image

import etape1_collecter
from fab_ia.especes import Espece
from fab_ia.inaturalist import Zone
from fab_ia.photos import Photo
from fab_ia.telechargement import telecharger_photos


def photo(numero: int, espece: str = "Great tit", origine: str = "europe") -> Photo:
    return Photo(espece, "x", numero, numero, f"https://exemple/{numero}.jpg", "cc-by", "(c) X", "obs", "2026-05-01",
                 300.0, origine)  # fmt: skip


class FausseSource:
    """Une autre source de photos : elle respecte SourcePhotos, l'étape 1 l'utilise sans le savoir."""

    def __init__(self) -> None:
        self.numero = 0

    def chercher(self, espece: Espece, zone: Zone, nombre: int, origine: str) -> list[Photo]:
        self.numero += 1
        return [photo(self.numero, espece.label_modele, origine)]


def test_etape1_avec_une_autre_source():
    photos = etape1_collecter.collecter(FausseSource())
    origines = [p.origine for p in photos]
    # 20 espèces de Metz cherchées en Europe et à Metz, les 686 autres oiseaux en révision, et « Unknown »
    assert (origines.count("europe"), origines.count("metz")) == (20, 20)
    assert (origines.count("revision"), origines.count("sans_oiseau")) == (686, 1)
    assert len({p.espece for p in photos}) == 707  # toutes les classes du modèle européen


def test_etape2_garde_les_images_lisibles(tmp_path):
    def faux_telechargement(url: str, destination) -> None:
        if url.endswith("/2.jpg"):
            destination.write_bytes(b"pas une image")  # fichier abîmé : doit être écarté et supprimé
        else:
            Image.new("RGB", (8, 8)).save(destination, "JPEG")

    disponibles = telecharger_photos([photo(1), photo(2)], tmp_path, 0, telecharger=faux_telechargement)
    assert [p.photo_id for p in disponibles] == [1]
    assert not (tmp_path / "2.jpg").exists()


def test_etape2_ecarte_les_images_animees(tmp_path):
    def faux_telechargement(url: str, destination) -> None:
        trames = [Image.new("RGB", (8, 8), couleur) for couleur in ("red", "blue")]
        trames[0].save(destination, "GIF", save_all=True, append_images=trames[1:])

    assert telecharger_photos([photo(1)], tmp_path, 0, telecharger=faux_telechargement) == []
    assert not (tmp_path / "1.jpg").exists()
