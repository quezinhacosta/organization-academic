import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.main import app


@pytest.fixture()
def client(tmp_path):
    db_file = tmp_path / "test_academico.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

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


def test_estado_inicial_vazio_sem_mock(client):
    perfil = client.get("/api/perfil")
    assert perfil.status_code == 200
    assert perfil.json() is None

    disciplinas = client.get("/api/disciplinas")
    assert disciplinas.status_code == 200
    assert disciplinas.json() == []

    cr = client.get("/api/cr?criterio=carga_horaria")
    assert cr.status_code == 200
    assert cr.json()["cr_geral"] == 0.0
    assert cr.json()["total_disciplinas_consideradas"] == 0

    atual = client.get("/api/simulador/atual")
    assert atual.status_code == 200
    assert atual.json() == []


def test_criar_perfil_manual_e_crud_disciplina(client):
    perfil = client.patch(
        "/api/perfil",
        json={
            "nome": "Ana Paula Souza",
            "matricula": "2024100222-3",
            "curso": "Ciência da Computação",
            "semestre_ingresso": "2024.1",
            "carga_horaria_total": 3200,
            "creditos_total": 160,
        },
    )
    assert perfil.status_code == 200
    assert perfil.json()["nome"] == "Ana Paula Souza"
    assert perfil.json()["fonte_dados"] == "manual"

    criada = client.post(
        "/api/disciplinas",
        json={
            "codigo": "INF101",
            "nome": "Algoritmos",
            "periodo": "2024.1",
            "carga_horaria": 90,
            "creditos": 6,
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

    cr = client.get("/api/cr?criterio=carga_horaria")
    assert cr.status_code == 200
    assert cr.json()["cr_geral"] == 8.6

    removida = client.delete(f"/api/disciplinas/{disc_id}")
    assert removida.status_code == 204

    limpo = client.delete("/api/perfil")
    assert limpo.status_code == 204
    assert client.get("/api/perfil").json() is None


def test_simulador_1gq_2gq_endpoint(client):
    resposta = client.post(
        "/api/simulador/calcular",
        json={"nota_1gq": 6.0, "nota_2gq": None},
    )
    assert resposta.status_code == 200
    dados = resposta.json()
    assert dados["nota_2gq_minima"] == 7.67
    assert dados["classificacao"] == "foco"


def test_upload_rejeita_arquivo_nao_pdf(client):
    resposta = client.post(
        "/api/historico/upload",
        files={"arquivo": ("falso.pdf", b"nao e um pdf", "application/pdf")},
    )
    assert resposta.status_code == 400
