"""Pacote para uso offline. Rode após montar.py e montar-subterraneo.py."""
import argparse
import hashlib
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parent
NAME = "Estudio-de-Movimento-1.7"
FILES = [
    "COMECE-AQUI.html",
    "Estudio-Direcao-IA-v1.7.html",
    "Reflexo-Entre-Paginas-v1.7.html",
    "A-Unica-Tocha.html",
    "docs/telas/look-antes-depois.png",
    "docs/telas/look-rosto-metro.png",
    "docs/telas/look-masmorra.png",
    "docs/telas/look-retrato.png",
    "exemplos/viajante-17.glb",
    "exemplos/viajante-17.movimento.json",
    "exemplos/espirito.glb",
    "exemplos/espirito.movimento.json",
]


def make(output: Path):
    if output.suffix.lower() != ".zip":
        raise ValueError("Escolha um arquivo com extensão .zip")
    data = {f: (ROOT / f).read_bytes() for f in FILES}
    sums = [f"{hashlib.sha256(buf).hexdigest()}  {path}" for path, buf in data.items()]
    data["SHA256.txt"] = ("\n".join(sums) + "\n").encode("utf8")
    with ZipFile(output, "x", ZIP_DEFLATED, compresslevel=8) as target:
        for path, buf in data.items():
            target.writestr(f"{NAME}/{path}", buf)
    with ZipFile(output) as package:
        assert package.testzip() is None
        for name, original in data.items():
            assert package.read(f"{NAME}/{name}") == original
    print(f"{output.name}: {len(data)} arquivos; extração e integridade conferidas.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("saida", type=Path, help="Arquivo ZIP novo. Não substitui pacotes existentes.")
    make(parser.parse_args().saida)
