import logging
import re
import unicodedata
from dataclasses import dataclass, field

from pydantic import ValidationError

from app.config import (
    DEFAULT_CARGA_HORARIA_TOTAL,
    DEFAULT_CREDITOS_TOTAL,
    DEFAULT_CURSO,
    DEFAULT_INSTITUICAO,
)
from app.enums import SituacaoDisciplina
from app.schemas.atividade import AtividadeComplementarCreate
from app.schemas.disciplina import DisciplinaCreate
from app.services.pdf_extractor import extrair_conteudo_pdf
from app.services.temporal import determinar_semestre_atual

logger = logging.getLogger(__name__)

# Corta o valor no fim da linha OU antes de outro rotulo vizinho na mesma linha
_PROXIMO_ROTULO = (
    r"(?=\s+(?:Matr[ií]cula|RA|CPF|Curso|EMEC|Ingresso|Per[ií]odo|Turno|RG|"
    r"Data(?:\s+Nasc\.?|\s+de\s+Nascimento|\s+de\s+Ingresso|\s+Habilita[cç][aã]o)?|"
    r"Emitido|Campus|Grau|Modalidade|Situa[cç][aã]o(?:\s+Atual)?|Forma\s+de\s+Acesso|"
    r"Habilita[cç][aã]o|Doc\.?\s*Identidade|Filia[cç][aã]o|Naturalidade|Nacionalidade|E-?mail)\s*:|\r?\n|$)"
)
_NOME_RE = re.compile(
    rf"(?:^|\s)(?:Aluno(?:\(a\))?|Estudante|Nome(?:\s+Completo)?)(?!\s+(?:da|do|de)\s+(?:disciplina|curso|professor|turma|mat[eé]ria|componente|pai|m[aã]e|mae|institui[cç][aã]o|faculdade))(?:\s*:\s*|[ \t]+)([^\n:]+?){_PROXIMO_ROTULO}",
    re.IGNORECASE | re.MULTILINE,
)
_MATRICULA_RE = re.compile(
    r"(?:Matr[ií]cula|RA|Registro\s+Acad[eê]mico)\s*:?\s*([0-9][0-9A-Za-z.\-/]{4,})",
    re.IGNORECASE | re.MULTILINE,
)
_CURSO_RE = re.compile(
    rf"(?:^|\s)Curso(?:\s*:\s*|[ \t]+)([^\n:]+?){_PROXIMO_ROTULO}",
    re.IGNORECASE | re.MULTILINE,
)
_INGRESSO_SEMESTRE_RE = re.compile(
    r"(?:Ingresso|Per[ií]odo\s+de\s+Ingresso|Ano/?Semestre\s+de\s+Ingresso|Admiss[aã]o)"
    r"[^\d\n]{0,30}(?:(\d{4})[./\-]?([12])[ºo°]?|([12])[ºo°]?[./\-](\d{4}))\b",
    re.IGNORECASE | re.MULTILINE,
)
_INGRESSO_DATA_RE = re.compile(
    r"(?:Data\s+de\s+Ingresso|Ingresso|Admiss[aã]o)\s*:?\s*(\d{2})/(\d{2})/(\d{4})\b",
    re.IGNORECASE | re.MULTILINE,
)
_CH_TOTAL_RE = re.compile(
    r"(?:Carga\s+Hor[aá]ria\s+(?:Total(?:\s+Curso)?|Exigida|M[ií]nima)|CH\s+Exigida)\s*:?\s*(\d{3,4})\s*(?:h|hs|horas)?",
    re.IGNORECASE,
)
_CRED_TOTAL_RE = re.compile(
    r"(?:Cr[eé]ditos\s+(?:Totais|Exigidos|M[ií]nimos))\s*:?\s*(\d{2,3})\b",
    re.IGNORECASE,
)

_PERIODO_RE = re.compile(r"\b(\d{4})[./\-]([12])\b")
_RODAPE_DATA_RE = re.compile(
    r"(?:emitido|impresso|gerado|emiss[aã]o|p[aá]gina|validade|autentic)",
    re.IGNORECASE,
)

