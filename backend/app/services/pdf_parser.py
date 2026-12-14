import re
from dataclasses import dataclass

from app.config import (
    DEFAULT_CARGA_HORARIA_TOTAL,
    DEFAULT_CREDITOS_TOTAL,
    DEFAULT_CURSO,
    DEFAULT_INSTITUICAO,
)
from app.enums import SituacaoDisciplina
from app.schemas.disciplina import DisciplinaCreate

_NOME_RE = re.compile(r"(?:Aluno|Estudante|Nome)\s*:\s*([^\n]+)", re.IGNORECASE)
_MATRICULA_RE = re.compile(r"(?:Matr[ií]cula|RA)\s*:\s*([0-9A-Za-z.\-/]+)", re.IGNORECASE)
_CURSO_RE = re.compile(r"Curso\s*:\s*([^\n]+)", re.IGNORECASE)
_INGRESSO_RE = re.compile(r"(?:Ingresso|Per[ií]odo de Ingresso)\s*:\s*(\d{4}\.[12])", re.IGNORECASE)
_PERIODO_HEADER_RE = re.compile(r"\b(\d{4}\.[12])\b")

# Linha tipica: CODIGO NOME CH CRED MEDIA FREQ SITUACAO
_DISCIPLINA_LINHA_RE = re.compile(
    r"^(?P<codigo>[A-Z]{2,6}\s?-?\d{3,4}[A-Z]?)\s+"
    r"(?P<nome>[A-Za-zÀ-ÿ0-9\-\(\)\s/]+?)\s+"
    r"(?P<ch>\d{2,3})\s*(?:h|hs)?\s+"
    r"(?P<creditos>\d{1,2})\s+"
    r"(?P<media>\d{1,2}[.,]\d{1,2}|--|-)\s+"
    r"(?P<freq>\d{1,3}(?:[.,]\d{1,2})?%?|--|-)\s+"
    r"(?P<situacao>APROVADO|REPROVADO|MATRICULADO|DISPENSADO|CURSANDO)\b",
    re.IGNORECASE,
)


@dataclass
class HistoricoExtraido:
    nome: str
    matricula: str
    curso: str
    instituicao: str
    semestre_ingresso: str
    carga_horaria_total: int
    creditos_total: int
    disciplinas: list[DisciplinaCreate]


def _normalizar_float(valor: str | None) -> float | None:
    if not valor:
        return None
    limpo = valor.strip().replace("%", "").replace(",", ".")
    if limpo in ("-", "--", ""):
        return None
    try:
        return round(float(limpo), 2)
    except ValueError:
        return None


def _normalizar_situacao(texto: str) -> SituacaoDisciplina:
    chave = texto.strip().upper()
    if chave == "CURSANDO":
        return SituacaoDisciplina.MATRICULADO
    return SituacaoDisciplina(chave)


def extrair_metadados_texto(texto: str) -> dict[str, str]:
    nome_match = _NOME_RE.search(texto)
    mat_match = _MATRICULA_RE.search(texto)
    curso_match = _CURSO_RE.search(texto)
    ing_match = _INGRESSO_RE.search(texto)

    return {
        "nome": nome_match.group(1).strip() if nome_match else "Estudante UNICAP",
        "matricula": mat_match.group(1).strip() if mat_match else "IMPORTADO-PDF",
        "curso": curso_match.group(1).strip() if curso_match else DEFAULT_CURSO,
        "semestre_ingresso": ing_match.group(1).strip() if ing_match else "2023.2",
    }
