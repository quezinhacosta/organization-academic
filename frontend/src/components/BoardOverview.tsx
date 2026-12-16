import { motion } from "framer-motion";
import { ArrowUpRight, Compass } from "lucide-react";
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

const COR_FAIXA: Record<string, string> = {
  excelencia: "text-botanical",
  bom: "text-cobalt",
  atencao: "text-[#9c6f16]",
  critico: "text-editorial",
  aguardando: "text-graphite",
};

export function BoardOverview({
  perfil,
  resumoCR,
  criterioCR,
  onUploadPdf,
  onResetProfile,
  onGoToSimulator,
}: BoardOverviewProps) {
  const { inteligencia } = resumoCR;
  const corSituacao = COR_FAIXA[inteligencia.faixa_desempenho] ?? "text-ink";

  return (
    <div className="flex h-full flex-col justify-between gap-5">
      {/* Cabecalho editorial da prancha */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <span className="inline-block h-2 w-6 bg-cobalt" />
            <span className="caption-editorial text-ink">
              Part. 01 — Situação Acadêmica & Caminhos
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
          <span className="caption-editorial block">Situação Acadêmica Atual</span>
          <span className={`font-display text-xl sm:text-2xl font-bold ${corSituacao}`}>
            {inteligencia.rotulo_situacao}
          </span>
          <span className="block tabular-nums-mono text-xs text-graphite">
            {inteligencia.semestres_cursados}{" "}
            {inteligencia.semestres_cursados === 1 ? "semestre cursado" : "semestres cursados"}
            {inteligencia.ultimo_periodo_cursado
              ? ` · Último: ${inteligencia.ultimo_periodo_cursado}`
              : ""}
          </span>
        </div>
      </div>

      {/* Miolo assimetrico: CR gigante + Caminhos para Meta >= 8,0 + Upload */}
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
              className="text-7xl sm:text-8xl lg:text-[7rem] font-bold leading-none tracking-tighter text-ink"
            />
            <span className="tabular-nums-mono text-lg text-graphite">/ 10.00</span>
          </div>

          <div className="grid grid-cols-3 gap-6 border-t border-ink/20 pt-4 max-w-xl">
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
              <span className="caption-editorial text-[10px] block">Teto Possível</span>
              <NumberTicker
                value={inteligencia.cr_maximo_possivel}
                decimals={2}
                className="text-lg font-semibold text-botanical"
              />
            </div>
          </div>

          {/* Bloco de Melhores Caminhos (Meta CR >= 8.0) */}
          <div className="border-l-2 border-cobalt bg-paper-light/85 p-4 space-y-2 max-w-xl">
            <div className="flex items-center justify-between gap-2">
              <span className="caption-editorial flex items-center gap-1.5 text-ink">
                <Compass className="h-3.5 w-3.5 text-cobalt" />
                Melhores Caminhos · Meta CR ≥ {inteligencia.meta_cr.toFixed(1)}
              </span>
              {inteligencia.media_necessaria_meta !== null && (
                <span className="tabular-nums-mono text-xs font-semibold text-cobalt">
                  Média alvo: {inteligencia.media_necessaria_meta.toFixed(2)}
                </span>
              )}
            </div>
            <ul className="space-y-1">
              {inteligencia.recomendacoes.map((rec) => (
                <li key={rec} className="font-serif text-xs sm:text-sm text-ink">
                  • {rec}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <button
              type="button"
              onClick={onGoToSimulator}
              className="inline-flex items-center gap-2 bg-ink px-4 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.16em] text-paper-light transition-colors hover:bg-cobalt"
            >
              Simular Notas & Cenários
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
              {resumoCR.carga_horaria_total}h integralizadas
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
          {inteligencia.resumo_situacao}
        </span>
        <span className="tabular-nums-mono text-[11px] text-graphite">
          {perfil.total_disciplinas} disciplinas · {inteligencia.carga_horaria_restante}h restantes
        </span>
      </div>
    </div>
  );
}
