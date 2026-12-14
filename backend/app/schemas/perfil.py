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
    creditos_concluidos: int = Field(ge=0)
    percentual_integralizado: float = Field(ge=0.0, le=100.0)
    total_disciplinas: int = Field(ge=0)
