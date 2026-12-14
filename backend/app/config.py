from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DATABASE_PATH = BASE_DIR / "academico.db"
DATABASE_URL = f"sqlite:///{DATABASE_PATH}"

DEFAULT_CURSO = "Ciência da Computação"
DEFAULT_INSTITUICAO = "UNICAP — Universidade Católica de Pernambuco"
DEFAULT_CARGA_HORARIA_TOTAL = 3200
DEFAULT_CREDITOS_TOTAL = 160
DEFAULT_PERIODOS_TOTAIS = 8

MEDIA_APROVACAO_DIRETA = 7.0
MEDIA_MINIMA_FINAL = 5.0
PESO_1GQ = 2
PESO_2GQ = 3
PESO_TOTAL = PESO_1GQ + PESO_2GQ
NOTA_MAXIMA = 10.0
NOTA_MINIMA = 0.0

ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]
