from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.database import get_db
from app.enums import SituacaoDisciplina
from app.models.disciplina import Disciplina
from app.schemas.disciplina import DisciplinaCreate, DisciplinaResponse, DisciplinaUpdate
from app.services.calculo_gq import calcular_media_ponderada
from app.services.estudante_service import obter_estudante_atual

router = APIRouter(prefix="/api/disciplinas", tags=["Disciplinas"])


@router.get("", response_model=list[DisciplinaResponse])
def listar_disciplinas(
    periodo: str | None = Query(default=None),
    situacao: SituacaoDisciplina | None = Query(default=None),
    busca: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[Disciplina]:
    estudante = obter_estudante_atual(db)
    if not estudante:
        return []
    query = db.query(Disciplina).filter(Disciplina.estudante_id == estudante.id)

    if periodo:
        query = query.filter(Disciplina.periodo == periodo)
    if situacao:
        query = query.filter(Disciplina.situacao == situacao)
    if busca:
        termo = f"%{busca.strip()}%"
        query = query.filter(
            or_(Disciplina.codigo.ilike(termo), Disciplina.nome.ilike(termo))
        )

    return query.order_by(Disciplina.periodo.asc(), Disciplina.codigo.asc()).all()


@router.post("", response_model=DisciplinaResponse, status_code=status.HTTP_201_CREATED)
def criar_disciplina(
    payload: DisciplinaCreate,
    db: Session = Depends(get_db),
) -> Disciplina:
    estudante = obter_estudante_atual(db)
    if not estudante:
        raise HTTPException(
            status_code=400,
            detail="Envie seu histórico escolar ou crie seu perfil antes de adicionar disciplinas.",
        )
    dados = payload.model_dump()
    if (
        dados["situacao"] != SituacaoDisciplina.MATRICULADO
        and dados["media_final"] is None
        and dados["nota_1gq"] is not None
        and dados["nota_2gq"] is not None
    ):
        dados["media_final"] = calcular_media_ponderada(dados["nota_1gq"], dados["nota_2gq"])
    disciplina = Disciplina(estudante_id=estudante.id, **dados)
    db.add(disciplina)
    db.commit()
    db.refresh(disciplina)
    return disciplina


@router.patch("/{disciplina_id}", response_model=DisciplinaResponse)
def atualizar_disciplina(
    disciplina_id: int,
    payload: DisciplinaUpdate,
    db: Session = Depends(get_db),
) -> Disciplina:
    disciplina = db.query(Disciplina).filter(Disciplina.id == disciplina_id).first()
    if not disciplina:
        raise HTTPException(status_code=404, detail="Disciplina não encontrada.")

    atualizacoes = payload.model_dump(exclude_unset=True)
    for campo, valor in atualizacoes.items():
        setattr(disciplina, campo, valor)

    if (
        disciplina.situacao != SituacaoDisciplina.MATRICULADO
        and disciplina.media_final is None
        and disciplina.nota_1gq is not None
        and disciplina.nota_2gq is not None
    ):
        disciplina.media_final = calcular_media_ponderada(
            disciplina.nota_1gq, disciplina.nota_2gq
        )

    db.commit()
    db.refresh(disciplina)
    return disciplina


@router.delete("/{disciplina_id}", status_code=status.HTTP_204_NO_CONTENT)
def remover_disciplina(disciplina_id: int, db: Session = Depends(get_db)) -> None:
    disciplina = db.query(Disciplina).filter(Disciplina.id == disciplina_id).first()
    if not disciplina:
        raise HTTPException(status_code=404, detail="Disciplina não encontrada.")
    db.delete(disciplina)
    db.commit()
