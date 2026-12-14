from app.enums import CriterioPonderacao, SituacaoDisciplina
from app.models.disciplina import Disciplina
from app.services.calculo_cr import calcular_cr_ponderado, gerar_resumo_cr


def _criar_disciplina(
    codigo: str,
    periodo: str,
    ch: int,
    creditos: int,
    media: float | None,
    situacao: SituacaoDisciplina,
) -> Disciplina:
    return Disciplina(
        estudante_id=1,
        codigo=codigo,
        nome=f"Disciplina {codigo}",
        periodo=periodo,
        carga_horaria=ch,
        creditos=creditos,
        media_final=media,
        situacao=situacao,
    )


def test_cr_ponderado_por_carga_horaria_ignora_dispensadas_e_matriculadas():
    disciplinas = [
        _criar_disciplina("CC101", "2024.1", 60, 4, 8.0, SituacaoDisciplina.APROVADO),
        _criar_disciplina("CC102", "2024.1", 30, 2, 10.0, SituacaoDisciplina.APROVADO),
        _criar_disciplina("CC103", "2024.1", 60, 4, 9.0, SituacaoDisciplina.DISPENSADO),
        _criar_disciplina("CC104", "2024.2", 60, 4, None, SituacaoDisciplina.MATRICULADO),
    ]
    cr, qtd, ch, cred = calcular_cr_ponderado(disciplinas, CriterioPonderacao.CARGA_HORARIA)
    assert cr == round((8.0 * 60 + 10.0 * 30) / 90, 2)
    assert qtd == 2
    assert ch == 90
    assert cred == 6


def test_cr_ponderado_por_creditos():
    disciplinas = [
        _criar_disciplina("CC101", "2024.1", 60, 4, 7.0, SituacaoDisciplina.APROVADO),
        _criar_disciplina("CC102", "2024.1", 90, 2, 10.0, SituacaoDisciplina.APROVADO),
    ]
    cr, qtd, _, cred = calcular_cr_ponderado(disciplinas, CriterioPonderacao.CREDITOS)
    assert cr == round((7.0 * 4 + 10.0 * 2) / 6, 2)
    assert qtd == 2
    assert cred == 6


def test_gerar_resumo_cr_evolucao_semestral_e_integralizacao():
    disciplinas = [
        _criar_disciplina("CC101", "2024.1", 60, 4, 8.0, SituacaoDisciplina.APROVADO),
        _criar_disciplina("CC102", "2024.2", 60, 4, 9.0, SituacaoDisciplina.APROVADO),
        _criar_disciplina("CC103", "2024.2", 60, 4, None, SituacaoDisciplina.DISPENSADO),
    ]
    resumo = gerar_resumo_cr(disciplinas, carga_horaria_total=360, creditos_total=24)
    assert resumo.cr_geral == 8.5
    assert resumo.carga_horaria_concluida == 180
    assert resumo.percentual_integralizado == 50.0
    assert len(resumo.evolucao_semestres) == 2
    assert resumo.evolucao_semestres[0].cr_semestre == 8.0
    assert resumo.evolucao_semestres[0].cr_acumulado == 8.0
    assert resumo.evolucao_semestres[1].cr_semestre == 9.0
    assert resumo.evolucao_semestres[1].cr_acumulado == 8.5
