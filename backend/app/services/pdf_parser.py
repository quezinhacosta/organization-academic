import re
from dataclasses import dataclass, field

from pydantic import ValidationError

from app.config import (
    DEFAULT_CARGA_HORARIA_TOTAL,
    DEFAULT_CREDITOS_TOTAL,
    DEFAULT_CURSO,
    DEFAULT_INSTITUICAO,
)
from app.enums import SituacaoDisciplina
from app.schemas.disciplina import DisciplinaCreate
from app.services.pdf_extractor import extrair_texto_pdf
from app.services.temporal import determinar_semestre_atual

_NOME_RE = re.compile(r"(?:Aluno|Estudante|Nome)\s*:\s*([^\n]+)", re.IGNORECASE)
_MATRICULA_RE = re.compile(r"(?:Matr[ií]cula|RA)\s*:\s*([0-9A-Za-z.\-/]+)", re.IGNORECASE)
_CURSO_RE = re.compile(r"Curso\s*:\s*([^\n]+)", re.IGNORECASE)
_INGRESSO_RE = re.compile(r"(?:Ingresso|Per[ií]odo de Ingresso)\s*:\s*(\d{4}\.[12])", re.IGNORECASE)
_PERIODO_HEADER_RE = re.compile(r"\b(\d{4}\.[12])\b")

# Linha tipica: CODIGO NOME CH CRED MEDIA FREQ SITUACAO
_DISCIPLINA_LINHA_RE = re.compile(
    r"^(?P<codigo>[A-Z]{2,6}\s?-?\d{3,4}[A-Z]?)\s+"
    r"(?P<nome>[A-Za-zÀ-ÿ0-9\-\(\)\s/:,&\.]+?)\s+"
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
    campos_faltantes: list[str] = field(default_factory=list)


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


def extrair_metadados_texto(texto: str) -> tuple[dict[str, str], list[str]]:
    faltantes: list[str] = []
    nome_match = _NOME_RE.search(texto)
    mat_match = _MATRICULA_RE.search(texto)
    curso_match = _CURSO_RE.search(texto)
    ing_match = _INGRESSO_RE.search(texto)

    if not nome_match:
        faltantes.append("nome")
    if not mat_match:
        faltantes.append("matricula")
    if not curso_match:
        faltantes.append("curso")
    if not ing_match:
        faltantes.append("semestre_ingresso")

    ano, sem = determinar_semestre_atual()
    meta = {
        "nome": nome_match.group(1).strip() if nome_match else "",
        "matricula": mat_match.group(1).strip() if mat_match else "",
        "curso": curso_match.group(1).strip() if curso_match else DEFAULT_CURSO,
        "semestre_ingresso": ing_match.group(1).strip() if ing_match else f"{ano}.{sem}",
    }
    return meta, faltantes


def parsear_texto_historico(texto: str) -> HistoricoExtraido:
    meta, faltantes = extrair_metadados_texto(texto)
    periodo_corrente = meta["semestre_ingresso"]
    disciplinas: list[DisciplinaCreate] = []
    vistas: set[tuple[str, str]] = set()

    for linha_bruta in texto.splitlines():
        linha = re.sub(r"\s+", " ", linha_bruta).strip()
        if not linha:
            continue

        match_disc = _DISCIPLINA_LINHA_RE.match(linha)
        if not match_disc:
            header_match = _PERIODO_HEADER_RE.search(linha)
            if header_match and len(linha) <= 45:
                periodo_corrente = header_match.group(1)
            continue

        codigo = match_disc.group("codigo").replace(" ", "").upper()
        chave = (codigo, periodo_corrente)
        if chave in vistas:
            continue

        try:
            disciplina = DisciplinaCreate(
                codigo=codigo,
                nome=match_disc.group("nome").strip(),
                periodo=periodo_corrente,
                carga_horaria=int(match_disc.group("ch")),
                creditos=int(match_disc.group("creditos")),
                media_final=_normalizar_float(match_disc.group("media")),
                frequencia=_normalizar_float(match_disc.group("freq")),
                situacao=_normalizar_situacao(match_disc.group("situacao")),
            )
        except ValidationError:
            continue

        disciplinas.append(disciplina)
        vistas.add(chave)

    semestre_ingresso = meta["semestre_ingresso"]
    if "semestre_ingresso" in faltantes and disciplinas:
        semestre_ingresso = min(d.periodo for d in disciplinas)

    if not disciplinas:
        faltantes.append("disciplinas")
    else:
        tem_matriculadas = any(d.situacao == SituacaoDisciplina.MATRICULADO for d in disciplinas)
        if not tem_matriculadas:
            faltantes.append("disciplinas_matriculadas")
        tem_media_faltando = any(
            d.situacao in (SituacaoDisciplina.APROVADO, SituacaoDisciplina.REPROVADO)
            and d.media_final is None
            for d in disciplinas
        )
        if tem_media_faltando:
            faltantes.append("medias_incompletas")

    return HistoricoExtraido(
        nome=meta["nome"],
        matricula=meta["matricula"],
        curso=meta["curso"],
        instituicao=DEFAULT_INSTITUICAO,
        semestre_ingresso=semestre_ingresso,
        carga_horaria_total=DEFAULT_CARGA_HORARIA_TOTAL,
        creditos_total=DEFAULT_CREDITOS_TOTAL,
        disciplinas=disciplinas,
        campos_faltantes=faltantes,
    )


def parsear_pdf_historico(conteudo_pdf: bytes) -> HistoricoExtraido:
    texto = extrair_texto_pdf(conteudo_pdf)
    return parsear_texto_historico(texto)
