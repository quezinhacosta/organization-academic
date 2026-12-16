from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.config import (
    DEFAULT_CARGA_HORARIA_TOTAL,
    DEFAULT_CREDITOS_TOTAL,
    DEFAULT_CURSO,
    DEFAULT_INSTITUICAO,
)
from app.database import get_db
from app.models.atividade import AtividadeComplementar
from app.models.disciplina import Disciplina
from app.models.estudante import Estudante
from app.schemas.perfil import PerfilEstudanteResponse, PerfilEstudanteUpdate
from app.services.calculo_cr import calcular_integralizacao
from app.services.estudante_service import obter_estudante_atual
from app.services.temporal import determinar_semestre_atual, mapear_contexto_temporal

router = APIRouter(prefix="/api/perfil", tags=["Perfil"])


def _montar_perfil_response(
    estudante: Estudante,
    disciplinas: list[Disciplina],
    atividades: list[AtividadeComplementar] | None = None,
) -> PerfilEstudanteResponse:
    lista_ativ = atividades or []
    ch_extra = sum(a.carga_horaria for a in lista_ativ)
    temporal = mapear_contexto_temporal(estudante.semestre_ingresso)
    ch_concl, cred_concl, percentual = calcular_integralizacao(
        disciplinas,
        estudante.carga_horaria_total,
        estudante.creditos_total,
        carga_horaria_extracurricular=ch_extra,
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
        carga_horaria_extracurricular=ch_extra,
        creditos_concluidos=cred_concl,
        percentual_integralizado=percentual,
        total_disciplinas=len(disciplinas),
        total_atividades=len(lista_ativ),
    )


@router.get("", response_model=PerfilEstudanteResponse | None)
def obter_perfil(db: Session = Depends(get_db)) -> PerfilEstudanteResponse | None:
    estudante = obter_estudante_atual(db)
    if not estudante:
        return None
    disciplinas = db.query(Disciplina).filter(Disciplina.estudante_id == estudante.id).all()
    atividades = (
        db.query(AtividadeComplementar)
        .filter(AtividadeComplementar.estudante_id == estudante.id)
        .all()
    )
    return _montar_perfil_response(estudante, disciplinas, atividades)


@router.patch("", response_model=PerfilEstudanteResponse)
def atualizar_perfil(
    payload: PerfilEstudanteUpdate,
    db: Session = Depends(get_db),
) -> PerfilEstudanteResponse:
    estudante = obter_estudante_atual(db)
    dados = payload.model_dump(exclude_unset=True)

    if not estudante:
        ano, sem = determinar_semestre_atual()
        estudante = Estudante(
            nome=dados.get("nome") or "Estudante",
            matricula=dados.get("matricula") or "SEM-MATRICULA",
            curso=dados.get("curso") or DEFAULT_CURSO,
            instituicao=dados.get("instituicao") or DEFAULT_INSTITUICAO,
            semestre_ingresso=dados.get("semestre_ingresso") or f"{ano}.{sem}",
            carga_horaria_total=dados.get("carga_horaria_total") or DEFAULT_CARGA_HORARIA_TOTAL,
            creditos_total=dados.get("creditos_total") or DEFAULT_CREDITOS_TOTAL,
            fonte_dados="manual",
        )
        db.add(estudante)
    else:
        for campo, valor in dados.items():
            if valor is not None:
                setattr(estudante, campo, valor)

    db.commit()
    db.refresh(estudante)
    disciplinas = db.query(Disciplina).filter(Disciplina.estudante_id == estudante.id).all()
    atividades = (
        db.query(AtividadeComplementar)
        .filter(AtividadeComplementar.estudante_id == estudante.id)
        .all()
    )
    return _montar_perfil_response(estudante, disciplinas, atividades)


@router.delete("", status_code=status.HTTP_204_NO_CONTENT)
def limpar_perfil(db: Session = Depends(get_db)) -> None:
    db.query(AtividadeComplementar).delete()
    db.query(Disciplina).delete()
    db.query(Estudante).delete()
    db.commit()
