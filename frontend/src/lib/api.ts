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
const REQUEST_TIMEOUT_MS = 10000;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const controller = new AbortController();
  const isUpload = init?.body instanceof FormData;
  const timeoutId = isUpload
    ? null
    : window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      signal: init?.signal ?? controller.signal,
      headers: {
        ...(isUpload ? {} : { "Content-Type": "application/json" }),
        ...init?.headers,
      },
      ...init,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("Tempo limite esgotado ao conectar com o servidor.");
    }
    throw err;
  } finally {
    if (timeoutId !== null) window.clearTimeout(timeoutId);
  }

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
