from app.config import (
    MEDIA_APROVACAO_DIRETA,
    PESO_1GQ,
    PESO_2GQ,
    PESO_TOTAL,
)


def calcular_media_ponderada(nota_1gq: float, nota_2gq: float) -> float:
    """Formula oficial UNICAP: (1GQ * 2 + 2GQ * 3) / 5."""
    media = ((nota_1gq * PESO_1GQ) + (nota_2gq * PESO_2GQ)) / PESO_TOTAL
    return round(media, 2)


def calcular_2gq_minimo(nota_1gq: float, media_alvo: float = MEDIA_APROVACAO_DIRETA) -> float:
    """Nota minima necessaria no 2GQ para atingir a media alvo (padrao 7.0)."""
    soma_alvo = media_alvo * PESO_TOTAL
    minimo = (soma_alvo - (nota_1gq * PESO_1GQ)) / PESO_2GQ
    return round(minimo, 2)
