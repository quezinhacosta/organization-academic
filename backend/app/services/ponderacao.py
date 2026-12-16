from app.enums import CriterioPonderacao, SituacaoDisciplina
from app.models.disciplina import Disciplina


def disciplina_elegivel_para_cr(disciplina: Disciplina) -> bool:
    if disciplina.situacao in (SituacaoDisciplina.DISPENSADO, SituacaoDisciplina.MATRICULADO):
        return False
    return disciplina.media_final is not None


def obter_peso_disciplina(disciplina: Disciplina, criterio: CriterioPonderacao) -> int:
    if criterio == CriterioPonderacao.CREDITOS:
        return int(disciplina.creditos)
    return int(disciplina.carga_horaria)
