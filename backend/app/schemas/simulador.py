from pydantic import BaseModel, Field

from app.enums import Classificacao2GQ


class SimulacaoNotaInput(BaseModel):
    nota_1gq: float | None = Field(default=None, ge=0.0, le=10.0)
    nota_2gq: float | None = Field(default=None, ge=0.0, le=10.0)


class SimulacaoNotaResponse(BaseModel):
    disciplina_id: int | None = None
    codigo: str | None = None
    nome: str | None = None
    nota_1gq: float | None = None
    nota_2gq: float | None = None
    media_parcial: float | None = None
    nota_2gq_minima: float | None = None
    nota_final_necessaria: float | None = None
    classificacao: Classificacao2GQ
    rotulo_status: str
    mensagem: str


class DisciplinaAtualSimulada(BaseModel):
    id: int
    codigo: str
    nome: str
    periodo: str
    carga_horaria: int
    creditos: int
    nota_1gq: float | None = None
    nota_2gq: float | None = None
    simulacao: SimulacaoNotaResponse
