from app.enums import CriterioPonderacao, SituacaoDisciplina
from app.models.disciplina import Disciplina
from app.services.calculo_cr import gerar_resumo_cr


def _disc(codigo: str, periodo: str, ch: int, media: float | None, situacao: SituacaoDisciplina) -> Disciplina:
    return Disciplina(
        estudante_id=1,
        codigo=codigo,
        nome=f"Disciplina {codigo}",
        periodo=periodo,
        carga_horaria=ch,
        creditos=max(1, ch // 15),
        media_final=media,
        situacao=situacao,
    )


def test_inteligencia_excelencia_acima_de_8():
    disciplinas = [
        _disc("INF101", "2024.1", 60, 8.5, SituacaoDisciplina.APROVADO),
        _disc("INF102", "2024.2", 60, 8.3, SituacaoDisciplina.APROVADO),
    ]
    resumo = gerar_resumo_cr(
        disciplinas=disciplinas,
        carga_horaria_total=240,
        creditos_total=16,
        criterio=CriterioPonderacao.CARGA_HORARIA,
    )
    intel = resumo.inteligencia
    assert intel.faixa_desempenho == "excelencia"
    assert intel.semestres_cursados == 2
    assert intel.ultimo_periodo_cursado == "2024.2"
    assert intel.meta_alcancavel is True
    assert intel.media_necessaria_meta == 7.6
    assert intel.cr_maximo_possivel == 9.2
    assert len(intel.cenarios) == 3


def test_inteligencia_abaixo_de_8_com_reprovacao_pendente():
    disciplinas = [
        _disc("INF101", "2024.1", 60, 7.0, SituacaoDisciplina.APROVADO),
        _disc("MAT101", "2024.1", 60, 4.0, SituacaoDisciplina.REPROVADO),
        _disc("INF201", "2025.1", 60, None, SituacaoDisciplina.MATRICULADO),
    ]
    resumo = gerar_resumo_cr(
        disciplinas=disciplinas,
        carga_horaria_total=240,
        creditos_total=16,
    )
    intel = resumo.inteligencia
    assert intel.faixa_desempenho == "atencao"
    assert intel.reprovacoes_pendentes == 1
    assert intel.disciplinas_em_curso == 1
    assert intel.periodo_em_curso == "2025.1"
    assert any("reprovada" in r.lower() for r in intel.recomendacoes)
