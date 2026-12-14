import io
import logging
from collections import defaultdict
from dataclasses import dataclass, field

logger = logging.getLogger(__name__)


@dataclass
class ResultadoExtracaoPDF:
    texto: str = ""
    tabelas: list[list[list[str | None]]] = field(default_factory=list)
    metodo: str = "vazio"
    protegido_senha: bool = False
    parece_escaneado: bool = False


def extrair_conteudo_pdf(conteudo_pdf: bytes) -> ResultadoExtracaoPDF:
    """Extrai tabelas e texto preservando linhas visuais por coordenadas."""
    resultado = ResultadoExtracaoPDF()

    tabelas, texto_plumber, senha_plumber = _extrair_com_pdfplumber(conteudo_pdf)
    if senha_plumber:
        resultado.protegido_senha = True
        return resultado

    texto_coords, total_paginas, senha_fitz = _extrair_linhas_pymupdf(conteudo_pdf)
    if senha_fitz:
        resultado.protegido_senha = True
        return resultado

    resultado.tabelas = tabelas

    if texto_coords and len(texto_coords.strip()) >= 20:
        resultado.texto = texto_coords
        resultado.metodo = "pdfplumber_tabelas" if tabelas else "pymupdf_coordenadas"
    elif texto_plumber and len(texto_plumber.strip()) >= 20:
        resultado.texto = texto_plumber
        resultado.metodo = "pdfplumber_tabelas" if tabelas else "pdfplumber_texto"
    else:
        resultado.texto = texto_coords or texto_plumber
        if total_paginas > 0 and not tabelas and len(resultado.texto.strip()) < 20:
            resultado.parece_escaneado = True

    return resultado


def extrair_texto_pdf(conteudo_pdf: bytes) -> str:
    """Wrapper de compatibilidade retornando apenas o texto reconstruido."""
    return extrair_conteudo_pdf(conteudo_pdf).texto


def _agrupar_palavras_por_linha(palavras: list[tuple], tolerancia_y: float = 3.0) -> str:
    """Agrupa palavras do PyMuPDF em linhas horizontais usando coordenada Y."""
    if not palavras:
        return ""

    # Tupla padrao do fitz.get_text("words"): (x0, y0, x1, y1, word, block, line, word_no)
    ordenadas = sorted(palavras, key=lambda w: (round(w[1] / tolerancia_y), w[0]))
    buckets: dict[int, list[tuple]] = defaultdict(list)

    for w in ordenadas:
        y_center = (w[1] + w[3]) / 2.0
        chave = None
        for y_key in buckets:
            if abs(y_center - y_key) <= tolerancia_y:
                chave = y_key
                break
        if chave is None:
            chave = round(y_center)
        buckets[chave].append(w)

    linhas: list[str] = []
    for y_key in sorted(buckets.keys()):
        itens = sorted(buckets[y_key], key=lambda w: w[0])
        linha = " ".join(str(w[4]).strip() for w in itens if str(w[4]).strip())
        if linha:
            linhas.append(linha)

    return "\n".join(linhas)


def _extrair_linhas_pymupdf(conteudo_pdf: bytes) -> tuple[str, int, bool]:
    try:
        import fitz  # PyMuPDF

        paginas_texto: list[str] = []
        with fitz.open(stream=conteudo_pdf, filetype="pdf") as doc:
            if doc.needs_pass:
                return "", len(doc), True
            total = len(doc)
            for pagina in doc:
                palavras = pagina.get_text("words")
                texto_pagina = _agrupar_palavras_por_linha(palavras)
                if not texto_pagina:
                    texto_pagina = pagina.get_text("text") or ""
                if texto_pagina.strip():
                    paginas_texto.append(texto_pagina)
        return "\n".join(paginas_texto), total, False
    except Exception as exc:  # pragma: no cover - fallback defensivo
        logger.warning("Falha ao extrair PDF com PyMuPDF: %s", exc)
        return "", 0, False


def _extrair_com_pdfplumber(
    conteudo_pdf: bytes,
) -> tuple[list[list[list[str | None]]], str, bool]:
    try:
        import pdfplumber

        tabelas: list[list[list[str | None]]] = []
        paginas_texto: list[str] = []
        with pdfplumber.open(io.BytesIO(conteudo_pdf)) as pdf:
            for pagina in pdf.pages:
                try:
                    tabs = pagina.extract_tables() or []
                    for tab in tabs:
                        if tab and len(tab) >= 2:
                            tabelas.append(tab)
                except Exception:
                    pass

                texto = pagina.extract_text() or ""
                if texto.strip():
                    paginas_texto.append(texto)
        return tabelas, "\n".join(paginas_texto), False
    except Exception as exc:  # pragma: no cover - fallback defensivo
        if "password" in str(exc).lower() or "encrypt" in str(exc).lower():
            return [], "", True
        logger.warning("Falha ao extrair PDF com pdfplumber: %s", exc)
        return [], "", False
