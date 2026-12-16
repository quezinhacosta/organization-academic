import { motion } from "framer-motion";
import type { CriterioPonderacao, ResumoCR } from "../types/academic";
import { NumberTicker } from "./NumberTicker";

interface BoardEvolutionProps {
  resumoCR: ResumoCR;
  criterioCR: CriterioPonderacao;
  onChangeCriterio: (criterio: CriterioPonderacao) => void;
}

export function BoardEvolution({
  resumoCR,
  criterioCR,
  onChangeCriterio,
}: BoardEvolutionProps) {
  const serie = resumoCR.evolucao_semestres;
  const melhorSemestre =
    serie.length > 0
      ? serie.reduce((best, cur) =>
          cur.cr_semestre > best.cr_semestre ? cur : best
        )
      : null;

  // Dimensoes do grafico suico SVG
  const width = 760;
  const height = 270;
  const padLeft = 42;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 46;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const menorValor =
    serie.length > 0
      ? Math.min(...serie.flatMap((s) => [s.cr_semestre, s.cr_acumulado]))
      : 5;
  const yMin = menorValor < 5 ? Math.max(0, Math.floor(menorValor - 0.5)) : 5;
  const yMax = 10;
  const ticks: number[] = [];
  const tickStep = yMax - yMin > 6 ? 2 : 1;
  for (let t = yMin; t <= yMax; t += tickStep) {
    ticks.push(t);
  }
  if (!ticks.includes(7)) ticks.push(7);
  ticks.sort((a, b) => a - b);

  const toY = (val: number) => {
    const clamped = Math.max(yMin, Math.min(yMax, val));
    return padTop + ((yMax - clamped) / (yMax - yMin)) * plotH;
  };

  const stepX = serie.length > 0 ? plotW / serie.length : plotW;
  const barWidth = Math.min(54, Math.max(16, stepX * 0.44));
  const compactLabels = serie.length >= 9;

  const linePath = serie
    .map((item, idx) => {
      const cx = padLeft + idx * stepX + stepX / 2;
      const cy = toY(item.cr_acumulado);
      return `${idx === 0 ? "M" : "L"} ${cx} ${cy}`;
    })
    .join(" ");

  return (
    <div className="flex h-full flex-col justify-between gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <span className="inline-block h-2 w-6 bg-cobalt" />
            <span className="caption-editorial text-ink">
              Part. 03 — Desempenho & Integralização
            </span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Evolução do Coeficiente
          </h2>
          <p className="font-serif text-sm italic text-graphite">
            Série histórica do CR semestral (barras) e acumulado (linha contínua).
          </p>
        </div>

        <div className="flex items-center border border-ink">
          <button
            type="button"
            onClick={() => onChangeCriterio("carga_horaria")}
            className={`px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
              criterioCR === "carga_horaria"
                ? "bg-ink text-paper-light"
                : "text-graphite hover:text-ink"
            }`}
          >
            Por Carga Horária
          </button>
          <button
            type="button"
            onClick={() => onChangeCriterio("creditos")}
            className={`px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
              criterioCR === "creditos"
                ? "bg-ink text-paper-light"
                : "text-graphite hover:text-ink"
            }`}
          >
            Por Créditos
          </button>
        </div>
      </div>

      {/* Grafico minimalista de estilo suico */}
      <div className="grid flex-1 grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 flex flex-col justify-center">
          <div className="border border-ink/20 bg-paper-light/70 p-4 sm:p-6">
            {serie.length === 0 ? (
              <div className="flex h-56 items-center justify-center">
                <p className="font-serif text-sm italic text-graphite">
                  Sem semestres concluídos suficientes para plotar o gráfico.
                </p>
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${width} ${height}`}
                className="h-auto w-full overflow-visible text-ink"
                role="img"
                aria-label="Gráfico de evolução do Coeficiente de Rendimento por semestre"
              >
                {/* Linhas de grade horizontais */}
                {ticks.map((tick) => {
                  const y = toY(tick);
                  const isMeta = tick === 7;
                  return (
                    <g key={tick}>
                      <line
                        x1={padLeft}
                        x2={width - padRight}
                        y1={y}
                        y2={y}
                        stroke={isMeta ? "#2E8B57" : "currentColor"}
                        strokeOpacity={isMeta ? 0.55 : 0.12}
                        strokeWidth={isMeta ? 1 : 0.75}
                        strokeDasharray={isMeta ? "4 4" : undefined}
                      />
                      <text
                        x={padLeft - 10}
                        y={y + 3.5}
                        textAnchor="end"
                        className="fill-graphite font-mono text-[10px]"
                      >
                        {tick.toFixed(0)}
                      </text>
                    </g>
                  );
                })}

                {/* Barras de CR isolado do semestre */}
                {serie.map((item, idx) => {
                  const cx = padLeft + idx * stepX + stepX / 2;
                  const topY = toY(item.cr_semestre);
                  const barH = Math.max(2, padTop + plotH - topY);

                  return (
                    <g key={item.periodo}>
                      <motion.rect
                        initial={{ height: 0, y: padTop + plotH }}
                        animate={{ height: barH, y: topY }}
                        transition={{ duration: 0.45, delay: idx * 0.06 }}
                        x={cx - barWidth / 2}
                        width={barWidth}
                        fill="currentColor"
                        fillOpacity={0.16}
                      />
                      <text
                        x={cx}
                        y={topY - 7}
                        textAnchor="middle"
                        className={`fill-ink font-mono font-semibold ${
                          compactLabels ? "text-[8.5px]" : "text-[10px]"
                        }`}
                      >
                        {item.cr_semestre.toFixed(compactLabels ? 1 : 2)}
                      </text>
                      <text
                        x={cx}
                        y={height - 14}
                        textAnchor="middle"
                        transform={
                          compactLabels ? `rotate(-25 ${cx} ${height - 14})` : undefined
                        }
                        className={`fill-graphite font-mono ${
                          compactLabels ? "text-[8.5px]" : "text-[10px]"
                        }`}
                      >
                        {item.periodo}
                      </text>
                    </g>
                  );
                })}

                {/* Linha do CR acumulado */}
                {serie.length > 1 && (
                  <motion.path
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.6 }}
                    fill="none"
                    stroke="#1E62D0"
                    strokeWidth={2.2}
                    d={linePath}
                  />
                )}

                {serie.map((item, idx) => {
                  const cx = padLeft + idx * stepX + stepX / 2;
                  const cy = toY(item.cr_acumulado);
                  return (
                    <circle
                      key={`dot-${item.periodo}`}
                      cx={cx}
                      cy={cy}
                      r={3.8}
                      fill="rgb(var(--color-paper-light))"
                      stroke="#1E62D0"
                      strokeWidth={2}
                    />
                  );
                })}
              </svg>
            )}
          </div>
        </div>

        {/* Painel de integralizacao */}
        <div className="lg:col-span-4 flex flex-col gap-6 border-l border-ink/15 lg:pl-8">
          <div className="space-y-2">
            <span className="caption-editorial block">Integralização Curricular</span>
            <NumberTicker
              value={resumoCR.percentual_integralizado}
              decimals={1}
              suffix="%"
              className="text-5xl font-bold tracking-tight text-ink"
            />
            <div className="h-2.5 w-full bg-ink/10 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${resumoCR.percentual_integralizado}%` }}
                transition={{ duration: 0.7, ease: "easeOut" }}
                className="h-full bg-cobalt"
              />
            </div>
            <p className="tabular-nums-mono text-xs text-graphite">
              {resumoCR.carga_horaria_concluida}h / {resumoCR.carga_horaria_total}h ·{" "}
              {resumoCR.creditos_concluidos} / {resumoCR.creditos_total} créditos
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-ink/20 pt-5">
            <div>
              <span className="caption-editorial text-[10px] block">
                Melhor Semestre
              </span>
              <span className="tabular-nums-mono text-lg font-bold text-ink">
                {melhorSemestre ? melhorSemestre.periodo : "—"}
              </span>
              <span className="block tabular-nums-mono text-xs text-botanical">
                {melhorSemestre
                  ? `CR ${melhorSemestre.cr_semestre.toFixed(2)}`
                  : "Sem dados"}
              </span>
            </div>
            <div>
              <span className="caption-editorial text-[10px] block">
                Disciplinas no CR
              </span>
              <span className="tabular-nums-mono text-lg font-bold text-ink">
                {resumoCR.total_disciplinas_consideradas}
              </span>
              <span className="block font-serif text-xs text-graphite">
                Dispensadas ignoradas
              </span>
            </div>
          </div>

          <div className="border-t border-ink/20 pt-4 space-y-2">
            <span className="caption-editorial text-[10px] block">
              Projeção de Cenários ({resumoCR.inteligencia.carga_horaria_restante}h restantes)
            </span>
            {resumoCR.inteligencia.cenarios.length > 0 ? (
              <div className="grid grid-cols-3 gap-2">
                {resumoCR.inteligencia.cenarios.map((cen) => (
                  <div
                    key={cen.rotulo}
                    className="border border-ink/20 bg-paper-light/80 p-2 text-center"
                  >
                    <span className="caption-editorial text-[9px] block">
                      {cen.rotulo}
                    </span>
                    <span className="tabular-nums-mono text-[10px] text-graphite block">
                      Média {cen.media_futura.toFixed(1)}
                    </span>
                    <span
                      className={`tabular-nums-mono text-sm font-bold ${
                        cen.cr_projetado >= 8.0 ? "text-botanical" : "text-cobalt"
                      }`}
                    >
                      {cen.cr_projetado.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-graphite font-serif">
                <span className="inline-block h-2 w-2 bg-botanical mr-2" />
                Linha tracejada verde indica média 7,00.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-3">
        <span className="caption-editorial text-[10px]">
          Critério ativo: {criterioCR === "carga_horaria" ? "Carga Horária" : "Créditos"}
        </span>
        <span className="tabular-nums-mono text-[11px] text-graphite">
          {serie.length} semestres avaliados
        </span>
      </div>
    </div>
  );
}
