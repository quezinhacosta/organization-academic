from datetime import date

import pytest

from app.services.temporal import (
    calcular_diferenca_semestres,
    determinar_semestre_atual,
    mapear_contexto_temporal,
    parse_semestre,
)


def test_parse_semestre_valido_e_invalido():
    assert parse_semestre("2023.1") == (2023, 1)
    assert parse_semestre("2026.2") == (2026, 2)
    with pytest.raises(ValueError):
        parse_semestre("2026.3")


def test_determinar_semestre_atual():
    assert determinar_semestre_atual(date(2026, 3, 15)) == (2026, 1)
    assert determinar_semestre_atual(date(2026, 12, 14)) == (2026, 2)


def test_mapear_contexto_temporal_2026_2():
    contexto = mapear_contexto_temporal("2023.2", referencia=date(2026, 12, 14))
    assert contexto.periodo_letivo_atual == "2026.2"
    assert contexto.semestres_concluidos == 6
    assert contexto.semestre_em_curso == 7
    assert "6º Semestre concluído" in contexto.resumo_periodo
    assert "7º Semestre em curso" in contexto.resumo_periodo


def test_calcular_diferenca_semestres_sem_negativo():
    assert calcular_diferenca_semestres("2027.1", "2026.2") == 0
