from sqlalchemy import Enum, Float, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.enums import SituacaoDisciplina


class Disciplina(Base):
    __tablename__ = "disciplinas"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    estudante_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("estudantes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    codigo: Mapped[str] = mapped_column(String(24), nullable=False, index=True)
    nome: Mapped[str] = mapped_column(String(200), nullable=False)
    periodo: Mapped[str] = mapped_column(String(12), nullable=False, index=True)
    periodo_curso: Mapped[int | None] = mapped_column(Integer, nullable=True)
    carga_horaria: Mapped[int] = mapped_column(Integer, nullable=False)
    creditos: Mapped[int] = mapped_column(Integer, nullable=False)
    media_final: Mapped[float | None] = mapped_column(Float, nullable=True)
    nota_1gq: Mapped[float | None] = mapped_column(Float, nullable=True)
    nota_2gq: Mapped[float | None] = mapped_column(Float, nullable=True)
    frequencia: Mapped[float | None] = mapped_column(Float, nullable=True)
    situacao: Mapped[SituacaoDisciplina] = mapped_column(
        Enum(SituacaoDisciplina), nullable=False, default=SituacaoDisciplina.MATRICULADO
    )

    estudante: Mapped["Estudante"] = relationship("Estudante", back_populates="disciplinas")