_SITUACAO_TOKENS = (
    r"APROVAD[OA](?:\s*(?:-|–)\s*(?:CURSADO|DISPENSADO|APROVEITAMENTO)|\s+POR\s+(?:M[EÉ]DIA|NOTA|CONSELHO))?|"
    r"REPROVAD[OA](?:\s*(?:-|–)\s*(?:CURSADO|FALTA|NOTA)|\s+POR\s+(?:FALTA|NOTA|M[EÉ]DIA))?|"
    r"MATRICULAD[OA](?:\s*(?:-|–)\s*CURSANDO)?|CURSANDO|EM\s+CURSO|"
    r"DISPENSAD[OA](?:\s*(?:-|–)\s*CURSADO)?|APROVEITAMENTO|EQUIVAL[EÊ]NCIA|"
    r"APR|AP\.?|REP|RF|RN|MATR|CURS|DISP|AE|TRANSF"
)

# Formato 1: linha unica completa (CODIGO NOME CH CRED MEDIA FREQ SITUACAO)
_DISCIPLINA_LINHA_RE = re.compile(
    r"^(?:(?P<periodo>\d{4}[./\-][12])\s+)?"
    r"(?P<codigo>[A-Z0-9]{2,10}(?:[.\-][A-Z0-9]{1,6})?)\s+"
    r"(?P<nome>[A-Za-zÀ-ÿ0-9\-\(\)\s/:,&\.]+?)\s+"
    r"(?P<ch>\d{2,3}(?:[.,]0+)?)\s*(?:h|hs)?\s+"
    r"(?:(?P<creditos>\d{1,2})(?:/\d{1,2})?\s+)?"
    r"(?P<media>\d{1,2}(?:[.,]\d{1,2})?|--|-|S/N)?\s*"
    r"(?:(?P<freq>\d{1,3}(?:[.,]\d{1,2})?%?|--|-)\s+)?"
    rf"(?P<situacao>{_SITUACAO_TOKENS})\s*$",
    re.IGNORECASE,
)

# Formato 2: bloco multi-linha (ex: "2024.1 INF1910 - ELEMENTOS ... 9,1 Aprovado - Cursado" + sub-bloco CH)
_DISCIPLINA_BLOCO_RE = re.compile(
    r"^(?P<periodo>\d{4}[./\-][12])\s+"
    r"(?P<codigo>[A-Z]{2,8}\s?-?\d{3,5}[A-Z]?)\s*[-–]\s*"
    r"(?P<nome>.+?)\s+"
    r"(?P<media>\d{1,2}(?:[.,]\d{1,2})?|--|-|S/N)\s+"
    rf"(?P<situacao>{_SITUACAO_TOKENS})\s*$",
    re.IGNORECASE,
)

# Linha de atividade complementar: TIPO DESCRICAO DD/MM/YYYY DD/MM/YYYY
_ATIVIDADE_LINHA_RE = re.compile(
    r"^(?:(?P<tipo>[A-ZÀ-Ÿ0-9,/\s]{3,45}?)\s+)?"
    r"(?P<descricao>(?:\d+\s*-\s*)?[A-Za-zÀ-ÿ0-9].+?)\s+"
    r"(?P<dt_inicio>\d{2}/\d{2}/\d{4})\s+"
    r"(?P<dt_fim>\d{2}/\d{2}/\d{4})\s*$"
)
_CH_VALOR_RE = re.compile(r"^(\d{1,4})(?:\s*(?:h|hs|horas))?(?:\s+[-–])?$", re.IGNORECASE)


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
    atividades_complementares: list[AtividadeComplementarCreate] = field(default_factory=list)
    campos_faltantes: list[str] = field(default_factory=list)
    metodo_extracao: str = "texto"
    linhas_ignoradas: int = 0
    protegido_senha: bool = False
    parece_escaneado: bool = False


def _sem_acentos(texto: str) -> str:
    return (
        unicodedata.normalize("NFD", texto)
        .encode("ascii", "ignore")
        .decode("ascii")
        .lower()
        .strip()
    )


