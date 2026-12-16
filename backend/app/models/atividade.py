from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class AtividadeComplementar(Base):
    __tablename__ = "atividades_complementares"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    estudante_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("estudantes.id", ondelete="CASCADE"), nullable=False, index=True
    )
    tipo: Mapped[str] = mapped_column(String(120), nullable=False)
    descricao: Mapped[str] = mapped_column(String(250), nullable=False)
    data_inicio: Mapped[str | None] = mapped_column(String(20), nullable=True)
    data_fim: Mapped[str | None] = mapped_column(String(20), nullable=True)
    carga_horaria: Mapped[int] = mapped_column(Integer, nullable=False)

    estudante: Mapped["Estudante"] = relationship(
        "Estudante", back_populates="atividades_complementares"
    )
