import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import type { DisciplinaAtualSimulada } from "../types/academic";
import { NumberTicker } from "./NumberTicker";
import { StatusBadge } from "./StatusBadge";

interface BoardSimulatorProps {
  disciplinas: DisciplinaAtualSimulada[];
  periodoEmCurso: string | null;
  sugestaoProximoPeriodo: string;
  onChangeNota: (
    disciplinaId: number,
    nota1gq: number | null,
    nota2gq: number | null
  ) => void;
  onAddDisciplina: (periodo: string) => void;
}

function parseNota(valor: string): number | null {
  const limpo = valor.trim().replace(",", ".");
  if (limpo === "" || limpo === ".") return null;
  const num = Number(limpo);
  if (Number.isNaN(num)) return null;
  return Math.max(0, Math.min(10, Math.round(num * 100) / 100));
}

interface GradeInputProps {
  value: number | null;
  label: string;
  onCommit: (next: number | null) => void;
}

function GradeInput({ value, label, onCommit }: GradeInputProps) {
  const [draft, setDraft] = useState(value !== null ? String(value) : "");
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(value !== null ? String(value) : "");
    }
  }, [value, focused]);

  return (
    <input
      type="text"
      inputMode="decimal"
      placeholder="—"
      value={draft}
      onFocus={() => setFocused(true)}
      onBlur={() => {
        setFocused(false);
        const parsed = parseNota(draft);
        setDraft(parsed !== null ? String(parsed) : "");
        onCommit(parsed);
      }}
      onChange={(e) => {
        const raw = e.target.value;
        if (!/^[0-9]*[.,]?[0-9]{0,2}$/.test(raw)) return;
        setDraft(raw);
        if (raw === "" || raw.endsWith(".") || raw.endsWith(",")) {
          if (raw === "") onCommit(null);
          return;
        }
        const parsed = parseNota(raw);
        onCommit(parsed);
      }}
      aria-label={label}
      className="tabular-nums-mono w-16 border-b border-ink/40 bg-transparent px-1 py-1 text-center text-base font-semibold text-ink outline-none transition-colors focus:border-cobalt focus:bg-cobalt/5"
    />
  );
}