def _normalizar_periodo(texto: str | None) -> str | None:
    if not texto:
        return None
    match = _PERIODO_RE.search(texto)
    if not match:
        return None
    return f"{match.group(1)}.{match.group(2)}"


def _normalizar_float(valor: str | None) -> float | None:
    if not valor:
        return None
    limpo = valor.strip().replace("%", "").replace(",", ".")
    if limpo.upper() in ("", "-", "--", "N/A", "S/N"):
        return None
    try:
        return round(float(limpo), 2)
    except ValueError:
        return None


def _normalizar_int(valor: str | None, default: int | None = None) -> int | None:
    if not valor:
        return default
    limpo = valor.strip().lower().replace("hs", "").replace("h", "").split("/")[0].replace(",", ".")
    try:
        return int(round(float(limpo)))
    except ValueError:
        return default


def _normalizar_situacao(texto: str | None) -> SituacaoDisciplina | None:
    if not texto:
        return None
    chave = _sem_acentos(texto).replace(".", "").strip()
    if "dispensad" in chave:
        return SituacaoDisciplina.DISPENSADO
    if any(chave.startswith(p) for p in ("aprovad", "apr")) or chave == "ap":
        return SituacaoDisciplina.APROVADO
    if any(chave.startswith(p) for p in ("reprovad", "rep")) or chave in ("rf", "rn"):
        return SituacaoDisciplina.REPROVADO
    if any(chave.startswith(p) for p in ("matriculad", "cursand", "em curso", "matr", "curs")):
        return SituacaoDisciplina.MATRICULADO
    if any(
        chave.startswith(p)
        for p in ("disp", "aproveitamento", "equivalencia", "transf")
    ) or chave == "ae":
        return SituacaoDisciplina.DISPENSADO
    return None


def _pontuacao_completude(d: DisciplinaCreate) -> int:
    score = 0
    if d.media_final is not None:
        score += 3
    if d.frequencia is not None:
        score += 2
    if d.creditos > 0:
        score += 1
    if len(d.nome) > 5:
        score += 1
    return score


def _registrar_disciplina(
    mapa: dict[tuple[str, str], DisciplinaCreate],
    disciplina: DisciplinaCreate,
) -> None:
    chave = (disciplina.codigo, disciplina.periodo)
    existente = mapa.get(chave)
    if existente is None or _pontuacao_completude(disciplina) > _pontuacao_completude(existente):
        mapa[chave] = disciplina


def _eh_linha_ruido_pagina(linha: str) -> bool:
    limpo = _sem_acentos(linha)
    return (
        limpo.startswith("emitido em")
        or limpo.startswith("historico escolar")
        or limpo.startswith("historico digital")
        or limpo.startswith("recredenciamento")
        or limpo.startswith("portaria n")
        or limpo.startswith("rua ")
        or limpo.startswith("https://")
        or limpo.startswith("http://")
        or limpo.startswith("nome:")
        or limpo.startswith("doc. identidade")
        or limpo.startswith("naturalidade:")
        or "pagina:" in limpo
    )


def _extrair_ch_subbloco(linhas: list[str], inicio_idx: int) -> int | None:
    """Procura o valor de Carga Horaria nas linhas seguintes ao registro."""
    esperando_valor = False
    limite = min(len(linhas), inicio_idx + 18)

    for j in range(inicio_idx + 1, limite):
        ln = re.sub(r"\s+", " ", linhas[j]).strip()
        if not ln:
            continue
        if _DISCIPLINA_BLOCO_RE.match(ln) or _DISCIPLINA_LINHA_RE.match(ln):
            break
        if _ATIVIDADE_LINHA_RE.match(ln):
            break
        if "atividades complementares" in _sem_acentos(ln) or _sem_acentos(ln) == "enade":
            break

        limpo = _sem_acentos(ln)
        if "carga horaria" in limpo:
            # Caso "Carga Horaria: 60" na mesma linha
            m_inline = re.search(r"carga\s+horaria\s*:?\s*(\d{1,4})\b", limpo)
            if m_inline:
                return int(m_inline.group(1))
            esperando_valor = True
            continue

        if esperando_valor:
            if _eh_linha_ruido_pagina(ln):
                continue
            m_val = _CH_VALOR_RE.match(ln)
            if m_val:
                return int(m_val.group(1))
            if not any(ch.isalpha() for ch in ln):
                continue
            esperando_valor = False

    return None


