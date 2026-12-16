from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.config import (
    DEFAULT_CARGA_HORARIA_TOTAL,
    DEFAULT_CREDITOS_TOTAL,
    DEFAULT_CURSO,
    DEFAULT_INSTITUICAO,
)
from app.database import Base


class Estudante(Base):
    __tablename__ = "estudantes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    nome: Mapped[str] = mapped_column(String(160), nullable=False)
    matricula: Mapped[str] = mapped_column(String(40), unique=True, nullable=False, index=True)
    curso: Mapped[str] = mapped_column(String(160), nullable=False, default=DEFAULT_CURSO)
    instituicao: Mapped[str] = mapped_column(String(160), nullable=False, default=DEFAULT_INSTITUICAO)
    semestre_ingresso: Mapped[str] = mapped_column(String(10), nullable=False)
    carga_horaria_total: Mapped[int] = mapped_column(
        Integer, nullable=False, default=DEFAULT_CARGA_HORARIA_TOTAL
    )
    creditos_total: Mapped[int] = mapped_column(
        Integer, nullable=False, default=DEFAULT_CREDITOS_TOTAL
    )
    fonte_dados: Mapped[str] = mapped_column(String(40), nullable=False, default="seed")

    disciplinas: Mapped[list["Disciplina"]] = relationship(
        "Disciplina",
        back_populates="estudante",
        cascade="all, delete-orphan",
    )
    atividades_complementares: Mapped[list["AtividadeComplementar"]] = relationship(
        "AtividadeComplementar",
        back_populates="estudante",
        cascade="all, delete-orphan",
    )
