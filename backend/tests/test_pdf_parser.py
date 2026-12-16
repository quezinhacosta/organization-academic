from app.enums import SituacaoDisciplina
from app.services.pdf_parser import _parsear_tabelas, parsear_texto_historico

TEXTO_HISTORICO_EXEMPLO = """
UNIVERSIDADE FEDERAL DE EXEMPLO
Aluno: Lucas Ferreira Silva Matrícula: 2024100999-1
Curso: Ciência da Computação
Ano/Semestre de Ingresso: 2024/1
Carga Horária Exigida: 3120h

Período Letivo: 2024/1 — Semestre Regular — Turno Noite
INF101 Algoritmos e Programação I 90 6 8,5 96% APR
MAT101 Cálculo I 60 4 10 90% APROVADO POR MÉDIA

Emitido em 2026.2

2024.2
INF103 Estrutura de Dados I 90 6 9 98% APROVADO
HUM102 Inglês Instrumental 30 2 0,0 -- DISP
INF201 Programação Orientada a Objetos 90 6 - - EM CURSO
"""


def test_parser_extrai_metadados_abreviacoes_e_ch_total():
    resultado = parsear_texto_historico(TEXTO_HISTORICO_EXEMPLO)
    assert resultado.nome == "Lucas Ferreira Silva"
    assert resultado.matricula == "2024100999-1"
    assert resultado.semestre_ingresso == "2024.1"
    assert resultado.carga_horaria_total == 3120
    assert len(resultado.disciplinas) == 5

    por_codigo = {d.codigo: d for d in resultado.disciplinas}
    assert por_codigo["INF101"].periodo == "2024.1"
    assert por_codigo["INF101"].situacao == SituacaoDisciplina.APROVADO
    assert por_codigo["MAT101"].media_final == 10.0

    # Rodape "Emitido em 2026.2" nao pode sequestrar o periodo
    assert por_codigo["INF103"].periodo == "2024.2"
    assert por_codigo["HUM102"].situacao == SituacaoDisciplina.DISPENSADO
    assert por_codigo["HUM102"].media_final is None
    assert por_codigo["INF201"].situacao == SituacaoDisciplina.MATRICULADO


def test_parser_prefere_registro_mais_completo_na_deduplicacao():
    texto = """
    Aluno: Teste
    Matrícula: 2024001
    2024.1
    INF101 Algoritmos 90 6 -- -- APR
    INF101 Algoritmos e Programação 90 6 8,5 95% APROVADO
    """
    resultado = parsear_texto_historico(texto)
    assert len(resultado.disciplinas) == 1
    assert resultado.disciplinas[0].media_final == 8.5
    assert resultado.disciplinas[0].frequencia == 95.0


def test_parser_tabelas_dinamicas_com_ordem_invertida():
    tabelas = [
        [
            ["Período", "Situação", "Média", "C.H.", "Componente Curricular", "Código"],
            ["2025/1", "APROVADO", "8,7", "60", "Banco de Dados I", "INF205"],
            ["2025/1", "RF", "4,2", "60", "Cálculo Numérico", "INF209"],
            ["2025/2", "MATR", "-", "90", "Inteligência Artificial", "INF302"],
        ]
    ]
    mapa, ignoradas = _parsear_tabelas(tabelas, "2024.1")
    assert ignoradas == 0
    assert len(mapa) == 3
    bd = mapa[("INF205", "2025.1")]
    assert bd.media_final == 8.7
    assert bd.situacao == SituacaoDisciplina.APROVADO
    calc = mapa[("INF209", "2025.1")]
    assert calc.situacao == SituacaoDisciplina.REPROVADO
    ia = mapa[("INF302", "2025.2")]
    assert ia.situacao == SituacaoDisciplina.MATRICULADO


