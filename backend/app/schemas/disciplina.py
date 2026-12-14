from pydantic import BaseModel, ConfigDict, Field

from app.enums import SituacaoDisciplina


class DisciplinaBase(BaseModel):
    codigo: str = Field(..., min_length=2, max_length=24)
    nome: str = Field(..., min_length=2, max_length=200)
    periodo: str = Field(..., pattern=r"^\d{4}\.[12]$")
    periodo_curso: int | None = Field(default=None, ge=1, le=20)
    carga_horaria: int = Field(..., gt=0, le=300)
    creditos: int = Field(..., ge=0, le=20)
    media_final: float | None = Field(default=None, ge=0.0, le=10.0)
    nota_1gq: float | None = Field(default=None, ge=0.0, le=10.0)
    nota_2gq: float | None = Field(default=None, ge=0.0, le=10.0)
    frequencia: float | None = Field(default=None, ge=0.0, le=100.0)
    situacao: SituacaoDisciplina = SituacaoDisciplina.MATRICULADO


class DisciplinaCreate(DisciplinaBase):
    pass


class DisciplinaUpdate(BaseModel):
    codigo: str | None = Field(default=None, min_length=2, max_length=24)
    nome: str | None = Field(default=None, min_length=2, max_length=200)
    periodo: str | None = Field(default=None, pattern=r"^\d{4}\.[12]$")
    periodo_curso: int | None = Field(default=None, ge=1, le=20)
    carga_horaria: int | None = Field(default=None, gt=0, le=300)
    creditos: int | None = Field(default=None, ge=0, le=20)
    media_final: float | None = Field(default=None, ge=0.0, le=10.0)
    nota_1gq: float | None = Field(default=None, ge=0.0, le=10.0)
    nota_2gq: float | None = Field(default=None, ge=0.0, le=10.0)
    frequencia: float | None = Field(default=None, ge=0.0, le=100.0)
    situacao: SituacaoDisciplina | None = None


class DisciplinaResponse(DisciplinaBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    estudante_id: int
