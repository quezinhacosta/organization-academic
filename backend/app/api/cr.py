from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.enums import CriterioPonderacao
from app.models.disciplina import Disciplina
from app.schemas.cr import ResumoCRResponse
from app.services.calculo_cr import gerar_resumo_cr
from app.services.seed_service import obter_ou_criar_estudante_padrao

router = APIRouter(prefix="/api/cr", tags=["CR"])


@router.get("", response_model=ResumoCRResponse)
def obter_resumo_cr(
    criterio: CriterioPonderacao = Query(default=CriterioPonderacao.CARGA_HORARIA),
    db: Session = Depends(get_db),
) -> ResumoCRResponse:
    estudante = obter_ou_criar_estudante_padrao(db)
    disciplinas = db.query(Disciplina).filter(Disciplina.estudante_id == estudante.id).all()
    return gerar_resumo_cr(
        disciplinas=disciplinas,
        carga_horaria_total=estudante.carga_horaria_total,
        creditos_total=estudante.creditos_total,
        criterio=criterio,
    )
