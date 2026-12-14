from app.enums import SituacaoDisciplina
from app.services.pdf_parser import parsear_texto_historico

TEXTO_HISTORICO_EXEMPLO = """
UNIVERSIDADE CATÓLICA DE PERNAMBUCO
Aluno: Lucas Ferreira Silva
Matrícula: 2024100999-1
Curso: Ciência da Computação
Ingresso: 2024.1

Período 2024.1
INF101 Algoritmos e Programação I 90 6 8,5 96% APROVADO
MAT101 Cálculo I 60 4 7,2 90% APROVADO

2024.2
INF103 Estrutura de Dados I 90 6 9,0 98% APROVADO
HUM102 Inglês Instrumental 30 2 -- -- DISPENSADO
INF201 Programação Orientada a Objetos 90 6 - - CURSANDO
"""


def test_parser_extrai_metadados_e_disciplinas():
    resultado = parsear_texto_historico(TEXTO_HISTORICO_EXEMPLO)
    assert resultado.nome == "Lucas Ferreira Silva"
    assert resultado.matricula == "2024100999-1"
    assert resultado.semestre_ingresso == "2024.1"
    assert len(resultado.disciplinas) == 5

    primeira = resultado.disciplinas[0]
    assert primeira.codigo == "INF101"
    assert primeira.periodo == "2024.1"
    assert primeira.media_final == 8.5
    assert primeira.situacao == SituacaoDisciplina.APROVADO

    dispensada = resultado.disciplinas[3]
    assert dispensada.media_final is None
    assert dispensada.situacao == SituacaoDisciplina.DISPENSADO

    cursando = resultado.disciplinas[4]
    assert cursando.periodo == "2024.2"
    assert cursando.situacao == SituacaoDisciplina.MATRICULADO
