from collections import defaultdict
from collections.abc import Iterable

from app.enums import CriterioPonderacao, SituacaoDisciplina
from app.models.disciplina import Disciplina
from app.schemas.cr import EvolucaoSemestre, ResumoCRResponse
from app.services.inteligencia import calcular_inteligencia_academica


def _disciplina_elegivel_para_cr(disciplina: Disciplina) -> bool:
    if disciplina.situacao in (SituacaoDisciplina.DISPENSADO, SituacaoDisciplina.MATRICULADO):
        return False
    return disciplina.media_final is not None


def _obter_peso(disciplina: Disciplina, criterio: CriterioPonderacao) -> int:
    if criterio == CriterioPonderacao.CREDITOS:
        return int(disciplina.creditos)
    return int(disciplina.carga_horaria)


def calcular_cr_ponderado(
    disciplinas: Iterable[Disciplina],
    criterio: CriterioPonderacao = CriterioPonderacao.CARGA_HORARIA,
) -> tuple[float, int, int, int]:
    """Retorna (cr, total_disciplinas, ch_considerada, creditos_considerados)."""
    soma_ponderada = 0.0
    soma_pesos = 0
    total_disciplinas = 0
    ch_considerada = 0
    creditos_considerados = 0

    for d in disciplinas:
        if not _disciplina_elegivel_para_cr(d):
            continue
        peso = _obter_peso(d, criterio)
        if peso <= 0:
            continue
        soma_ponderada += float(d.media_final) * peso
        soma_pesos += peso
        total_disciplinas += 1
        ch_considerada += int(d.carga_horaria)
        creditos_considerados += int(d.creditos)

    if soma_pesos == 0:
        return 0.0, 0, 0, 0

    return round(soma_ponderada / soma_pesos, 2), total_disciplinas, ch_considerada, creditos_considerados


def calcular_integralizacao(
    disciplinas: Iterable[Disciplina],
    carga_horaria_total: int,
    creditos_total: int,
    criterio: CriterioPonderacao = CriterioPonderacao.CARGA_HORARIA,
    carga_horaria_extracurricular: int = 0,
) -> tuple[int, int, float]:
    """Retorna (ch_concluida, creditos_concluidos, percentual_integralizado)."""
    ch_concluida = max(0, int(carga_horaria_extracurricular))
    creditos_concluidos = 0

    for d in disciplinas:
        if d.situacao in (SituacaoDisciplina.APROVADO, SituacaoDisciplina.DISPENSADO):
            ch_concluida += int(d.carga_horaria)
            creditos_concluidos += int(d.creditos)

    if criterio == CriterioPonderacao.CREDITOS:
        if creditos_total <= 0:
            return ch_concluida, creditos_concluidos, 0.0
        percentual = min(100.0, round((creditos_concluidos / creditos_total) * 100.0, 1))
        return ch_concluida, creditos_concluidos, percentual

    if carga_horaria_total <= 0:
        return ch_concluida, creditos_concluidos, 0.0

    percentual = min(100.0, round((ch_concluida / carga_horaria_total) * 100.0, 1))
    return ch_concluida, creditos_concluidos, percentual


def gerar_resumo_cr(
    disciplinas: list[Disciplina],
    carga_horaria_total: int,
    creditos_total: int,
    criterio: CriterioPonderacao = CriterioPonderacao.CARGA_HORARIA,
    carga_horaria_extracurricular: int = 0,
) -> ResumoCRResponse:
    cr_geral, total_disc, ch_cons, cred_cons = calcular_cr_ponderado(disciplinas, criterio)
    ch_concl, cred_concl, percentual = calcular_integralizacao(
        disciplinas,
        carga_horaria_total,
        creditos_total,
        criterio=criterio,
        carga_horaria_extracurricular=carga_horaria_extracurricular,
    )

    por_periodo: dict[str, list[Disciplina]] = defaultdict(list)
    for d in disciplinas:
        if _disciplina_elegivel_para_cr(d):
            por_periodo[d.periodo].append(d)

    evolucao: list[EvolucaoSemestre] = []
    acumuladas: list[Disciplina] = []

    for periodo in sorted(por_periodo.keys()):
        itens = por_periodo[periodo]
        acumuladas.extend(itens)
        cr_sem, qtd_sem, ch_sem, cred_sem = calcular_cr_ponderado(itens, criterio)
        cr_acum, _, _, _ = calcular_cr_ponderado(acumuladas, criterio)
        evolucao.append(
            EvolucaoSemestre(
                periodo=periodo,
                cr_semestre=cr_sem,
                cr_acumulado=cr_acum,
                carga_horaria_semestre=ch_sem,
                creditos_semestre=cred_sem,
                disciplinas_consideradas=qtd_sem,
            )
        )

    inteligencia = calcular_inteligencia_academica(
        disciplinas=disciplinas,
        cr_atual=cr_geral,
        carga_horaria_concluida=ch_concl,
        carga_horaria_total=carga_horaria_total,
        creditos_concluidos=cred_concl,
        creditos_total=creditos_total,
        criterio=criterio,
    )

    return ResumoCRResponse(
        criterio=criterio,
        cr_geral=cr_geral,
        total_disciplinas_consideradas=total_disc,
        carga_horaria_considerada=ch_cons,
        creditos_considerados=cred_cons,
        carga_horaria_concluida=ch_concl,
        carga_horaria_total=carga_horaria_total,
        creditos_concluidos=cred_concl,
        creditos_total=creditos_total,
        percentual_integralizado=percentual,
        evolucao_semestres=evolucao,
        inteligencia=inteligencia,
    )
