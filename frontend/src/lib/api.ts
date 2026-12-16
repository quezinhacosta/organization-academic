import type {
  AtividadeComplementar,
  CriterioPonderacao,
  Disciplina,
  DisciplinaAtualSimulada,
  DisciplinaPayload,
  PerfilEstudante,
  PerfilEstudanteUpdate,
  ResumoCR,
  SituacaoDisciplina,
  UploadHistoricoResposta,
} from "../types/academic";

const API_BASE = "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
    ...init,
  });

  if (!response.ok) {
    let detalhe = "Erro ao comunicar com o servidor.";
    try {
      const data = await response.json();
      if (typeof data?.detail === "string") {
        detalhe = data.detail;
      }
    } catch {
      // ignora erro de parse JSON
    }
    throw new Error(detalhe);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const api = {
  obterPerfil: () => request<PerfilEstudante | null>("/perfil"),
  atualizarPerfil: (payload: PerfilEstudanteUpdate) =>
    request<PerfilEstudante>("/perfil", {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),
  limparPerfil: () =>
    request<void>("/perfil", { method: "DELETE" }),

  obterResumoCR: (criterio: CriterioPonderacao) =>
    request<ResumoCR>(`/cr?criterio=${criterio}`),

  listarDisciplinas: (params?: {
    periodo?: string;
    situacao?: SituacaoDisciplina;
    busca?: string;
  }) => {
    const query = new URLSearchParams();
    if (params?.periodo) query.set("periodo", params.periodo);
    if (params?.situacao) query.set("situacao", params.situacao);
    if (params?.busca) query.set("busca", params.busca);
    const qs = query.toString();
    return request<Disciplina[]>(`/disciplinas${qs ? `?${qs}` : ""}`);
  },

  criarDisciplina: (payload: DisciplinaPayload) =>
    request<Disciplina>("/disciplinas", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  atualizarDisciplina: (id: number, payload: Partial<DisciplinaPayload>) =>
    request<Disciplina>(`/disciplinas/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  removerDisciplina: (id: number) =>
    request<void>(`/disciplinas/${id}`, { method: "DELETE" }),

  listarAtividades: () =>
    request<AtividadeComplementar[]>("/atividades"),

  removerAtividade: (id: number) =>
    request<void>(`/atividades/${id}`, { method: "DELETE" }),

  listarSimuladorAtual: () =>
    request<DisciplinaAtualSimulada[]>("/simulador/atual"),

  atualizarNotasSimuladas: (
    disciplinaId: number,
    nota_1gq: number | null,
    nota_2gq: number | null
  ) =>
    request<DisciplinaAtualSimulada>(`/simulador/${disciplinaId}/notas`, {
      method: "PATCH",
      body: JSON.stringify({ nota_1gq, nota_2gq }),
    }),

  uploadHistorico: (arquivo: File) => {
    const formData = new FormData();
    formData.append("arquivo", arquivo);
    return request<UploadHistoricoResposta>("/historico/upload", {
      method: "POST",
      body: formData,
    });
  },
};
