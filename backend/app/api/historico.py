from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.atividade import AtividadeComplementar
from app.models.disciplina import Disciplina
from app.models.estudante import Estudante
from app.services.pdf_parser import parsear_pdf_historico

router = APIRouter(prefix="/api/historico", tags=["Histórico"])

MAX_PDF_BYTES = 10 * 1024 * 1024  # 10 MB


class UploadHistoricoResponse(BaseModel):
    mensagem: str
    estudante: str
    matricula: str
    curso: str
    semestre_ingresso: str
    disciplinas_importadas: int
    atividades_importadas: int
    campos_faltantes: list[str]
    metodo_extracao: str
    linhas_ignoradas: int


@router.post("/upload", response_model=UploadHistoricoResponse)
async def upload_historico_pdf(
    arquivo: UploadFile = File(...),
    db: Session = Depends(get_db),
) -> UploadHistoricoResponse:
    if not arquivo.filename or not arquivo.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Envie um arquivo PDF válido do histórico escolar.",
        )

    conteudo = await arquivo.read(MAX_PDF_BYTES + 1)
    if not conteudo:
        raise HTTPException(status_code=400, detail="O arquivo PDF enviado está vazio.")
    if len(conteudo) > MAX_PDF_BYTES:
        raise HTTPException(
            status_code=413,
            detail="O arquivo PDF excede o limite máximo de 10 MB.",
        )
    if not conteudo.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="O arquivo enviado não é um documento PDF válido.",
        )

    extraido = parsear_pdf_historico(conteudo)

    if extraido.protegido_senha:
        raise HTTPException(
            status_code=422,
            detail="O PDF está protegido por senha. Remova a proteção e envie novamente.",
        )

    if extraido.parece_escaneado:
        raise HTTPException(
            status_code=422,
            detail=(
                "O PDF parece ser uma imagem escaneada sem texto selecionável. "
                "Exporte o histórico digital pelo portal da universidade ou preencha manualmente."
            ),
        )

    if not extraido.disciplinas and not extraido.nome and not extraido.matricula:
        raise HTTPException(
            status_code=422,
            detail=(
                "Não reconhecemos dados de histórico escolar neste PDF. "
                "Seu histórico atual foi preservado."
            ),
        )

    nome_salvar = extraido.nome or "Não identificado"
    matricula_salvar = extraido.matricula or "PENDENTE"

    try:
        db.query(AtividadeComplementar).delete()
        db.query(Disciplina).delete()
        db.query(Estudante).delete()
        db.flush()

        estudante = Estudante(
            nome=nome_salvar,
            matricula=matricula_salvar,
            curso=extraido.curso,
            instituicao=extraido.instituicao,
            semestre_ingresso=extraido.semestre_ingresso,
            carga_horaria_total=extraido.carga_horaria_total,
            creditos_total=extraido.creditos_total,
            fonte_dados="pdf",
        )
        db.add(estudante)
        db.flush()

        for disc in extraido.disciplinas:
            db.add(Disciplina(estudante_id=estudante.id, **disc.model_dump()))

        for ativ in extraido.atividades_complementares:
            db.add(AtividadeComplementar(estudante_id=estudante.id, **ativ.model_dump()))

        db.commit()
        db.refresh(estudante)
    except Exception as exc:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Erro interno ao persistir o histórico importado.",
        ) from exc

    return UploadHistoricoResponse(
        mensagem=(
            "Histórico importado com sucesso."
            if not extraido.campos_faltantes
            else "Histórico importado com campos pendentes para preenchimento manual."
        ),
        estudante=estudante.nome,
        matricula=estudante.matricula,
        curso=estudante.curso,
        semestre_ingresso=estudante.semestre_ingresso,
        disciplinas_importadas=len(extraido.disciplinas),
        atividades_importadas=len(extraido.atividades_complementares),
        campos_faltantes=extraido.campos_faltantes,
        metodo_extracao=extraido.metodo_extracao,
        linhas_ignoradas=extraido.linhas_ignoradas,
    )
