from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import atividades, cr, disciplinas, historico, perfil, simulador
from app.config import ALLOWED_ORIGINS
from app.database import init_db


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Plataforma de Inteligência Acadêmica",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(perfil.router)
app.include_router(disciplinas.router)
app.include_router(atividades.router)
app.include_router(historico.router)
app.include_router(cr.router)
app.include_router(simulador.router)


@app.get("/api/health", tags=["Sistema"])
def health_check() -> dict[str, str]:
    return {"status": "ok"}
