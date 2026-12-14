import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app
from app.services.seed_service import obter_ou_criar_estudante_padrao


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_academico.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    with TestingSessionLocal() as db:
        obter_ou_criar_estudante_padrao(db)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    try:
        yield TestClient(app)
    finally:
        app.dependency_overrides.clear()
        engine.dispose()


def test_health_check(client):
    resposta = client.get("/api/health")
    assert resposta.status_code == 200
    assert resposta.json()["status"] == "ok"


def test_perfil_e_cr_com_seed(client):
    perfil = client.get("/api/perfil")
    assert perfil.status_code == 200
    dados_perfil = perfil.json()
    assert "Ciência da Computação" in dados_perfil["curso"]
    assert dados_perfil["total_disciplinas"] >= 30

    cr_ch = client.get("/api/cr?criterio=carga_horaria")
    assert cr_ch.status_code == 200
    assert cr_ch.json()["cr_geral"] > 7.0
    assert len(cr_ch.json()["evolucao_semestres"]) >= 5

    cr_cred = client.get("/api/cr?criterio=creditos")
    assert cr_cred.status_code == 200
    assert cr_cred.json()["criterio"] == "creditos"


def test_simulador_1gq_2gq_endpoint(client):
    resposta = client.post(
        "/api/simulador/calcular",
        json={"nota_1gq": 6.0, "nota_2gq": None},
    )
    assert resposta.status_code == 200
    dados = resposta.json()
    assert dados["nota_2gq_minima"] == 7.67
    assert dados["classificacao"] == "foco"


def test_listagem_e_crud_disciplina(client):
    criada = client.post(
        "/api/disciplinas",
        json={
            "codigo": "EXT999",
            "nome": "Seminários em Pesquisa",
            "periodo": "2026.2",
            "carga_horaria": 30,
            "creditos": 2,
            "situacao": "MATRICULADO",
        },
    )
    assert criada.status_code == 201
    disc_id = criada.json()["id"]

    atualizada = client.patch(
        f"/api/disciplinas/{disc_id}",
        json={"nota_1gq": 8.0, "nota_2gq": 9.0, "situacao": "APROVADO"},
    )
    assert atualizada.status_code == 200
    assert atualizada.json()["media_final"] == 8.6

    removida = client.delete(f"/api/disciplinas/{disc_id}")
    assert removida.status_code == 204


def test_upload_rejeita_arquivo_nao_pdf(client):
    resposta = client.post(
        "/api/historico/upload",
        files={"arquivo": ("falso.pdf", b"nao e um pdf", "application/pdf")},
    )
    assert resposta.status_code == 400
