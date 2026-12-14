from enum import Enum


class SituacaoDisciplina(str, Enum):
    APROVADO = "APROVADO"
    REPROVADO = "REPROVADO"
    MATRICULADO = "MATRICULADO"
    DISPENSADO = "DISPENSADO"


class CriterioPonderacao(str, Enum):
    CARGA_HORARIA = "carga_horaria"
    CREDITOS = "creditos"


class Classificacao2GQ(str, Enum):
    ACESSIVEL = "acessivel"
    FOCO = "foco"
    FINAL = "final"
    APROVADO_MEDIA = "aprovado_media"
    EM_FINAL = "em_final"
    AGUARDANDO = "aguardando"
