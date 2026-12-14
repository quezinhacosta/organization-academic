import io
import logging

logger = logging.getLogger(__name__)


def extrair_texto_pdf(conteudo_pdf: bytes) -> str:
    """Extrai texto deterministico de PDF priorizando PyMuPDF com fallback para pdfplumber."""
    texto_pymupdf = _extrair_com_pymupdf(conteudo_pdf)
    if texto_pymupdf and len(texto_pymupdf.strip()) >= 40:
        return texto_pymupdf

    texto_pdfplumber = _extrair_com_pdfplumber(conteudo_pdf)
    if texto_pdfplumber:
        return texto_pdfplumber

    return texto_pymupdf


def _extrair_com_pymupdf(conteudo_pdf: bytes) -> str:
    try:
        import fitz  # PyMuPDF

        paginas: list[str] = []
        with fitz.open(stream=conteudo_pdf, filetype="pdf") as doc:
            for pagina in doc:
                paginas.append(pagina.get_text("text"))
        return "\n".join(paginas)
    except Exception as exc:  # pragma: no cover - fallback defensivo
        logger.warning("Falha ao extrair PDF com PyMuPDF: %s", exc)
        return ""


def _extrair_com_pdfplumber(conteudo_pdf: bytes) -> str:
    try:
        import pdfplumber

        paginas: list[str] = []
        with pdfplumber.open(io.BytesIO(conteudo_pdf)) as pdf:
            for pagina in pdf.pages:
                texto = pagina.extract_text() or ""
                if texto:
                    paginas.append(texto)
        return "\n".join(paginas)
    except Exception as exc:  # pragma: no cover - fallback defensivo
        logger.warning("Falha ao extrair PDF com pdfplumber: %s", exc)
        return ""
