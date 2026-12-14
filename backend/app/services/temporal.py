import re
from datetime import date

from app.schemas.perfil import MapeamentoTemporal

_SEMESTRE_REGEX = re.compile(r"^(\d{4})\.([12])$")


def parse_semestre(periodo: str) -> tuple[int, int]:
    match = _SEMESTRE_REGEX.match(periodo.strip())
    if not match:
        raise ValueError(f"Formato de semestre invalido: '{periodo}'. Use YYYY.1 ou YYYY.2.")
    return int(match.group(1)), int(match.group(2))


def determinar_semestre_atual(referencia: date | None = None) -> tuple[int, int]:
    hoje = referencia or date.today()
    semestre = 1 if hoje.month <= 6 else 2
    return hoje.year, semestre


def calcular_diferenca_semestres(ingresso: str, atual: str) -> int:
    ano_ing, sem_ing = parse_semestre(ingresso)
    ano_atu, sem_atu = parse_semestre(atual)
    indice_ing = ano_ing * 2 + (sem_ing - 1)
    indice_atu = ano_atu * 2 + (sem_atu - 1)
    return max(0, indice_atu - indice_ing)


def mapear_contexto_temporal(
    semestre_ingresso: str,
    referencia: date | None = None,
) -> MapeamentoTemporal:
    hoje = referencia or date.today()
    ano_atual, sem_atual = determinar_semestre_atual(hoje)
    periodo_letivo_atual = f"{ano_atual}.{sem_atual}"
    concluidos = calcular_diferenca_semestres(semestre_ingresso, periodo_letivo_atual)
    em_curso = concluidos + 1

    if concluidos == 0:
        resumo = f"{em_curso}º Semestre em curso (Ingresso)"
    else:
        resumo = f"{concluidos}º Semestre concluído / {em_curso}º Semestre em curso"

    return MapeamentoTemporal(
        data_atual=hoje,
        ano_atual=ano_atual,
        semestre_atual=sem_atual,
        periodo_letivo_atual=periodo_letivo_atual,
        semestre_ingresso=semestre_ingresso,
        semestres_concluidos=concluidos,
        semestre_em_curso=em_curso,
        resumo_periodo=resumo,
    )
