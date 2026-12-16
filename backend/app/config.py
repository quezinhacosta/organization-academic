import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB_PATH = Path("/tmp/academico.db") if os.environ.get("VERCEL") else BASE_DIR / "academico.db"
DATABASE_PATH = DEFAULT_DB_PATH
DATABASE_URL = os.environ.get("DATABASE_URL", f"sqlite:///{DATABASE_PATH}")

DEFAULT_CURSO = "Graduação"
DEFAULT_INSTITUICAO = "Instituição de Ensino"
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