def test_parser_nome_em_linha_isolada_e_sem_falso_positivo():
    texto = """
    Nome da Disciplina: não deve capturar
    Nome: Quezia Almeida
    Data de Nascimento: 01/01/2003
    Curso: Ciência da Computação
    Naturalidade: Recife - PE
    Ingresso: 1º/2024
    """
    resultado = parsear_texto_historico(texto)
    assert resultado.nome == "Quezia Almeida"
    assert resultado.curso == "Ciência da Computação"
    assert resultado.semestre_ingresso == "2024.1"


def test_parser_nome_na_linha_seguinte_e_em_tabela():
    from app.services.pdf_parser import extrair_metadados_texto

    texto = """
    ALUNO(A)
    Quezia Almeida
    MATRÍCULA
    2024100555-2
    """
    meta, faltantes = extrair_metadados_texto(texto)
    assert meta["nome"] == "Quezia Almeida"
    assert meta["matricula"] == "2024100555-2"
    assert "nome" not in faltantes

    tabelas = [[["Aluno(a):", "Rafael Costa", "Matrícula:", "2023100111-0"]]]
    meta_tab, _ = extrair_metadados_texto("", tabelas=tabelas)
    assert meta_tab["nome"] == "Rafael Costa"
    assert meta_tab["matricula"] == "2023100111-0"


def test_parser_bloco_multilinha_e_atividades_complementares():
    texto_real = """
    UNIVERSIDADE FEDERAL DE EXEMPLO - UFE
    Nome: ESTUDANTE EXEMPLO SILVA Data Nasc.: 20/11/2003
    Doc. Identidade: 11040554 SDS-PE CPF: 000.000.000-00 Matrícula: 00000851976
    Curso: CIÊNCIA DA COMPUTAÇÃO EMEC: 968
    Data de Ingresso: 15/02/2024 Situação Atual: Apto para Matrícula
    Disciplinas
    Período Disciplina Nota/Conceito Situação
    2024.1 INF1910 - ELEMENTOS DA DIFERENCIACAO COMPUTACIONAL 9,1 Aprovado - Cursado
    Docentes Titulação
    PROFESSOR A Doutorado
    Carga Horária Etiqueta
    60 -
    2024.2 INF0120 - ROBOTICA INCLUSIVA 8,5 Aprovado - Cursado
    Docentes Titulação
    PROFESSOR B Doutorado
    Carga Horária Etiqueta
    120 -
    Atividades Complementares
    Tipo Descrição Dt. Início Dt.Fim
    MINICURSOS 4 - BORA APRENDER A PROGRAMAR? 30/05/2024 30/05/2024
    Docente(s) Responsável(eis) Validação Titulação
    DOCENTE C Doutorado
    Carga Horária Etiqueta
    2 -
    SEMINARIOS, CONGRESSOS E
    SIMILARES
    5 - VI SEMINARIO DIVULGACAO CIENTIFICA 24/06/2024 28/06/2024
    Carga Horária Etiqueta
    10 -
    ENADE
    Não Habilitado Ingressante 2024
    Carga Horária Total Curso: 3230 horas
    """
    res = parsear_texto_historico(texto_real)
    assert res.nome == "ESTUDANTE EXEMPLO SILVA"
    assert res.matricula == "00000851976"
    assert res.curso == "CIÊNCIA DA COMPUTAÇÃO"
    assert res.semestre_ingresso == "2024.1"
    assert res.carga_horaria_total == 3230

    assert len(res.disciplinas) == 2
    assert res.disciplinas[0].codigo == "INF1910"
    assert res.disciplinas[0].carga_horaria == 60
    assert res.disciplinas[0].media_final == 9.1
    assert res.disciplinas[1].codigo == "INF0120"
    assert res.disciplinas[1].carga_horaria == 120

    assert len(res.atividades_complementares) == 2
    assert res.atividades_complementares[0].tipo == "MINICURSOS"
    assert res.atividades_complementares[0].carga_horaria == 2
    assert res.atividades_complementares[1].tipo == "SEMINARIOS, CONGRESSOS E SIMILARES"
    assert res.atividades_complementares[1].carga_horaria == 10
