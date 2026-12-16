from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.config import DEFAULT_CARGA_HORARIA_TOTAL, DEFAULT_CREDITOS_TOTAL
from app.database import get_db
from app.enums import CriterioPonderacao
from app.models.atividade import AtividadeComplementar
from app.models.disciplina import Disciplina
from app.schemas.cr import ResumoCRResponse
from app.services.calculo_cr import gerar_resumo_cr
from app.services.estudante_service import obter_estudante_atual

router = APIRouter(prefix="/api/cr", tags=["CR"])


@router.get("", response_model=ResumoCRResponse)
def obter_resumo_cr(
    criterio: CriterioPonderacao = Query(default=CriterioPonderacao.CARGA_HORARIA),
    db: Session = Depends(get_db),
) -> ResumoCRResponse:
    estudante = obter_estudante_atual(db)
    if not estudante:
        return gerar_resumo_cr(
            disciplinas=[],
            carga_horaria_total=DEFAULT_CARGA_HORARIA_TOTAL,
            creditos_total=DEFAULT_CREDITOS_TOTAL,
            criterio=criterio,
        )
    disciplinas = db.query(Disciplina).filter(Disciplina.estudante_id == estudante.id).all()
    atividades = (
        db.query(AtividadeComplementar)
        .filter(AtividadeComplementar.estudante_id == estudante.id)
        .all()
    )
    ch_extra = sum(a.carga_horaria for a in atividades)
    return gerar_resumo_cr(
        disciplinas=disciplinas,
        carga_horaria_total=estudante.carga_horaria_total,
        creditos_total=estudante.creditos_total,
        criterio=criterio,
        carga_horaria_extracurricular=ch_extra,
    )
