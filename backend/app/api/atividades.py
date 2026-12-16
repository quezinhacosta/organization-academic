from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.atividade import AtividadeComplementar
from app.schemas.atividade import AtividadeComplementarCreate, AtividadeComplementarResponse
from app.services.estudante_service import obter_estudante_atual

router = APIRouter(prefix="/api/atividades", tags=["Atividades Complementares"])


@router.get("", response_model=list[AtividadeComplementarResponse])
def listar_atividades(db: Session = Depends(get_db)) -> list[AtividadeComplementar]:
    estudante = obter_estudante_atual(db)
    if not estudante:
        return []
    return (
        db.query(AtividadeComplementar)
        .filter(AtividadeComplementar.estudante_id == estudante.id)
        .order_by(AtividadeComplementar.id.asc())
        .all()
    )


@router.post("", response_model=AtividadeComplementarResponse, status_code=status.HTTP_201_CREATED)
def criar_atividade(
    payload: AtividadeComplementarCreate,
    db: Session = Depends(get_db),
) -> AtividadeComplementar:
    estudante = obter_estudante_atual(db)
    if not estudante:
        raise HTTPException(
            status_code=400,
            detail="Envie seu histórico escolar ou crie seu perfil antes de adicionar atividades.",
        )
    atividade = AtividadeComplementar(estudante_id=estudante.id, **payload.model_dump())
    db.add(atividade)
    db.commit()
    db.refresh(atividade)
    return atividade


@router.delete("/{atividade_id}", status_code=status.HTTP_204_NO_CONTENT)
def remover_atividade(atividade_id: int, db: Session = Depends(get_db)) -> None:
    estudante = obter_estudante_atual(db)
    if not estudante:
        raise HTTPException(status_code=404, detail="Perfil não encontrado.")
    atividade = (
        db.query(AtividadeComplementar)
        .filter(
            AtividadeComplementar.id == atividade_id,
            AtividadeComplementar.estudante_id == estudante.id,
        )
        .first()
    )
    if not atividade:
        raise HTTPException(status_code=404, detail="Atividade complementar não encontrada.")
    db.delete(atividade)
    db.commit()
