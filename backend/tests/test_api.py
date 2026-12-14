from fastapi.testclient import TestClient

from app.main import app


def test_health_check():
    with TestClient(app) as client:
        resposta = client.get("/api/health")
    assert resposta.status_code == 200
    assert resposta.json()["status"] == "ok"


def test_perfil_e_cr_com_seed():
    with TestClient(app) as client:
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


def test_simulador_1gq_2gq_endpoint():
    with TestClient(app) as client:
        resposta = client.post(
            "/api/simulador/calcular",
            json={"nota_1gq": 6.0, "nota_2gq": None},
        )
        assert resposta.status_code == 200
        dados = resposta.json()
        assert dados["nota_2gq_minima"] == 7.67
        assert dados["classificacao"] == "foco"


def test_listagem_e_crud_disciplina():
    with TestClient(app) as client:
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
