from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.enums import SituacaoDisciplina
from app.models.disciplina import Disciplina
from app.schemas.simulador import (
    DisciplinaAtualSimulada,
    SimulacaoNotaInput,
    SimulacaoNotaResponse,
)
from app.services.calculo_gq import simular_notas
from app.services.estudante_service import obter_estudante_atual

router = APIRouter(prefix="/api/simulador", tags=["Simulador"])


@router.get("/atual", response_model=list[DisciplinaAtualSimulada])
def listar_periodo_atual_simulado(db: Session = Depends(get_db)) -> list[DisciplinaAtualSimulada]:
    estudante = obter_estudante_atual(db)
    if not estudante:
        return []
    disciplinas = (
        db.query(Disciplina)
        .filter(
            Disciplina.estudante_id == estudante.id,
            Disciplina.situacao == SituacaoDisciplina.MATRICULADO,
        )
        .order_by(Disciplina.codigo.asc())
        .all()
    )

    resultado: list[DisciplinaAtualSimulada] = []
    for d in disciplinas:
        sim = simular_notas(
            nota_1gq=d.nota_1gq,
            nota_2gq=d.nota_2gq,
            disciplina_id=d.id,
            codigo=d.codigo,
            nome=d.nome,
        )
        resultado.append(
            DisciplinaAtualSimulada(
                id=d.id,
                codigo=d.codigo,
                nome=d.nome,
                periodo=d.periodo,
                carga_horaria=d.carga_horaria,
                creditos=d.creditos,
                nota_1gq=d.nota_1gq,
                nota_2gq=d.nota_2gq,
                simulacao=sim,
            )
        )
    return resultado


@router.post("/calcular", response_model=SimulacaoNotaResponse)
def calcular_simulacao(payload: SimulacaoNotaInput) -> SimulacaoNotaResponse:
    return simular_notas(nota_1gq=payload.nota_1gq, nota_2gq=payload.nota_2gq)


@router.patch("/{disciplina_id}/notas", response_model=DisciplinaAtualSimulada)
def atualizar_notas_simuladas(
    disciplina_id: int,
    payload: SimulacaoNotaInput,
    db: Session = Depends(get_db),
) -> DisciplinaAtualSimulada:
    estudante = obter_estudante_atual(db)
    if not estudante:
        raise HTTPException(status_code=404, detail="Nenhum perfil acadêmico cadastrado.")
    disciplina = (
        db.query(Disciplina)
        .filter(
            Disciplina.id == disciplina_id,
            Disciplina.estudante_id == estudante.id,
        )
        .first()
    )
    if not disciplina:
        raise HTTPException(status_code=404, detail="Disciplina não encontrada.")
    if disciplina.situacao != SituacaoDisciplina.MATRICULADO:
        raise HTTPException(
            status_code=400,
            detail="A simulação 1GQ/2GQ só é permitida para disciplinas matriculadas.",
        )

    disciplina.nota_1gq = payload.nota_1gq
    disciplina.nota_2gq = payload.nota_2gq
    db.commit()
    db.refresh(disciplina)

    sim = simular_notas(
        nota_1gq=disciplina.nota_1gq,
        nota_2gq=disciplina.nota_2gq,
        disciplina_id=disciplina.id,
        codigo=disciplina.codigo,
        nome=disciplina.nome,
    )
    return DisciplinaAtualSimulada(
        id=disciplina.id,
        codigo=disciplina.codigo,
        nome=disciplina.nome,
        periodo=disciplina.periodo,
        carga_horaria=disciplina.carga_horaria,
        creditos=disciplina.creditos,
        nota_1gq=disciplina.nota_1gq,
        nota_2gq=disciplina.nota_2gq,
        simulacao=sim,
    )
