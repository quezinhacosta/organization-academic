import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import type { CriterioPonderacao, PerfilEstudante, ResumoCR } from "../types/academic";
import { NumberTicker } from "./NumberTicker";
import { PdfUploadZone } from "./PdfUploadZone";

interface BoardOverviewProps {
  perfil: PerfilEstudante;
  resumoCR: ResumoCR;
  criterioCR: CriterioPonderacao;
  onUploadPdf: (file: File) => Promise<void>;
  onResetProfile: () => Promise<void>;
  onGoToSimulator: () => void;
}

export function BoardOverview({
  perfil,
  resumoCR,
  criterioCR,
  onUploadPdf,
  onResetProfile,
  onGoToSimulator,
}: BoardOverviewProps) {
  const { temporal } = perfil;

  return (
    <div className="flex h-full flex-col justify-between gap-6">
      {/* Cabecalho editorial da prancha */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-5">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <span className="inline-block h-2 w-6 bg-cobalt" />
            <span className="caption-editorial text-ink">
              Part. 01 — Visão Geral & Ingestão
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-ink leading-[0.95]">
            Inteligência Acadêmica
          </h1>
          <p className="font-serif text-base sm:text-lg italic text-graphite">
            {perfil.curso} · {perfil.instituicao}
          </p>
        </div>

        <div className="text-right">
          <span className="caption-editorial block">Período Letivo Vigente</span>
          <span className="tabular-nums-mono text-2xl sm:text-3xl font-bold text-ink">
            {temporal.periodo_letivo_atual}
          </span>
          <span className="block font-serif text-xs text-graphite">
            {temporal.resumo_periodo}
          </span>
        </div>
      </div>

      {/* Miolo assimetrico: CR gigante + Metadados e Upload */}
      <div className="grid flex-1 grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="lg:col-span-7 flex flex-col gap-5"
        >
          <div className="flex items-baseline gap-4">
            <span className="caption-editorial text-ink">
              Coeficiente de Rendimento ({criterioCR === "carga_horaria" ? "CH" : "Créditos"})
            </span>
            <span className="h-[1px] flex-1 bg-ink/20" />
          </div>

          <div className="flex flex-wrap items-baseline gap-4">
            <NumberTicker
              value={resumoCR.cr_geral}
              decimals={2}
              className="text-7xl sm:text-8xl lg:text-[7.5rem] font-bold leading-none tracking-tighter text-ink"
            />
            <span className="tabular-nums-mono text-lg text-graphite">/ 10.00</span>
          </div>

          <div className="grid grid-cols-3 gap-6 border-t border-ink/20 pt-5 max-w-xl">
            <div>
              <span className="caption-editorial text-[10px] block">Ingresso</span>
              <span className="tabular-nums-mono text-lg font-semibold text-ink">
                {perfil.semestre_ingresso}
              </span>
            </div>
            <div>
              <span className="caption-editorial text-[10px] block">Integralização</span>
              <NumberTicker
                value={resumoCR.percentual_integralizado}
                decimals={1}
                suffix="%"
                className="text-lg font-semibold text-cobalt"
              />
            </div>
            <div>
              <span className="caption-editorial text-[10px] block">Disciplinas</span>
              <span className="tabular-nums-mono text-lg font-semibold text-ink">
                {perfil.total_disciplinas}
              </span>
            </div>
          </div>

          <div className="pt-1">
            <button
              type="button"
              onClick={onGoToSimulator}
              className="inline-flex items-center gap-2 bg-ink px-4 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-paper-light transition-colors hover:bg-cobalt"
            >
              Simular 1GQ / 2GQ
              <ArrowUpRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="lg:col-span-5 flex flex-col gap-6 border-l border-ink/15 lg:pl-8"
        >
          <div className="space-y-2">
            <span className="caption-editorial block">Registro Discente</span>
            <p className="font-display text-xl font-semibold text-ink">
              {perfil.nome}
            </p>
            <p className="tabular-nums-mono text-xs text-graphite">
              Matrícula {perfil.matricula} · {resumoCR.carga_horaria_concluida}h de{" "}
              {resumoCR.carga_horaria_total}h concluídas
            </p>
          </div>

          <PdfUploadZone
            onUpload={onUploadPdf}
            onResetProfile={onResetProfile}
            fonteDados={perfil.fonte_dados}
          />
        </motion.div>
      </div>

      {/* Rodape editorial da prancha */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-3">
        <span className="font-serif text-xs italic text-graphite">
          Pipeline determinística de extração via PyMuPDF e pdfplumber — sem dependência de LLM.
        </span>
        <span className="tabular-nums-mono text-[11px] text-graphite">
          {new Date(`${temporal.data_atual}T12:00:00`).toLocaleDateString("pt-BR")}
        </span>
      </div>
    </div>
  );
}
