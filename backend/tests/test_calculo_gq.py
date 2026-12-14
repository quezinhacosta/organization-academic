from app.enums import Classificacao2GQ
from app.services.calculo_gq import (
    calcular_2gq_minimo,
    calcular_media_ponderada,
    calcular_prova_final_necessaria,
    simular_notas,
)


def test_media_ponderada_oficial_unicap():
    assert calcular_media_ponderada(7.0, 7.0) == 7.0
    assert calcular_media_ponderada(8.0, 6.0) == 6.8
    assert calcular_media_ponderada(5.0, 9.0) == 7.4


def test_2gq_minimo_meta_acessivel():
    assert calcular_2gq_minimo(7.0) == 7.0
    res = simular_notas(8.5, None)
    assert res.classificacao == Classificacao2GQ.ACESSIVEL
    assert res.nota_2gq_minima == 6.0
    assert res.rotulo_status == "Meta acessível"


def test_2gq_minimo_exige_foco():
    res = simular_notas(5.0, None)
    assert res.classificacao == Classificacao2GQ.FOCO
    assert res.nota_2gq_minima == 8.33
    assert res.rotulo_status == "Exige foco no 2GQ"


def test_2gq_minimo_prova_final_necessaria():
    res = simular_notas(2.0, None)
    assert res.classificacao == Classificacao2GQ.FINAL
    assert res.nota_2gq_minima == 10.33
    assert res.nota_final_necessaria == 3.2


def test_simulacao_com_ambas_notas_aprovado_e_final():
    aprovado = simular_notas(7.0, 7.5)
    assert aprovado.classificacao == Classificacao2GQ.APROVADO_MEDIA
    assert aprovado.media_parcial == 7.3
    assert aprovado.rotulo_status == "Aprovado por Média"

    em_final = simular_notas(5.0, 6.0)
    assert em_final.classificacao == Classificacao2GQ.EM_FINAL
    assert em_final.media_parcial == 5.6
    assert em_final.nota_final_necessaria == calcular_prova_final_necessaria(5.6)
    assert em_final.rotulo_status == "Em Final"
