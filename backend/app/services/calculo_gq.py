from app.config import (
    MEDIA_APROVACAO_DIRETA,
    MEDIA_MINIMA_FINAL,
    NOTA_MAXIMA,
    PESO_1GQ,
    PESO_2GQ,
    PESO_TOTAL,
)
from app.enums import Classificacao2GQ
from app.schemas.simulador import SimulacaoNotaResponse


def calcular_media_ponderada(nota_1gq: float, nota_2gq: float) -> float:
    """Formula oficial UNICAP: (1GQ * 2 + 2GQ * 3) / 5."""
    media = ((nota_1gq * PESO_1GQ) + (nota_2gq * PESO_2GQ)) / PESO_TOTAL
    return round(media, 2)


def calcular_2gq_minimo(nota_1gq: float, media_alvo: float = MEDIA_APROVACAO_DIRETA) -> float:
    """Nota minima necessaria no 2GQ para atingir a media alvo (padrao 7.0)."""
    soma_alvo = media_alvo * PESO_TOTAL
    minimo = (soma_alvo - (nota_1gq * PESO_1GQ)) / PESO_2GQ
    return round(minimo, 2)


def classificar_2gq_minimo(minimo: float) -> tuple[Classificacao2GQ, str, str]:
    if minimo <= MEDIA_APROVACAO_DIRETA:
        return (
            Classificacao2GQ.ACESSIVEL,
            "Meta acessível",
            f"Com {minimo:.2f} no 2GQ você alcança aprovação direta por média.",
        )
    if minimo <= NOTA_MAXIMA:
        return (
            Classificacao2GQ.FOCO,
            "Exige foco no 2GQ",
            f"É necessário obter {minimo:.2f} no 2GQ para evitar a Prova Final.",
        )
    return (
        Classificacao2GQ.FINAL,
        "Prova Final necessária",
        "Mesmo com nota máxima no 2GQ, a média ficará abaixo de 7,0.",
    )
