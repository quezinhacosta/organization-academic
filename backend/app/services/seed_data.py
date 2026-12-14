from app.config import (
    DEFAULT_CARGA_HORARIA_TOTAL,
    DEFAULT_CREDITOS_TOTAL,
    DEFAULT_CURSO,
    DEFAULT_INSTITUICAO,
)
from app.enums import SituacaoDisciplina

SEED_ESTUDANTE = {
    "nome": "Mariana Alencar Cavalcanti",
    "matricula": "2023204198-0",
    "curso": DEFAULT_CURSO,
    "instituicao": DEFAULT_INSTITUICAO,
    "semestre_ingresso": "2023.2",
    "carga_horaria_total": DEFAULT_CARGA_HORARIA_TOTAL,
    "creditos_total": DEFAULT_CREDITOS_TOTAL,
    "fonte_dados": "seed",
}

SEED_DISCIPLINAS = [
    # 1º Período (2023.2)
    {"codigo": "INF101", "nome": "Algoritmos e Programação I", "periodo": "2023.2", "periodo_curso": 1, "carga_horaria": 90, "creditos": 6, "media_final": 8.4, "frequencia": 96.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "MAT101", "nome": "Cálculo Diferencial e Integral I", "periodo": "2023.2", "periodo_curso": 1, "carga_horaria": 90, "creditos": 6, "media_final": 7.1, "frequencia": 92.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "MAT102", "nome": "Geometria Analítica e Álgebra Linear", "periodo": "2023.2", "periodo_curso": 1, "carga_horaria": 60, "creditos": 4, "media_final": 7.6, "frequencia": 95.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF102", "nome": "Fundamentos de Computação", "periodo": "2023.2", "periodo_curso": 1, "carga_horaria": 60, "creditos": 4, "media_final": 8.9, "frequencia": 98.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "HUM101", "nome": "Lógica e Argumentação", "periodo": "2023.2", "periodo_curso": 1, "carga_horaria": 30, "creditos": 2, "media_final": 9.0, "frequencia": 100.0, "situacao": SituacaoDisciplina.APROVADO},

    # 2º Período (2024.1)
    {"codigo": "INF103", "nome": "Estrutura de Dados I", "periodo": "2024.1", "periodo_curso": 2, "carga_horaria": 90, "creditos": 6, "media_final": 8.2, "frequencia": 94.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "MAT103", "nome": "Cálculo Diferencial e Integral II", "periodo": "2024.1", "periodo_curso": 2, "carga_horaria": 60, "creditos": 4, "media_final": 6.8, "frequencia": 88.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "MAT104", "nome": "Matemática Discreta", "periodo": "2024.1", "periodo_curso": 2, "carga_horaria": 60, "creditos": 4, "media_final": 7.9, "frequencia": 93.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF104", "nome": "Arquitetura de Computadores I", "periodo": "2024.1", "periodo_curso": 2, "carga_horaria": 60, "creditos": 4, "media_final": 8.0, "frequencia": 95.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "HUM102", "nome": "Inglês Instrumental", "periodo": "2024.1", "periodo_curso": 2, "carga_horaria": 30, "creditos": 2, "media_final": None, "frequencia": None, "situacao": SituacaoDisciplina.DISPENSADO},

    # 3º Período (2024.2)
    {"codigo": "INF201", "nome": "Programação Orientada a Objetos", "periodo": "2024.2", "periodo_curso": 3, "carga_horaria": 90, "creditos": 6, "media_final": 9.1, "frequencia": 97.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF202", "nome": "Estrutura de Dados II e Grafos", "periodo": "2024.2", "periodo_curso": 3, "carga_horaria": 60, "creditos": 4, "media_final": 8.5, "frequencia": 95.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "EST201", "nome": "Probabilidade e Estatística", "periodo": "2024.2", "periodo_curso": 3, "carga_horaria": 60, "creditos": 4, "media_final": 7.4, "frequencia": 90.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF203", "nome": "Sistemas Operacionais", "periodo": "2024.2", "periodo_curso": 3, "carga_horaria": 60, "creditos": 4, "media_final": 7.8, "frequencia": 94.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF204", "nome": "Circuitos Digitais", "periodo": "2024.2", "periodo_curso": 3, "carga_horaria": 60, "creditos": 4, "media_final": 8.3, "frequencia": 96.0, "situacao": SituacaoDisciplina.APROVADO},

    # 4º Período (2025.1)
    {"codigo": "INF205", "nome": "Banco de Dados I", "periodo": "2025.1", "periodo_curso": 4, "carga_horaria": 90, "creditos": 6, "media_final": 8.8, "frequencia": 98.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF206", "nome": "Engenharia de Software I", "periodo": "2025.1", "periodo_curso": 4, "carga_horaria": 60, "creditos": 4, "media_final": 9.2, "frequencia": 96.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF207", "nome": "Redes de Computadores I", "periodo": "2025.1", "periodo_curso": 4, "carga_horaria": 60, "creditos": 4, "media_final": 7.9, "frequencia": 92.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF208", "nome": "Teoria da Computação", "periodo": "2025.1", "periodo_curso": 4, "carga_horaria": 60, "creditos": 4, "media_final": 7.5, "frequencia": 91.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF209", "nome": "Cálculo Numérico", "periodo": "2025.1", "periodo_curso": 4, "carga_horaria": 60, "creditos": 4, "media_final": 4.8, "frequencia": 79.0, "situacao": SituacaoDisciplina.REPROVADO},

    # 5º Período (2025.2)
    {"codigo": "INF301", "nome": "Projeto e Análise de Algoritmos", "periodo": "2025.2", "periodo_curso": 5, "carga_horaria": 60, "creditos": 4, "media_final": 8.6, "frequencia": 95.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF302", "nome": "Inteligência Artificial", "periodo": "2025.2", "periodo_curso": 5, "carga_horaria": 90, "creditos": 6, "media_final": 9.3, "frequencia": 99.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF303", "nome": "Desenvolvimento Web Full-Stack", "periodo": "2025.2", "periodo_curso": 5, "carga_horaria": 60, "creditos": 4, "media_final": 9.5, "frequencia": 100.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF304", "nome": "Banco de Dados II", "periodo": "2025.2", "periodo_curso": 5, "carga_horaria": 60, "creditos": 4, "media_final": 8.7, "frequencia": 96.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF209R", "nome": "Cálculo Numérico", "periodo": "2025.2", "periodo_curso": 5, "carga_horaria": 60, "creditos": 4, "media_final": 7.7, "frequencia": 93.0, "situacao": SituacaoDisciplina.APROVADO},

    # 6º Período (2026.1)
    {"codigo": "INF305", "nome": "Compiladores", "periodo": "2026.1", "periodo_curso": 6, "carga_horaria": 60, "creditos": 4, "media_final": 8.1, "frequencia": 94.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF306", "nome": "Aprendizagem de Máquina", "periodo": "2026.1", "periodo_curso": 6, "carga_horaria": 90, "creditos": 6, "media_final": 9.4, "frequencia": 98.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF307", "nome": "Sistemas Distribuídos", "periodo": "2026.1", "periodo_curso": 6, "carga_horaria": 60, "creditos": 4, "media_final": 8.8, "frequencia": 97.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "INF308", "nome": "Interação Humano-Computador", "periodo": "2026.1", "periodo_curso": 6, "carga_horaria": 60, "creditos": 4, "media_final": 9.6, "frequencia": 100.0, "situacao": SituacaoDisciplina.APROVADO},
    {"codigo": "HUM301", "nome": "Ética e Computação", "periodo": "2026.1", "periodo_curso": 6, "carga_horaria": 30, "creditos": 2, "media_final": 9.2, "frequencia": 97.0, "situacao": SituacaoDisciplina.APROVADO},

    # 7º Período Atual (2026.2) — Disciplinas Matriculadas para o Simulador 1GQ/2GQ
    {"codigo": "INF401", "nome": "Computação Gráfica e Visão", "periodo": "2026.2", "periodo_curso": 7, "carga_horaria": 60, "creditos": 4, "media_final": None, "nota_1gq": 8.2, "nota_2gq": None, "frequencia": 95.0, "situacao": SituacaoDisciplina.MATRICULADO},
    {"codigo": "INF402", "nome": "Segurança da Informação", "periodo": "2026.2", "periodo_curso": 7, "carga_horaria": 60, "creditos": 4, "media_final": None, "nota_1gq": 5.4, "nota_2gq": None, "frequencia": 92.0, "situacao": SituacaoDisciplina.MATRICULADO},
    {"codigo": "INF403", "nome": "Processamento de Linguagem Natural", "periodo": "2026.2", "periodo_curso": 7, "carga_horaria": 60, "creditos": 4, "media_final": None, "nota_1gq": 2.2, "nota_2gq": None, "frequencia": 89.0, "situacao": SituacaoDisciplina.MATRICULADO},
    {"codigo": "INF404", "nome": "Trabalho de Conclusão de Curso I", "periodo": "2026.2", "periodo_curso": 7, "carga_horaria": 90, "creditos": 6, "media_final": None, "nota_1gq": 8.8, "nota_2gq": 9.2, "frequencia": 100.0, "situacao": SituacaoDisciplina.MATRICULADO},
    {"codigo": "INF405", "nome": "Tópicos Especiais em Engenharia de Dados", "periodo": "2026.2", "periodo_curso": 7, "carga_horaria": 60, "creditos": 4, "media_final": None, "nota_1gq": None, "nota_2gq": None, "frequencia": 94.0, "situacao": SituacaoDisciplina.MATRICULADO},
]
