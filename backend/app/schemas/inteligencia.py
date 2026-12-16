from pydantic import BaseModel, Field


class CenarioProjecao(BaseModel):
    rotulo: str
    media_futura: float = Field(ge=0.0, le=10.0)
    cr_projetado: float = Field(ge=0.0, le=10.0)


class InteligenciaAcademica(BaseModel):
    faixa_desempenho: str
    rotulo_situacao: str
    resumo_situacao: str
    semestres_cursados: int = Field(ge=0)
    ultimo_periodo_cursado: str | None = None
    periodo_em_curso: str | None = None
    disciplinas_em_curso: int = Field(ge=0)
    reprovacoes_pendentes: int = Field(ge=0)
    meta_cr: float = Field(default=8.0, ge=0.0, le=10.0)
    media_necessaria_meta: float | None = None
    cr_maximo_possivel: float = Field(ge=0.0, le=10.0)
    meta_alcancavel: bool = True
    carga_horaria_restante: int = Field(ge=0)
    cenarios: list[CenarioProjecao]
    recomendacoes: list[str]