def _mapear_colunas_cabecalho(linha: list[str | None]) -> dict[str, int] | None:
    mapa: dict[str, int] = {}
    for idx, celula in enumerate(linha):
        if not celula:
            continue
        limpo = _sem_acentos(celula)
        if "periodo" in limpo or "semestre" in limpo or limpo in ("ano/sem", "ano/per", "per."):
            mapa.setdefault("periodo", idx)
        elif limpo in ("cod", "cod.", "codigo") or limpo.startswith("cod"):
            mapa.setdefault("codigo", idx)
        elif (
            "disciplina" in limpo
            or "componente" in limpo
            or limpo in ("nome", "disc", "disc.", "comp", "comp.")
        ):
            mapa.setdefault("nome", idx)
        elif limpo in ("ch", "c.h.", "c.h") or "carga" in limpo:
            mapa.setdefault("ch", idx)
        elif "cred" in limpo or limpo == "cr":
            mapa.setdefault("creditos", idx)
        elif (
            "media" in limpo
            or "nota" in limpo
            or "conceito" in limpo
            or limpo in ("med", "med.", "nf", "mf")
        ):
            mapa.setdefault("media", idx)
        elif "freq" in limpo or "assid" in limpo:
            mapa.setdefault("freq", idx)
        elif (
            "situa" in limpo
            or "result" in limpo
            or "status" in limpo
            or limpo in ("sit", "sit.", "res", "res.")
        ):
            mapa.setdefault("situacao", idx)

    if "nome" in mapa and ("situacao" in mapa or "media" in mapa or "ch" in mapa):
        return mapa
    return None