export function BoardSimulator({
  disciplinas,
  periodoEmCurso,
  sugestaoProximoPeriodo,
  onChangeNota,
  onAddDisciplina,
}: BoardSimulatorProps) {
  const acessiveis = disciplinas.filter(
    (d) =>
      d.simulacao.classificacao === "acessivel" ||
      d.simulacao.classificacao === "aprovado_media"
  ).length;
  const foco = disciplinas.filter((d) => d.simulacao.classificacao === "foco").length;
  const emFinal = disciplinas.filter(
    (d) =>
      d.simulacao.classificacao === "final" ||
      d.simulacao.classificacao === "em_final"
  ).length;

  return (
    <div className="flex h-full flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <span className="inline-block h-2 w-6 bg-botanical" />
            <span className="caption-editorial text-ink">
              Part. 02 — Período Atual & Simulador
            </span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Simulador 1GQ / 2GQ
          </h2>
          <p className="font-serif text-sm italic text-graphite">
            Média ponderada: (1GQ × 2 + 2GQ × 3) ÷ 5
            {periodoEmCurso ? ` · Em curso: ${periodoEmCurso}` : " · Disciplinas matriculadas"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-botanical" />
            <span className="caption-editorial text-[10px]">
              Acessível <strong className="tabular-nums-mono text-ink">{acessiveis}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-ochre" />
            <span className="caption-editorial text-[10px]">
              Foco <strong className="tabular-nums-mono text-ink">{foco}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 bg-editorial" />
            <span className="caption-editorial text-[10px]">
              Final <strong className="tabular-nums-mono text-ink">{emFinal}</strong>
            </span>
          </div>
          <button
            type="button"
            data-no-drag="true"
            onClick={() => onAddDisciplina(periodoEmCurso ?? sugestaoProximoPeriodo)}
            className="inline-flex items-center gap-1.5 border border-ink px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-ink hover:text-paper-light"
          >
            <Plus className="h-3 w-3" />
            Adicionar em {periodoEmCurso ?? sugestaoProximoPeriodo}
          </button>
        </div>
      </div>

      {/* Tabela editorial com rolagem interna vertical e horizontal */}
      <div
        data-vertical-scroll="true"
        data-no-drag="true"
        className="editorial-scroll flex-1 overflow-auto pr-1"
      >
        {disciplinas.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 border border-dashed border-ink/25 p-10">
            <p className="font-serif text-base italic text-graphite">
              Nenhuma disciplina matriculada encontrada para o período vigente.
            </p>
            <button
              type="button"
              onClick={() => onAddDisciplina(periodoEmCurso ?? sugestaoProximoPeriodo)}
              className="inline-flex items-center gap-2 bg-ink px-4 py-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-paper-light transition-colors hover:bg-cobalt"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar disciplina em {periodoEmCurso ?? sugestaoProximoPeriodo}
            </button>
          </div>
        ) : (
          <div className="w-full min-w-[680px]">
            <div className="grid grid-cols-12 gap-3 border-b border-ink/40 pb-2.5 caption-editorial text-[10px]">
              <div className="col-span-4">Disciplina</div>
              <div className="col-span-1 text-center">1GQ (×2)</div>
              <div className="col-span-1 text-center">2GQ (×3)</div>
              <div className="col-span-2 text-right">2GQ Mínimo / Média</div>
              <div className="col-span-4 text-right">Diagnóstico</div>
            </div>

            {disciplinas.map((item) => {
              const sim = item.simulacao;
              const temAmbas = item.nota_1gq !== null && item.nota_2gq !== null;

              const barColor =
                sim.classificacao === "acessivel" ||
                sim.classificacao === "aprovado_media"
                  ? "bg-botanical"
                  : sim.classificacao === "foco"
                  ? "bg-ochre"
                  : sim.classificacao === "final" ||
                    sim.classificacao === "em_final"
                  ? "bg-editorial"
                  : "bg-ink/15";

              return (
                <div
                  key={item.id}
                  className="group relative grid grid-cols-12 items-center gap-3 border-b border-ink/15 py-4 transition-colors hover:bg-paper-light/70"
                >
                  <span className={`absolute left-0 top-3 bottom-3 w-[3px] ${barColor}`} />

                  <div className="col-span-4 pl-3 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="tabular-nums-mono text-[11px] font-semibold text-graphite">
                        {item.codigo}
                      </span>
                      <span className="tabular-nums-mono text-[10px] text-graphite/70">
                        {item.carga_horaria}h · {item.creditos}cr
                      </span>
                    </div>
                    <p className="font-display text-sm sm:text-base font-semibold text-ink truncate">
                      {item.nome}
                    </p>
                  </div>

                  <div className="col-span-1 flex justify-center">
                    <GradeInput
                      value={item.nota_1gq}
                      label={`Nota 1GQ de ${item.nome}`}
                      onCommit={(next) => onChangeNota(item.id, next, item.nota_2gq)}
                    />
                  </div>

                  <div className="col-span-1 flex justify-center">
                    <GradeInput
                      value={item.nota_2gq}
                      label={`Nota 2GQ de ${item.nome}`}
                      onCommit={(next) => onChangeNota(item.id, item.nota_1gq, next)}
                    />
                  </div>

                  <div className="col-span-2 text-right">
                    {temAmbas && sim.media_parcial !== null ? (
                      <div>
                        <span className="caption-editorial block text-[9px]">
                          Média Final
                        </span>
                        <NumberTicker
                          value={sim.media_parcial}
                          decimals={2}
                          className="text-xl font-bold text-ink"
                        />
                      </div>
                    ) : sim.nota_2gq_minima !== null ? (
                      <div>
                        <span className="caption-editorial block text-[9px]">
                          Mín. 2GQ
                        </span>
                        <NumberTicker
                          value={sim.nota_2gq_minima}
                          decimals={2}
                          className={`text-xl font-bold ${
                            sim.classificacao === "acessivel"
                              ? "text-botanical"
                              : sim.classificacao === "foco"
                              ? "text-[#9c6f16]"
                              : "text-editorial"
                          }`}
                        />
                      </div>
                    ) : (
                      <span className="tabular-nums-mono text-sm text-graphite/60">
                        —
                      </span>
                    )}
                  </div>

                  <div className="col-span-4 flex flex-col items-end gap-1.5 text-right">
                    <StatusBadge label={sim.rotulo_status} tone={sim.classificacao} />
                    <span className="font-serif text-xs text-graphite">
                      {sim.mensagem}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-3">
        <span className="caption-editorial text-[10px]">
          Cálculo instantâneo · Persistido automaticamente no banco local
        </span>
        <span className="tabular-nums-mono text-[11px] text-graphite">
          Meta de aprovação direta: 7.00
        </span>
      </div>
    </div>
  );
}
