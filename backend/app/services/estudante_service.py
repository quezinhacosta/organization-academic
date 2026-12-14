from sqlalchemy.orm import Session

from app.models.estudante import Estudante


def obter_estudante_atual(db: Session) -> Estudante | None:
    """Retorna o estudante cadastrado no banco local, sem inserir dados ficticios."""
    return db.query(Estudante).order_by(Estudante.id.asc()).first()
