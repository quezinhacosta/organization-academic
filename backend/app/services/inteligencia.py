from collections.abc import Iterable

from app.enums import CriterioPonderacao, SituacaoDisciplina
from app.models.disciplina import Disciplina
from app.schemas.inteligencia import CenarioProjecao, InteligenciaAcademica
from app.services.ponderacao import disciplina_elegivel_para_cr, obter_peso_disciplina


def calcular_inteligencia_academica(
    disciplinas: Iterable[Disciplina],
    cr_atual: float,
    carga_horaria_concluida: int,
    carga_horaria_total: int,
    creditos_concluidos: int,
    creditos_total: int,
    criterio: CriterioPonderacao = CriterioPonderacao.CARGA_HORARIA,
    meta_cr: float = 8.0,
) -> InteligenciaAcademica:
    lista = list(disciplinas)

    periodos_concluidos = sorted(
        {
            d.periodo
            for d in lista
            if d.situacao in (SituacaoDisciplina.APROVADO, SituacaoDisciplina.REPROVADO)
        }
    )
    periodos_matriculados = sorted(
        {d.periodo for d in lista if d.situacao == SituacaoDisciplina.MATRICULADO}
    )
    disciplinas_em_curso = sum(
        1 for d in lista if d.situacao == SituacaoDisciplina.MATRICULADO
    )

    codigos_aprovados = {
        d.codigo
        for d in lista
        if d.situacao in (SituacaoDisciplina.APROVADO, SituacaoDisciplina.DISPENSADO)
    }
    reprovacoes_pendentes = len(
        {
            d.codigo
            for d in lista
            if d.situacao == SituacaoDisciplina.REPROVADO and d.codigo not in codigos_aprovados
        }
    )

    ultimo_periodo = periodos_concluidos[-1] if periodos_concluidos else None
    periodo_em_curso = periodos_matriculados[-1] if periodos_matriculados else None

    # Classificacao da situacao atual
    elegiveis = [d for d in lista if disciplina_elegivel_para_cr(d)]
    if not elegiveis:
        faixa = "aguardando"
        rotulo = "Aguardando Registros"
        resumo = "Adicione disciplinas concluídas ou envie seu histórico para avaliar o CR."
    elif cr_atual >= 8.0:
        faixa = "excelencia"
        rotulo = "Excelência Acadêmica"
        resumo = f"CR {cr_atual:.2f} acima da meta de {meta_cr:.1f} em {len(periodos_concluidos)} semestre(s) cursado(s)."
    elif cr_atual >= 7.0:
        faixa = "bom"
        rotulo = "Bom Desempenho"
        resumo = f"CR {cr_atual:.2f} sólido, com margem direta para alcançar {meta_cr:.1f}."
    elif cr_atual >= 5.0:
        faixa = "atencao"
        rotulo = "Em Recuperação"
        resumo = f"CR {cr_atual:.2f} abaixo de 7,00; priorize disciplinas de maior carga horária."
    else:
        faixa = "critico"
        rotulo = "Atenção Crítica"
        resumo = f"CR {cr_atual:.2f} exige plano de recuperação imediato nas próximas disciplinas."

    # Calculo de pesos acumulados e restantes para projecao de cenarios
    soma_ponderada = sum(float(d.media_final) * obter_peso_disciplina(d, criterio) for d in elegiveis)
    peso_considerado = sum(obter_peso_disciplina(d, criterio) for d in elegiveis)

    ch_restante = max(0, carga_horaria_total - carga_horaria_concluida)
    if criterio == CriterioPonderacao.CREDITOS:
        peso_restante = max(0, creditos_total - creditos_concluidos)
    else:
        peso_restante = ch_restante

    if peso_considerado + peso_restante == 0:
        cr_maximo = 10.0
        media_necessaria: float | None = meta_cr
        meta_alcancavel = True
    elif peso_restante == 0:
        cr_maximo = cr_atual
        media_necessaria = None
        meta_alcancavel = cr_atual >= meta_cr
    else:
        cr_maximo = round(
            (soma_ponderada + 10.0 * peso_restante) / (peso_considerado + peso_restante),
            2,
        )
        pontos_meta = meta_cr * (peso_considerado + peso_restante)
        media_bruta = (pontos_meta - soma_ponderada) / peso_restante
        media_necessaria = round(max(0.0, media_bruta), 2)
        meta_alcancavel = media_bruta <= 10.0

    cenarios: list[CenarioProjecao] = []
    if peso_restante > 0:
        for rotulo_cen, nota_futura in (
            ("Conservador", 7.5),
            ("Alvo", 8.5),
            ("Ótimo", 9.5),
        ):
            cr_proj = round(
                (soma_ponderada + nota_futura * peso_restante)
                / (peso_considerado + peso_restante),
                2,
            )
            cenarios.append(
                CenarioProjecao(
                    rotulo=rotulo_cen,
                    media_futura=nota_futura,
                    cr_projetado=cr_proj,
                )
            )

    recomendacoes: list[str] = []
    if not elegiveis:
        recomendacoes.append(
            "Cadastre seus semestres concluídos ou importe o histórico em PDF para calcular projeções."
        )
    else:
        if peso_restante > 0 and media_necessaria is not None:
            if cr_atual >= meta_cr:
                recomendacoes.append(
                    f"Você já está acima de {meta_cr:.1f} (CR {cr_atual:.2f}). "
                    f"Média mínima de {media_necessaria:.2f} nas {ch_restante}h restantes mantém esse patamar."
                )
            elif meta_alcancavel:
                recomendacoes.append(
                    f"Para atingir CR {meta_cr:.1f}, mantenha média ≥ {media_necessaria:.2f} nas {ch_restante}h restantes."
                )
            else:
                recomendacoes.append(
                    f"CR {meta_cr:.1f} exige média acima de 10,00; com média 10,00 nas {ch_restante}h restantes você chega a CR {cr_maximo:.2f}."
                )

        if reprovacoes_pendentes > 0:
            recomendacoes.append(
                f"Há {reprovacoes_pendentes} disciplina(s) reprovada(s) pendente(s); priorize a aprovação nelas para destravar a integralização."
            )

        if disciplinas_em_curso > 0:
            recomendacoes.append(
                f"Use o Simulador 1GQ/2GQ nas {disciplinas_em_curso} disciplina(s) em curso para garantir notas ≥ 8,0 e elevar o CR."
            )
        elif peso_restante > 0:
            recomendacoes.append(
                f"Cenário máximo possível até a conclusão do curso: CR {cr_maximo:.2f}."
            )

    return InteligenciaAcademica(
        faixa_desempenho=faixa,
        rotulo_situacao=rotulo,
        resumo_situacao=resumo,
        semestres_cursados=len(periodos_concluidos),
        ultimo_periodo_cursado=ultimo_periodo,
        periodo_em_curso=periodo_em_curso,
        disciplinas_em_curso=disciplinas_em_curso,
        reprovacoes_pendentes=reprovacoes_pendentes,
        meta_cr=meta_cr,
        media_necessaria_meta=media_necessaria,
        cr_maximo_possivel=cr_maximo,
        meta_alcancavel=meta_alcancavel,
        carga_horaria_restante=ch_restante,
        cenarios=cenarios,
        recomendacoes=recomendacoes,
    )
