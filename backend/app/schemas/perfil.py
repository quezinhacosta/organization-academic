from datetime import date
from pydantic import BaseModel, ConfigDict, Field


class MapeamentoTemporal(BaseModel):
    data_atual: date
    ano_atual: int
    semestre_atual: int
    periodo_letivo_atual: str
    semestre_ingresso: str
    semestres_concluidos: int
    semestre_em_curso: int
    resumo_periodo: str


class PerfilEstudanteUpdate(BaseModel):
    nome: str | None = Field(default=None, min_length=1, max_length=160)
    matricula: str | None = Field(default=None, min_length=1, max_length=40)
    curso: str | None = Field(default=None, min_length=1, max_length=160)
    instituicao: str | None = Field(default=None, min_length=1, max_length=160)
    semestre_ingresso: str | None = Field(default=None, pattern=r"^\d{4}\.[12]$")
    carga_horaria_total: int | None = Field(default=None, gt=0, le=10000)
    creditos_total: int | None = Field(default=None, gt=0, le=600)


class PerfilEstudanteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    matricula: str
    curso: str
    instituicao: str
    semestre_ingresso: str
    carga_horaria_total: int
    creditos_total: int
    fonte_dados: str
    temporal: MapeamentoTemporal
    carga_horaria_concluida: int = Field(ge=0)
    carga_horaria_extracurricular: int = Field(default=0, ge=0)
    creditos_concluidos: int = Field(ge=0)
    percentual_integralizado: float = Field(ge=0.0, le=100.0)
    total_disciplinas: int = Field(ge=0)
    total_atividades: int = Field(default=0, ge=0)