def _parsear_tabelas(
    tabelas: list[list[list[str | None]]],
    periodo_inicial: str,
) -> tuple[dict[tuple[str, str], DisciplinaCreate], int]:
    mapa: dict[tuple[str, str], DisciplinaCreate] = {}
    ignoradas = 0
    periodo_corrente = periodo_inicial

    for tabela in tabelas:
        colunas: dict[str, int] | None = None
        for linha in tabela:
            if not linha:
                continue
            texto_linha = " ".join(str(c).strip() for c in linha if c)
            if not texto_linha:
                continue

            cabecalho = _mapear_colunas_cabecalho(linha)
            if cabecalho:
                colunas = cabecalho
                continue

            if not colunas:
                if not _RODAPE_DATA_RE.search(texto_linha):
                    per = _normalizar_periodo(texto_linha)
                    if per:
                        periodo_corrente = per
                continue

            def cel(chave: str) -> str:
                idx = colunas.get(chave)
                if idx is None or idx >= len(linha) or linha[idx] is None:
                    return ""
                return re.sub(r"\s+", " ", str(linha[idx])).strip()

            situacao = _normalizar_situacao(cel("situacao"))
            nome = cel("nome")
            codigo = cel("codigo").replace(" ", "").upper()
            if not nome or not situacao:
                continue

            # Quando o formato e "INF1910 - NOME DA DISCIPLINA" dentro da coluna Disciplina
            if not codigo:
                m_cod_nome = re.match(r"^([A-Z]{2,8}\s?-?\d{3,5}[A-Z]?)\s*[-–]\s*(.+)$", nome)
                if m_cod_nome:
                    codigo = m_cod_nome.group(1).replace(" ", "").upper()
                    nome = m_cod_nome.group(2).strip()
                else:
                    codigo = re.sub(r"[^A-Z0-9]", "", _sem_acentos(nome).upper())[:10] or "DISC"

            periodo_linha = _normalizar_periodo(cel("periodo")) or periodo_corrente
            ch = _normalizar_int(cel("ch"), default=60) or 60
            creditos = _normalizar_int(cel("creditos"), default=max(1, ch // 15))
            if creditos is None:
                creditos = max(1, ch // 15)
            media = _normalizar_float(cel("media"))
            freq = _normalizar_float(cel("freq"))

            if situacao == SituacaoDisciplina.DISPENSADO and media == 0.0:
                media = None

            try:
                disc = DisciplinaCreate(
                    codigo=codigo[:24],
                    nome=nome[:200],
                    periodo=periodo_linha,
                    carga_horaria=ch,
                    creditos=creditos,
                    media_final=media,
                    frequencia=freq,
                    situacao=situacao,
                )
                _registrar_disciplina(mapa, disc)
            except ValidationError as exc:
                ignoradas += 1
                logger.warning("Linha de tabela rejeitada na validacao: %s", exc)

    return mapa, ignoradas


def _parsear_linhas_e_atividades(
    texto: str,
    periodo_inicial: str,
) -> tuple[dict[tuple[str, str], DisciplinaCreate], list[AtividadeComplementarCreate], int]:
    linhas = [re.sub(r"\s+", " ", ln).strip() for ln in texto.splitlines()]
    mapa: dict[tuple[str, str], DisciplinaCreate] = {}
    atividades: list[AtividadeComplementarCreate] = []
    vistas_atividades: set[tuple[str, str, int]] = set()
    ignoradas = 0
    periodo_corrente = periodo_inicial
    secao_atual = "disciplinas"
    tipo_pendente = ""

    for idx, linha in enumerate(linhas):
        if not linha:
            continue

        sem_acento = _sem_acentos(linha)

        # Deteccao de secoes do historico
        if sem_acento == "atividades complementares":
            secao_atual = "atividades"
            tipo_pendente = ""
            continue
        if sem_acento in ("enade", "informacoes adicionais") or sem_acento.startswith(
            "carga horaria integralizada"
        ):
            secao_atual = "encerrado"
            continue

        if secao_atual == "encerrado":
            continue

        if secao_atual == "atividades":
            if _eh_linha_ruido_pagina(linha) or sem_acento.startswith("tipo descricao"):
                continue

            m_ativ = _ATIVIDADE_LINHA_RE.match(linha)
            if m_ativ:
                tipo_raw = (m_ativ.group("tipo") or "").strip()
                desc_raw = m_ativ.group("descricao").strip()

                # Se a descricao comecou com "MINICURSOS 4 - ..." e o grupo tipo capturou
                tipo = tipo_raw or tipo_pendente or "ATIVIDADE COMPLEMENTAR"
                if not tipo_raw and " - " in desc_raw:
                    # Caso raro sem tipo separado
                    tipo = tipo_pendente or "ATIVIDADE COMPLEMENTAR"

                ch_ativ = _extrair_ch_subbloco(linhas, idx) or 0
                tipo_pendente = ""

                if ch_ativ > 0:
                    chave_at = (tipo.upper(), desc_raw, ch_ativ)
                    if chave_at not in vistas_atividades:
                        try:
                            atividades.append(
                                AtividadeComplementarCreate(
                                    tipo=tipo.upper()[:120],
                                    descricao=desc_raw[:250],
                                    data_inicio=m_ativ.group("dt_inicio"),
                                    data_fim=m_ativ.group("dt_fim"),
                                    carga_horaria=ch_ativ,
                                )
                            )
                            vistas_atividades.add(chave_at)
                        except ValidationError as exc:
                            logger.warning("Atividade complementar ignorada: %s", exc)
                continue

            # Tipo em linha anterior quebrada (ex: "SEMINARIOS, CONGRESSOS E" + "SIMILARES")
            if (
                linha.isupper()
                and not any(ch.isdigit() for ch in linha)
                and "docente" not in sem_acento
                and "carga horaria" not in sem_acento
                and len(linha) <= 45
            ):
                tipo_pendente = f"{tipo_pendente} {linha}".strip()
            continue

        # Secao de disciplinas: tenta bloco multi-linha primeiro
        m_bloco = _DISCIPLINA_BLOCO_RE.match(linha)
        if m_bloco:
            periodo_linha = _normalizar_periodo(m_bloco.group("periodo")) or periodo_corrente
            codigo = m_bloco.group("codigo").replace(" ", "").upper()
            situacao = _normalizar_situacao(m_bloco.group("situacao"))
            if situacao:
                ch = _extrair_ch_subbloco(linhas, idx) or 60
                creditos = max(1, ch // 15)
                media = _normalizar_float(m_bloco.group("media"))
                if situacao == SituacaoDisciplina.DISPENSADO and media == 0.0:
                    media = None
                try:
                    disc = DisciplinaCreate(
                        codigo=codigo[:24],
                        nome=m_bloco.group("nome").strip()[:200],
                        periodo=periodo_linha,
                        carga_horaria=ch,
                        creditos=creditos,
                        media_final=media,
                        frequencia=None,
                        situacao=situacao,
                    )
                    _registrar_disciplina(mapa, disc)
                except ValidationError as exc:
                    ignoradas += 1
                    logger.warning("Bloco de disciplina rejeitado: %s", exc)
            continue

        match_disc = _DISCIPLINA_LINHA_RE.match(linha)
        if not match_disc:
            if not _RODAPE_DATA_RE.search(linha) and len(linha) <= 90:
                per = _normalizar_periodo(linha)
                if per:
                    periodo_corrente = per
            continue

        codigo = match_disc.group("codigo").replace(" ", "").upper()
        if not any(ch.isdigit() for ch in codigo):
            continue

        periodo_linha = _normalizar_periodo(match_disc.group("periodo")) or periodo_corrente
        situacao = _normalizar_situacao(match_disc.group("situacao"))
        if not situacao:
            continue

        ch = _normalizar_int(match_disc.group("ch"), default=60) or 60
        creditos = _normalizar_int(match_disc.group("creditos"), default=max(1, ch // 15))
        if creditos is None:
            creditos = max(1, ch // 15)
        media = _normalizar_float(match_disc.group("media"))
        freq = _normalizar_float(match_disc.group("freq"))

        if situacao == SituacaoDisciplina.DISPENSADO and media == 0.0:
            media = None

        try:
            disc = DisciplinaCreate(
                codigo=codigo[:24],
                nome=match_disc.group("nome").strip()[:200],
                periodo=periodo_linha,
                carga_horaria=ch,
                creditos=creditos,
                media_final=media,
                frequencia=freq,
                situacao=situacao,
            )
            _registrar_disciplina(mapa, disc)
        except ValidationError as exc:
            ignoradas += 1
            logger.warning("Linha de texto rejeitada na validacao: %s", exc)

    return mapa, atividades, ignoradas


def _valor_na_linha_seguinte(linhas: list[str], rotulos: tuple[str, ...]) -> str:
    for i, linha in enumerate(linhas[:-1]):
        limpo = _sem_acentos(linha).rstrip(":")
        if limpo in rotulos:
            candidato = linhas[i + 1].strip()
            if candidato and ":" not in candidato and len(candidato) <= 120:
                return candidato
    return ""


def _extrair_instituicao(linhas: list[str]) -> str:
    for ln in linhas[:10]:
        limpo = _sem_acentos(ln)
        if any(
            kw in limpo
            for kw in ("universidade", "faculdade", "centro universitario", "instituto federal")
        ):
            return ln.rstrip("-").strip()
    return DEFAULT_INSTITUICAO


def _extrair_metadados_tabelas(
    tabelas: list[list[list[str | None]]],
) -> dict[str, str]:
    encontrados: dict[str, str] = {}
    for tabela in tabelas:
        for r_idx, linha in enumerate(tabela):
            if not linha:
                continue
            for c_idx, celula in enumerate(linha):
                if not celula:
                    continue
                limpo = _sem_acentos(str(celula)).rstrip(":")
                vizinho = ""
                if c_idx + 1 < len(linha) and linha[c_idx + 1]:
                    vizinho = re.sub(r"\s+", " ", str(linha[c_idx + 1])).strip()
                abaixo = ""
                if (
                    r_idx + 1 < len(tabela)
                    and tabela[r_idx + 1]
                    and c_idx < len(tabela[r_idx + 1])
                    and tabela[r_idx + 1][c_idx]
                ):
                    abaixo = re.sub(r"\s+", " ", str(tabela[r_idx + 1][c_idx])).strip()

                if "nome" not in encontrados and limpo in (
                    "aluno",
                    "aluno(a)",
                    "estudante",
                    "nome",
                    "nome completo",
                ):
                    val = vizinho if (vizinho and ":" not in vizinho and len(vizinho) >= 3) else abaixo
                    if val and len(val) >= 3 and not val.isdigit():
                        encontrados["nome"] = val
                elif "matricula" not in encontrados and limpo in (
                    "matricula",
                    "ra",
                    "registro academico",
                ):
                    val = vizinho or abaixo
                    if val and any(ch.isdigit() for ch in val):
                        encontrados["matricula"] = val
                elif "curso" not in encontrados and limpo == "curso":
                    val = vizinho or abaixo
                    if val and len(val) >= 3:
                        encontrados["curso"] = val
    return encontrados


def extrair_metadados_texto(
    texto: str,
    tabelas: list[list[list[str | None]]] | None = None,
) -> tuple[dict[str, str | int], list[str]]:
    faltantes: list[str] = []
    nome_match = _NOME_RE.search(texto)
    mat_match = _MATRICULA_RE.search(texto)
    curso_match = _CURSO_RE.search(texto)
    ing_sem_match = _INGRESSO_SEMESTRE_RE.search(texto)
    ing_data_match = _INGRESSO_DATA_RE.search(texto)
    ch_total_match = _CH_TOTAL_RE.search(texto)
    cred_total_match = _CRED_TOTAL_RE.search(texto)

    linhas = [ln.strip() for ln in texto.splitlines() if ln.strip()]
    meta_tab = _extrair_metadados_tabelas(tabelas or [])

    nome = nome_match.group(1).strip() if nome_match else ""
    if not nome or _sem_acentos(nome) in ("regular", "ativo", "especial", "vinculado"):
        nome = meta_tab.get("nome") or _valor_na_linha_seguinte(
            linhas, ("aluno", "aluno(a)", "estudante", "nome", "nome completo")
        )

    matricula = mat_match.group(1).strip() if mat_match else ""
    if not matricula:
        matricula = meta_tab.get("matricula") or _valor_na_linha_seguinte(
            linhas, ("matricula", "ra", "registro academico")
        )

    curso = curso_match.group(1).strip() if curso_match else ""
    if not curso:
        curso = meta_tab.get("curso") or _valor_na_linha_seguinte(linhas, ("curso",))

    ano, sem = determinar_semestre_atual()
    ingresso = f"{ano}.{sem}"
    tem_ingresso = False
    if ing_sem_match:
        tem_ingresso = True
        if ing_sem_match.group(1) and ing_sem_match.group(2):
            ingresso = f"{ing_sem_match.group(1)}.{ing_sem_match.group(2)}"
        elif ing_sem_match.group(3) and ing_sem_match.group(4):
            ingresso = f"{ing_sem_match.group(4)}.{ing_sem_match.group(3)}"
    elif ing_data_match:
        tem_ingresso = True
        mes = int(ing_data_match.group(2))
        ano_ing = int(ing_data_match.group(3))
        ingresso = f"{ano_ing}.{1 if mes <= 6 else 2}"

    if not nome:
        faltantes.append("nome")
    if not matricula:
        faltantes.append("matricula")
    if not curso:
        faltantes.append("curso")
    if not tem_ingresso:
        faltantes.append("semestre_ingresso")

    instituicao = _extrair_instituicao(linhas)

    meta: dict[str, str | int] = {
        "nome": nome,
        "matricula": matricula,
        "curso": curso or DEFAULT_CURSO,
        "instituicao": instituicao,
        "semestre_ingresso": ingresso,
        "carga_horaria_total": (
            int(ch_total_match.group(1))
            if ch_total_match
            else DEFAULT_CARGA_HORARIA_TOTAL
        ),
        "creditos_total": (
            int(cred_total_match.group(1))
            if cred_total_match
            else DEFAULT_CREDITOS_TOTAL
        ),
    }
    return meta, faltantes


def _montar_historico(
    meta: dict[str, str | int],
    faltantes: list[str],
    mapa_disciplinas: dict[tuple[str, str], DisciplinaCreate],
    atividades: list[AtividadeComplementarCreate],
    metodo_extracao: str,
    linhas_ignoradas: int,
    protegido_senha: bool = False,
    parece_escaneado: bool = False,
) -> HistoricoExtraido:
    disciplinas = list(mapa_disciplinas.values())
    semestre_ingresso = str(meta["semestre_ingresso"])
    if "semestre_ingresso" in faltantes and disciplinas:
        semestre_ingresso = min(d.periodo for d in disciplinas)

    if not disciplinas:
        faltantes.append("disciplinas")
    else:
        if not any(d.situacao == SituacaoDisciplina.MATRICULADO for d in disciplinas):
            faltantes.append("disciplinas_matriculadas")
        if any(
            d.situacao in (SituacaoDisciplina.APROVADO, SituacaoDisciplina.REPROVADO)
            and d.media_final is None
            for d in disciplinas
        ):
            faltantes.append("medias_incompletas")

    return HistoricoExtraido(
        nome=str(meta["nome"]),
        matricula=str(meta["matricula"]),
        curso=str(meta["curso"]),
        instituicao=str(meta.get("instituicao") or DEFAULT_INSTITUICAO),
        semestre_ingresso=semestre_ingresso,
        carga_horaria_total=int(meta["carga_horaria_total"]),
        creditos_total=int(meta["creditos_total"]),
        disciplinas=disciplinas,
        atividades_complementares=atividades,
        campos_faltantes=faltantes,
        metodo_extracao=metodo_extracao,
        linhas_ignoradas=linhas_ignoradas,
        protegido_senha=protegido_senha,
        parece_escaneado=parece_escaneado,
    )


def parsear_texto_historico(texto: str) -> HistoricoExtraido:
    meta, faltantes = extrair_metadados_texto(texto)
    mapa, atividades, ignoradas = _parsear_linhas_e_atividades(
        texto, str(meta["semestre_ingresso"])
    )
    return _montar_historico(meta, faltantes, mapa, atividades, "texto", ignoradas)


def parsear_pdf_historico(conteudo_pdf: bytes) -> HistoricoExtraido:
    extracao = extrair_conteudo_pdf(conteudo_pdf)
    meta, faltantes = extrair_metadados_texto(extracao.texto, extracao.tabelas)

    if extracao.protegido_senha or extracao.parece_escaneado:
        return _montar_historico(
            meta,
            faltantes,
            {},
            [],
            extracao.metodo,
            0,
            protegido_senha=extracao.protegido_senha,
            parece_escaneado=extracao.parece_escaneado,
        )

    mapa_tabelas: dict[tuple[str, str], DisciplinaCreate] = {}
    ignoradas_tab = 0
    if extracao.tabelas:
        mapa_tabelas, ignoradas_tab = _parsear_tabelas(
            extracao.tabelas, str(meta["semestre_ingresso"])
        )

    mapa_linhas, atividades, ignoradas_txt = _parsear_linhas_e_atividades(
        extracao.texto, str(meta["semestre_ingresso"])
    )

    combinado = dict(mapa_tabelas)
    for disc in mapa_linhas.values():
        _registrar_disciplina(combinado, disc)

    metodo = extracao.metodo
    if mapa_tabelas and not mapa_linhas:
        metodo = "pdfplumber_tabelas"
    elif mapa_linhas and not mapa_tabelas:
        metodo = extracao.metodo if extracao.metodo != "pdfplumber_tabelas" else "pymupdf_coordenadas"

    return _montar_historico(
        meta,
        faltantes,
        combinado,
        atividades,
        metodo,
        ignoradas_tab + ignoradas_txt,
    )
