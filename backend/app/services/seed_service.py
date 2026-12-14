from sqlalchemy.orm import Session

from app.models.disciplina import Disciplina
from app.models.estudante import Estudante
from app.services.seed_data import SEED_DISCIPLINAS, SEED_ESTUDANTE


def obter_ou_criar_estudante_padrao(db: Session) -> Estudante:
    estudante = db.query(Estudante).order_by(Estudante.id.asc()).first()
    if estudante:
        return estudante
    return carregar_seed_academico(db)


def carregar_seed_academico(db: Session, substituir: bool = False) -> Estudante:
    if substituir:
        db.query(Disciplina).delete()
        db.query(Estudante).delete()
        db.commit()

    estudante = Estudante(**SEED_ESTUDANTE)
    db.add(estudante)
    db.flush()

    for item in SEED_DISCIPLINAS:
        db.add(Disciplina(estudante_id=estudante.id, **item))

    db.commit()
    db.refresh(estudante)
    return estudante
