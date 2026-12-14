# Plataforma Horizontal de Inteligência Acadêmica — UNICAP

Aplicação web full-stack de gestão e inteligência acadêmica para o curso de **Ciência da Computação na UNICAP (Universidade Católica de Pernambuco)**.

## Direção de Arte
Interface construída como uma **galeria editorial minimalista horizontal (`100vw × 100vh`)**, sem scroll vertical na página principal, dividida em quatro pranchas navegáveis:

1. **Prancha 01 — Visão Geral & Upload:** Identidade do curso, mapeamento temporal dinâmico, CR em destaque tipográfico e upload determinístico de histórico em PDF.
2. **Prancha 02 — Período Atual & Simulador 1GQ/2GQ:** Tabela editorial das disciplinas matriculadas com simulação instantânea da nota mínima no 2GQ e cálculo de Prova Final.
3. **Prancha 03 — Evolução & Coeficiente de Rendimento:** Gráfico minimalista de estilo suíço com a evolução do CR por semestre e integralização de carga horária.
4. **Prancha 04 — Arquivo Histórico Completo:** Catálogo pesquisável e filtrável de todas as disciplinas cursadas, com edição manual.

## Stack Tecnológica
- **Backend:** Python 3.12+, FastAPI, SQLAlchemy + SQLite, Pydantic v2, PyMuPDF (`fitz`), `pdfplumber`, `pytest`.
- **Frontend:** TypeScript, React (Vite), Tailwind CSS, Framer Motion.

## Execução Local

### Backend
Execute dentro da pasta `backend/` (não na pasta `frontend/`):
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

### Testes do Backend
```bash
cd backend
pytest
```
