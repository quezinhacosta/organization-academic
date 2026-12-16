import type { Classificacao2GQ, SimulacaoNota } from "../types/academic";

export function calcularMediaPonderada(nota1gq: number, nota2gq: number): number {
  return Math.round(((nota1gq * 2 + nota2gq * 3) / 5) * 100) / 100;
}

export function calcular2GQMinimo(nota1gq: number): number {
  return Math.round(((35 - nota1gq * 2) / 3) * 100) / 100;
}

export function calcularProvaFinal(mediaParcial: number): number {
  return Math.round(Math.max(0, 10 - mediaParcial) * 100) / 100;
}

export function simularNotasLocal(
  nota1gq: number | null,
  nota2gq: number | null,
  meta?: { disciplina_id?: number; codigo?: string; nome?: string }
): SimulacaoNota {
  if (nota1gq === null || Number.isNaN(nota1gq)) {
    return {
      disciplina_id: meta?.disciplina_id ?? null,
      codigo: meta?.codigo ?? null,
      nome: meta?.nome ?? null,
      nota_1gq: null,
      nota_2gq: nota2gq,
      media_parcial: null,
      nota_2gq_minima: null,
      nota_final_necessaria: null,
      classificacao: "aguardando",
      rotulo_status: "Aguardando 1GQ",
      mensagem: "Informe o 1GQ para calcular a nota mínima no 2GQ.",
    };
  }

  const minimo2gq = calcular2GQMinimo(nota1gq);

  if (nota2gq !== null && !Number.isNaN(nota2gq)) {
    const media = calcularMediaPonderada(nota1gq, nota2gq);
    if (media >= 7.0) {
      return {
        disciplina_id: meta?.disciplina_id ?? null,
        codigo: meta?.codigo ?? null,
        nome: meta?.nome ?? null,
        nota_1gq: nota1gq,
        nota_2gq: nota2gq,
        media_parcial: media,
        nota_2gq_minima: minimo2gq,
        nota_final_necessaria: null,
        classificacao: "aprovado_media",
        rotulo_status: "Aprovado por Média",
        mensagem: `Média final ${media.toFixed(2)} atingida com aprovação direta.`,
      };
    }

    const pf = calcularProvaFinal(media);
    return {
      disciplina_id: meta?.disciplina_id ?? null,
      codigo: meta?.codigo ?? null,
      nome: meta?.nome ?? null,
      nota_1gq: nota1gq,
      nota_2gq: nota2gq,
      media_parcial: media,
      nota_2gq_minima: minimo2gq,
      nota_final_necessaria: pf,
      classificacao: "em_final",
      rotulo_status: "Em Final",
      mensagem: `Média ${media.toFixed(2)}. Necessário ${pf.toFixed(2)} na Prova Final.`,
    };
  }

  let classificacao: Classificacao2GQ;
  let rotulo_status: string;
  let mensagem: string;
  let nota_final_necessaria: number | null = null;

  if (minimo2gq <= 7.0) {
    classificacao = "acessivel";
    rotulo_status = "Meta acessível";
    mensagem = `Com ${minimo2gq.toFixed(2)} no 2GQ você alcança aprovação direta.`;
  } else if (minimo2gq <= 10.0) {
    classificacao = "foco";
    rotulo_status = "Exige foco no 2GQ";
    mensagem = `Precisa de ${minimo2gq.toFixed(2)} no 2GQ para evitar Prova Final.`;
  } else {
    classificacao = "final";
    rotulo_status = "Prova Final necessária";
    const mediaMax = calcularMediaPonderada(nota1gq, 10.0);
    nota_final_necessaria = calcularProvaFinal(mediaMax);
    mensagem = `Mesmo com 10,00 no 2GQ (média ${mediaMax.toFixed(2)}), precisará de ${nota_final_necessaria.toFixed(2)} na Final.`;
  }

  return {
    disciplina_id: meta?.disciplina_id ?? null,
    codigo: meta?.codigo ?? null,
    nome: meta?.nome ?? null,
    nota_1gq: nota1gq,
    nota_2gq: null,
    media_parcial: null,
    nota_2gq_minima: minimo2gq,
    nota_final_necessaria,
    classificacao,
    rotulo_status,
    mensagem,
  };
}
