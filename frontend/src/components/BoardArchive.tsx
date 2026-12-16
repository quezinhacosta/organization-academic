import { useMemo, useState } from "react";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { calcularMediaPonderada } from "../lib/calculos";
import type {
  AtividadeComplementar,
  Disciplina,
  SituacaoDisciplina,
} from "../types/academic";
import { StatusBadge } from "./StatusBadge";

interface BoardArchiveProps {
  disciplinas: Disciplina[];
  atividades: AtividadeComplementar[];
  onCreate: (periodoInicial?: string) => void;
  onEdit: (disciplina: Disciplina) => void;
  onDelete: (id: number) => Promise<void>;
  onDeleteAtividade: (id: number) => Promise<void>;
}

const FILTROS_SITUACAO: Array<"TODAS" | SituacaoDisciplina> = [
  "TODAS",
  "APROVADO",
  "MATRICULADO",
  "REPROVADO",
  "DISPENSADO",
];

function normalizarTexto(valor: string): string {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function BoardArchive({
  disciplinas,
  atividades,
  onCreate,
  onEdit,
  onDelete,
  onDeleteAtividade,
}: BoardArchiveProps) {
  const [aba, setAba] = useState<"disciplinas" | "atividades">("disciplinas");
  const [busca, setBusca] = useState("");
  const [filtroSituacao, setFiltroSituacao] = useState<"TODAS" | SituacaoDisciplina>("TODAS");
  const [filtroPeriodo, setFiltroPeriodo] = useState("TODOS");
  const [confirmarExclusaoId, setConfirmarExclusaoId] = useState<number | null>(null);

  const totalHorasAtividades = useMemo(
    () => atividades.reduce((acc, a) => acc + a.carga_horaria, 0),
    [atividades]
  );

  const periodosDisponiveis = useMemo(() => {
    const unique = Array.from(new Set(disciplinas.map((d) => d.periodo))).sort();
    return unique;
  }, [disciplinas]);

  const filtradas = useMemo(() => {
    const termo = normalizarTexto(busca.trim());
    return disciplinas.filter((d) => {
      if (filtroSituacao !== "TODAS" && d.situacao !== filtroSituacao) return false;
      if (filtroPeriodo !== "TODOS" && d.periodo !== filtroPeriodo) return false;
      if (
        termo &&
        !normalizarTexto(d.nome).includes(termo) &&
        !normalizarTexto(d.codigo).includes(termo)
      ) {
        return false;
      }
      return true;
    });
  }, [disciplinas, busca, filtroSituacao, filtroPeriodo]);

  const agrupadas = useMemo(() => {
    const map = new Map<string, Disciplina[]>();
    for (const d of filtradas) {
      const lista = map.get(d.periodo) ?? [];
      lista.push(d);
      map.set(d.periodo, lista);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtradas]);

  return (
    <div className="flex h-full flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink pb-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <span className="inline-block h-2 w-6 bg-editorial" />
            <span className="caption-editorial text-ink">
              Part. 04 — Arquivo Histórico Completo
            </span>
          </div>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Catálogo de Disciplinas
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3" data-no-drag="true">
          <div className="flex items-center border border-ink">
            <button
              type="button"
              onClick={() => setAba("disciplinas")}
              className={`px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                aba === "disciplinas"
                  ? "bg-ink text-paper-light"
                  : "text-graphite hover:text-ink"
              }`}
            >
              Disciplinas ({disciplinas.length})
            </button>
            <button
              type="button"
              onClick={() => setAba("atividades")}
              className={`px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                aba === "atividades"
                  ? "bg-ink text-paper-light"
                  : "text-graphite hover:text-ink"
              }`}
            >
              Atividades ({atividades.length})
            </button>
          </div>

          {aba === "disciplinas" && (
            <button
              type="button"
              onClick={() =>
                onCreate(filtroPeriodo !== "TODOS" ? filtroPeriodo : undefined)
              }
              className="inline-flex items-center gap-2 bg-ink px-4 py-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-paper-light transition-colors hover:bg-cobalt"
            >
              <Plus className="h-3.5 w-3.5" />
              {filtroPeriodo !== "TODOS"
                ? `Adicionar em ${filtroPeriodo}`
                : "Nova Disciplina"}
            </button>
          )}
        </div>
      </div>

      {aba === "atividades" ? (
        <>
          <div className="grid grid-cols-12 items-center gap-3 pr-2 caption-editorial text-[9.5px] border-b border-ink/15 pb-1.5">
            <span className="col-span-3">Tipo</span>
            <span className="col-span-5">Descrição</span>
            <span className="col-span-2 text-right">Período</span>
            <span className="col-span-1 text-right">CH</span>
            <span className="col-span-1 text-right">Ações</span>
          </div>

          <div
            data-vertical-scroll="true"
            data-no-drag="true"
            className="editorial-scroll flex-1 overflow-y-auto pr-2"
          >
            {atividades.length === 0 ? (
              <div className="flex h-40 items-center justify-center border border-dashed border-ink/25">
                <p className="font-serif text-sm italic text-graphite">
                  Nenhuma atividade complementar registrada.
                </p>
              </div>
            ) : (
              atividades.map((ativ) => (
                <div
                  key={ativ.id}
                  className="grid grid-cols-12 items-center gap-3 border-b border-ink/10 py-3 hover:bg-paper-light/70 transition-colors"
                >
                  <span className="col-span-3 caption-editorial text-[10px] text-cobalt truncate">
                    {ativ.tipo}
                  </span>
                  <span className="col-span-5 font-display text-sm font-medium text-ink truncate">
                    {ativ.descricao}
                  </span>
                  <span className="col-span-2 tabular-nums-mono text-xs text-graphite text-right">
                    {ativ.data_inicio ?? "—"}
                  </span>
                  <span className="col-span-1 tabular-nums-mono text-sm font-semibold text-ink text-right">
                    {ativ.carga_horaria}h
                  </span>
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => void onDeleteAtividade(ativ.id)}
                      aria-label={`Remover ${ativ.descricao}`}
                      className="p-1 text-graphite hover:text-editorial transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-2.5">
            <span className="caption-editorial text-[10px]">
              Total extracurricular:{" "}
              <strong className="tabular-nums-mono text-ink">
                {totalHorasAtividades}h
              </strong>
            </span>
            <span className="font-serif text-xs italic text-graphite">
              Somado automaticamente à integralização curricular.
            </span>
          </div>
        </>
      ) : (
        <>

      {/* Barra de busca e filtros */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b border-ink/20 pb-3"
        data-no-drag="true"
      >
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-0 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-graphite" />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por código ou disciplina..."
            className="w-full border-b border-ink/30 bg-transparent py-1.5 pl-6 font-serif text-sm text-ink outline-none placeholder:text-graphite/60 focus:border-cobalt"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filtroPeriodo}
            onChange={(e) => setFiltroPeriodo(e.target.value)}
            className="border border-ink/30 bg-paper px-2.5 py-1 tabular-nums-mono text-[11px] text-ink outline-none focus:border-cobalt"
          >
            <option value="TODOS">Todos os períodos</option>
            {periodosDisponiveis.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <div className="flex items-center border border-ink/25 overflow-x-auto">
            {FILTROS_SITUACAO.map((sit) => (
              <button
                key={sit}
                type="button"
                onClick={() => setFiltroSituacao(sit)}
                className={`px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.12em] whitespace-nowrap transition-colors ${
                  filtroSituacao === sit
                    ? "bg-ink text-paper-light"
                    : "text-graphite hover:text-ink"
                }`}
              >
                {sit === "TODAS" ? "Todas" : sit}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cabecalho de colunas */}
      <div className="grid grid-cols-12 items-center gap-3 pr-2 caption-editorial text-[9.5px] border-b border-ink/15 pb-1.5">
        <span className="col-span-2 sm:col-span-1">Código</span>
        <span className="col-span-6 sm:col-span-5">Disciplina</span>
        <span className="hidden sm:block sm:col-span-1 text-right">CH</span>
        <span className="hidden sm:block sm:col-span-1 text-right">Créd.</span>
        <span className="col-span-2 sm:col-span-1 text-right">Média</span>
        <span className="hidden md:block md:col-span-2 text-right">Situação</span>
        <span className="col-span-2 sm:col-span-1 text-right">Ações</span>
      </div>

      {/* Lista agrupada por periodo */}
      <div
        data-vertical-scroll="true"
        data-no-drag="true"
        className="editorial-scroll flex-1 overflow-y-auto pr-2 space-y-6"
      >
        {agrupadas.length === 0 ? (
          <div className="flex h-40 items-center justify-center border border-dashed border-ink/25">
            <p className="font-serif text-sm italic text-graphite">
              Nenhuma disciplina corresponde aos filtros selecionados.
            </p>
          </div>
        ) : (
          agrupadas.map(([periodo, itens]) => (
            <div key={periodo} className="space-y-1">
              <div className="sticky top-0 z-10 flex items-center justify-between bg-paper/95 py-1.5 border-b border-ink/30 backdrop-blur-sm">
                <div className="flex items-center gap-3">
                  <span className="tabular-nums-mono text-sm font-bold text-ink">
                    {periodo}
                  </span>
                  <span className="caption-editorial text-[10px]">
                    {itens.length} {itens.length === 1 ? "disciplina" : "disciplinas"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onCreate(periodo)}
                  className="inline-flex items-center gap-1 border border-ink/25 px-2 py-0.5 font-display text-[9.5px] font-semibold uppercase tracking-[0.12em] text-ink transition-colors hover:border-cobalt hover:text-cobalt"
                >
                  <Plus className="h-3 w-3" />
                  Adicionar em {periodo}
                </button>
              </div>

              {itens.map((disc) => {
                const mediaPrevia =
                  disc.media_final === null &&
                  disc.nota_1gq !== null &&
                  disc.nota_2gq !== null
                    ? calcularMediaPonderada(disc.nota_1gq, disc.nota_2gq)
                    : null;
                const mediaExibida = disc.media_final ?? mediaPrevia;
                const confirmando = confirmarExclusaoId === disc.id;

                return (
                  <div
                    key={disc.id}
                    className="grid grid-cols-12 items-center gap-3 border-b border-ink/10 py-2.5 hover:bg-paper-light/70 transition-colors"
                  >
                    <span className="col-span-2 sm:col-span-1 tabular-nums-mono text-xs font-semibold text-graphite">
                      {disc.codigo}
                    </span>
                    <span className="col-span-6 sm:col-span-5 font-display text-sm font-medium text-ink truncate">
                      {disc.nome}
                    </span>
                    <span className="hidden sm:block sm:col-span-1 tabular-nums-mono text-xs text-graphite text-right">
                      {disc.carga_horaria}h
                    </span>
                    <span className="hidden sm:block sm:col-span-1 tabular-nums-mono text-xs text-graphite text-right">
                      {disc.creditos}cr
                    </span>
                    <span
                      title={mediaPrevia !== null ? "Prévia calculada via 1GQ/2GQ" : undefined}
                      className={`col-span-2 sm:col-span-1 tabular-nums-mono text-sm font-semibold text-right ${
                        mediaPrevia !== null ? "text-cobalt" : "text-ink"
                      }`}
                    >
                      {mediaExibida !== null ? mediaExibida.toFixed(1) : "—"}
                    </span>
                    <div className="hidden md:flex md:col-span-2 justify-end">
                      <StatusBadge label={disc.situacao} tone={disc.situacao} />
                    </div>
                    <div className="col-span-2 sm:col-span-1 flex items-center justify-end gap-1.5">
                      {confirmando ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmarExclusaoId(null);
                              void onDelete(disc.id);
                            }}
                            className="border border-editorial bg-editorial px-1.5 py-0.5 font-display text-[9px] font-semibold uppercase tracking-[0.08em] text-paper-light"
                          >
                            Sim
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmarExclusaoId(null)}
                            className="border border-ink/30 px-1.5 py-0.5 font-display text-[9px] font-semibold uppercase tracking-[0.08em] text-ink"
                          >
                            Não
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onEdit(disc)}
                            aria-label={`Editar ${disc.nome}`}
                            className="p-1 text-graphite hover:text-ink transition-colors"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmarExclusaoId(disc.id)}
                            aria-label={`Remover ${disc.nome}`}
                            className="p-1 text-graphite hover:text-editorial transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-2.5">
        <span className="caption-editorial text-[10px]">
          Exibindo <strong className="tabular-nums-mono text-ink">{filtradas.length}</strong> de{" "}
          <strong className="tabular-nums-mono text-ink">{disciplinas.length}</strong> registros
        </span>
        <span className="font-serif text-xs italic text-graphite">
          Alterações manuais recalculam imediatamente o CR e a integralização.
        </span>
      </div>
        </>
      )}
    </div>
  );
}
