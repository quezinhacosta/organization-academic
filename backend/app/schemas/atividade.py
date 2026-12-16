from pydantic import BaseModel, ConfigDict, Field


class AtividadeComplementarCreate(BaseModel):
    tipo: str = Field(..., min_length=1, max_length=120)
    descricao: str = Field(..., min_length=1, max_length=250)
    data_inicio: str | None = Field(default=None, max_length=20)
    data_fim: str | None = Field(default=None, max_length=20)
    carga_horaria: int = Field(..., gt=0, le=1000)


class AtividadeComplementarResponse(AtividadeComplementarCreate):
    model_config = ConfigDict(from_attributes=True)

    id: int
    estudante_id: int
