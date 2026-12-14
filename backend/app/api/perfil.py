from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.disciplina import Disciplina
from app.schemas.perfil import PerfilEstudanteResponse
from app.services.calculo_cr import calcular_integralizacao
from app.services.seed_service import carregar_seed_academico, obter_ou_criar_estudante_padrao
from app.services.temporal import mapear_contexto_temporal

router = APIRouter(prefix="/api/perfil", tags=["Perfil"])


def _montar_perfil_response(estudante, disciplinas: list[Disciplina]) -> PerfilEstudanteResponse:
    temporal = mapear_contexto_temporal(estudante.semestre_ingresso)
    ch_concl, cred_concl, percentual = calcular_integralizacao(
        disciplinas,
        estudante.carga_horaria_total,
        estudante.creditos_total,
    )
    return PerfilEstudanteResponse(
        id=estudante.id,
        nome=estudante.nome,
        matricula=estudante.matricula,
        curso=estudante.curso,
        instituicao=estudante.instituicao,
        semestre_ingresso=estudante.semestre_ingresso,
        carga_horaria_total=estudante.carga_horaria_total,
        creditos_total=estudante.creditos_total,
        fonte_dados=estudante.fonte_dados,
        temporal=temporal,
        carga_horaria_concluida=ch_concl,
        creditos_concluidos=cred_concl,
        percentual_integralizado=percentual,
        total_disciplinas=len(disciplinas),
    )


@router.get("", response_model=PerfilEstudanteResponse)
def obter_perfil(db: Session = Depends(get_db)) -> PerfilEstudanteResponse:
    estudante = obter_ou_criar_estudante_padrao(db)
    disciplinas = db.query(Disciplina).filter(Disciplina.estudante_id == estudante.id).all()
    return _montar_perfil_response(estudante, disciplinas)


@router.post("/seed", response_model=PerfilEstudanteResponse)
def restaurar_seed(db: Session = Depends(get_db)) -> PerfilEstudanteResponse:
    estudante = carregar_seed_academico(db, substituir=True)
    disciplinas = db.query(Disciplina).filter(Disciplina.estudante_id == estudante.id).all()
    return _montar_perfil_response(estudante, disciplinas)
