from collections.abc import Iterable

from app.enums import CriterioPonderacao, SituacaoDisciplina
from app.models.disciplina import Disciplina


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
