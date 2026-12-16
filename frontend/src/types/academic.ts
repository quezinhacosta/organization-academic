export type SituacaoDisciplina =
  | "APROVADO"
  | "REPROVADO"
  | "MATRICULADO"
  | "DISPENSADO";

export type CriterioPonderacao = "carga_horaria" | "creditos";

export type Classificacao2GQ =
  | "acessivel"
  | "foco"
  | "final"
  | "aprovado_media"
  | "em_final"
  | "aguardando";

export interface MapeamentoTemporal {
  data_atual: string;
  ano_atual: number;
  semestre_atual: number;
  periodo_letivo_atual: string;
  semestre_ingresso: string;
  semestres_concluidos: number;
  semestre_em_curso: number;
  resumo_periodo: string;
}

export interface PerfilEstudante {
  id: number;
  nome: string;
  matricula: string;
  curso: string;
  instituicao: string;
  semestre_ingresso: string;
  carga_horaria_total: number;
  creditos_total: number;
  fonte_dados: string;
  temporal: MapeamentoTemporal;
  carga_horaria_concluida: number;
  carga_horaria_extracurricular?: number;
  creditos_concluidos: number;
  percentual_integralizado: number;
  total_disciplinas: number;
  total_atividades?: number;
}

export interface AtividadeComplementar {
  id: number;
  estudante_id: number;
  tipo: string;
  descricao: string;
  data_inicio: string | null;
  data_fim: string | null;
  carga_horaria: number;
}

export interface Disciplina {
  id: number;
  estudante_id: number;
  codigo: string;
  nome: string;
  periodo: string;
  periodo_curso: number | null;
  carga_horaria: number;
  creditos: number;
  media_final: number | null;
  nota_1gq: number | null;
  nota_2gq: number | null;
  frequencia: number | null;
  situacao: SituacaoDisciplina;
}

export interface DisciplinaPayload {
  codigo: string;
  nome: string;
  periodo: string;
  periodo_curso?: number | null;
  carga_horaria: number;
  creditos: number;
  media_final?: number | null;
  nota_1gq?: number | null;
  nota_2gq?: number | null;
  frequencia?: number | null;
  situacao: SituacaoDisciplina;
}

export interface EvolucaoSemestre {
  periodo: string;
  cr_semestre: number;
  cr_acumulado: number;
  carga_horaria_semestre: number;
  creditos_semestre: number;
  disciplinas_consideradas: number;
}

export interface CenarioProjecao {
  rotulo: string;
  media_futura: number;
  cr_projetado: number;
}

export interface InteligenciaAcademica {
  faixa_desempenho: string;
  rotulo_situacao: string;
  resumo_situacao: string;
  semestres_cursados: number;
  ultimo_periodo_cursado: string | null;
  periodo_em_curso: string | null;
  disciplinas_em_curso: number;
  reprovacoes_pendentes: number;
  meta_cr: number;
  media_necessaria_meta: number | null;
  cr_maximo_possivel: number;
  meta_alcancavel: boolean;
  carga_horaria_restante: number;
  cenarios: CenarioProjecao[];
  recomendacoes: string[];
}

export interface ResumoCR {
  criterio: CriterioPonderacao;
  cr_geral: number;
  total_disciplinas_consideradas: number;
  carga_horaria_considerada: number;
  creditos_considerados: number;
  carga_horaria_concluida: number;
  carga_horaria_total: number;
  creditos_concluidos: number;
  creditos_total: number;
  percentual_integralizado: number;
  evolucao_semestres: EvolucaoSemestre[];
  inteligencia: InteligenciaAcademica;
}

export interface SimulacaoNota {
  disciplina_id: number | null;
  codigo: string | null;
  nome: string | null;
  nota_1gq: number | null;
  nota_2gq: number | null;
  media_parcial: number | null;
  nota_2gq_minima: number | null;
  nota_final_necessaria: number | null;
  classificacao: Classificacao2GQ;
  rotulo_status: string;
  mensagem: string;
}

export interface DisciplinaAtualSimulada {
  id: number;
  codigo: string;
  nome: string;
  periodo: string;
  carga_horaria: number;
  creditos: number;
  nota_1gq: number | null;
  nota_2gq: number | null;
  simulacao: SimulacaoNota;
}

export interface PerfilEstudanteUpdate {
  nome?: string;
  matricula?: string;
  curso?: string;
  instituicao?: string;
  semestre_ingresso?: string;
  carga_horaria_total?: number;
  creditos_total?: number;
}

export interface UploadHistoricoResposta {
  mensagem: string;
  estudante: string;
  matricula: string;
  curso: string;
  semestre_ingresso: string;
  disciplinas_importadas: number;
  atividades_importadas?: number;
  campos_faltantes: string[];
  metodo_extracao?: string;
  linhas_ignoradas?: number;
}
