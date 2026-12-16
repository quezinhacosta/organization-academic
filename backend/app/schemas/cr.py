from pydantic import BaseModel, Field

from app.enums import CriterioPonderacao
from app.schemas.inteligencia import InteligenciaAcademica


class EvolucaoSemestre(BaseModel):
    periodo: str
    cr_semestre: float = Field(ge=0.0, le=10.0)
    cr_acumulado: float = Field(ge=0.0, le=10.0)
    carga_horaria_semestre: int = Field(ge=0)
    creditos_semestre: int = Field(ge=0)
    disciplinas_consideradas: int = Field(ge=0)


class ResumoCRResponse(BaseModel):
    criterio: CriterioPonderacao
    cr_geral: float = Field(ge=0.0, le=10.0)
    total_disciplinas_consideradas: int = Field(ge=0)
    carga_horaria_considerada: int = Field(ge=0)
    creditos_considerados: int = Field(ge=0)
    carga_horaria_concluida: int = Field(ge=0)
    carga_horaria_total: int = Field(gt=0)
    creditos_concluidos: int = Field(ge=0)
    creditos_total: int = Field(gt=0)
    percentual_integralizado: float = Field(ge=0.0, le=100.0)
    evolucao_semestres: list[EvolucaoSemestre]
    inteligencia: InteligenciaAcademica
