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


def calcular_prova_final_necessaria(media_parcial: float) -> float:
    """Regra institucional: (Media + PF) / 2 >= 5.0 -> PF = 10.0 - Media."""
    nota_pf = (MEDIA_MINIMA_FINAL * 2) - media_parcial
    return round(max(0.0, nota_pf), 2)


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


def simular_notas(
    nota_1gq: float | None,
    nota_2gq: float | None,
    disciplina_id: int | None = None,
    codigo: str | None = None,
    nome: str | None = None,
) -> SimulacaoNotaResponse:
    if nota_1gq is None:
        return SimulacaoNotaResponse(
            disciplina_id=disciplina_id,
            codigo=codigo,
            nome=nome,
            nota_1gq=None,
            nota_2gq=nota_2gq,
            classificacao=Classificacao2GQ.AGUARDANDO,
            rotulo_status="Aguardando 1GQ",
            mensagem="Informe a nota do 1GQ para calcular a meta do 2GQ.",
        )

    minimo_2gq = calcular_2gq_minimo(nota_1gq)

    if nota_2gq is not None:
        media = calcular_media_ponderada(nota_1gq, nota_2gq)
        if media >= MEDIA_APROVACAO_DIRETA:
            return SimulacaoNotaResponse(
                disciplina_id=disciplina_id,
                codigo=codigo,
                nome=nome,
                nota_1gq=round(nota_1gq, 2),
                nota_2gq=round(nota_2gq, 2),
                media_parcial=media,
                nota_2gq_minima=minimo_2gq,
                nota_final_necessaria=None,
                classificacao=Classificacao2GQ.APROVADO_MEDIA,
                rotulo_status="Aprovado por Média",
                mensagem=f"Média final {media:.2f} atingida com aprovação direta.",
            )

        nota_pf = calcular_prova_final_necessaria(media)
        return SimulacaoNotaResponse(
            disciplina_id=disciplina_id,
            codigo=codigo,
            nome=nome,
            nota_1gq=round(nota_1gq, 2),
            nota_2gq=round(nota_2gq, 2),
            media_parcial=media,
            nota_2gq_minima=minimo_2gq,
            nota_final_necessaria=nota_pf,
            classificacao=Classificacao2GQ.EM_FINAL,
            rotulo_status="Em Final",
            mensagem=f"Média {media:.2f}. Necessário {nota_pf:.2f} na Prova Final.",
        )

    classificacao, rotulo, mensagem = classificar_2gq_minimo(minimo_2gq)
    nota_pf = None
    if classificacao == Classificacao2GQ.FINAL:
        media_com_dez = calcular_media_ponderada(nota_1gq, NOTA_MAXIMA)
        nota_pf = calcular_prova_final_necessaria(media_com_dez)
        mensagem = (
            f"Mesmo com 10,00 no 2GQ (média {media_com_dez:.2f}), "
            f"será preciso {nota_pf:.2f} na Prova Final."
        )

    return SimulacaoNotaResponse(
        disciplina_id=disciplina_id,
        codigo=codigo,
        nome=nome,
        nota_1gq=round(nota_1gq, 2),
        nota_2gq=None,
        media_parcial=None,
        nota_2gq_minima=minimo_2gq,
        nota_final_necessaria=nota_pf,
        classificacao=classificacao,
        rotulo_status=rotulo,
        mensagem=mensagem,
    )
