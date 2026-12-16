import { useEffect, useMemo, useState } from "react";
import { CalendarPlus, GripVertical, Pencil, Plus, Search, Trash2 } from "lucide-react";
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
  onMovePeriodo: (disciplinaId: number, novoPeriodo: string) => Promise<void>;
  onDeleteAtividade: (id: number) => Promise<void>;
}

const FILTROS_SITUACAO: Array<"TODAS" | SituacaoDisciplina> = [
  "TODAS",
  "APROVADO",
  "MATRICULADO",
  "REPROVADO",
  "DISPENSADO",
];

const STORAGE_SEMESTRES_KEY = "ia_semestres_extras";
const STORAGE_ORDEM_KEY = "ia_ordem_disciplinas";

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
  onMovePeriodo,
  onDeleteAtividade,
}: BoardArchiveProps) {
  const [aba, setAba] = useState<"disciplinas" | "atividades">("disciplinas");
  const [busca, setBusca] = useState("");
  const [filtroSituacao, setFiltroSituacao] = useState<"TODAS" | SituacaoDisciplina>("TODAS");
  const [filtroPeriodo, setFiltroPeriodo] = useState("TODOS");
  const [confirmarExclusaoId, setConfirmarExclusaoId] = useState<number | null>(null);

  // Semestres adicionados manualmente (mesmo antes de terem disciplinas)
  const [semestresExtras, setSemestresExtras] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SEMESTRES_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [criandoSemestre, setCriandoSemestre] = useState(false);
  const [novoSemestreInput, setNovoSemestreInput] = useState("");
  const [erroSemestre, setErroSemestre] = useState<string | null>(null);

  // Ordem personalizada intra-semestre
  const [ordemPorPeriodo, setOrdemPorPeriodo] = useState<Record<string, number[]>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ORDEM_KEY);
      return raw ? (JSON.parse(raw) as Record<string, number[]>) : {};
    } catch {
      return {};
    }
  });

  // Estado de Drag & Drop
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dropTargetPeriodo, setDropTargetPeriodo] = useState<string | null>(null);
  const [dropOverDisc, setDropOverDisc] = useState<{
    id: number;
    position: "top" | "bottom";
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SEMESTRES_KEY, JSON.stringify(semestresExtras));
    } catch {
      // ignora erro de storage
    }
  }, [semestresExtras]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ORDEM_KEY, JSON.stringify(ordemPorPeriodo));
    } catch {
      // ignora erro de storage
    }
  }, [ordemPorPeriodo]);

  const totalHorasAtividades = useMemo(
    () => atividades.reduce((acc, a) => acc + a.carga_horaria, 0),
    [atividades]
  );

  const periodosDisponiveis = useMemo(() => {
    return Array.from(
      new Set([...disciplinas.map((d) => d.periodo), ...semestresExtras])
    ).sort();
  }, [disciplinas, semestresExtras]);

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

    // Inclui semestres extras vazios quando nao ha busca nem filtro de situacao ativo
    if (!busca.trim() && filtroSituacao === "TODAS") {
      for (const sem of semestresExtras) {
        if (filtroPeriodo === "TODOS" || filtroPeriodo === sem) {
          map.set(sem, []);
        }
      }
    }

    for (const d of filtradas) {
      const lista = map.get(d.periodo) ?? [];
      lista.push(d);
      map.set(d.periodo, lista);
    }

    // Aplica ordenacao customizada dentro de cada semestre
    for (const [periodo, lista] of map.entries()) {
      const ordem = ordemPorPeriodo[periodo];
      if (ordem && ordem.length > 0) {
        lista.sort((a, b) => {
          const idxA = ordem.indexOf(a.id);
          const idxB = ordem.indexOf(b.id);
          if (idxA === -1 && idxB === -1) return a.codigo.localeCompare(b.codigo);
          if (idxA === -1) return 1;
          if (idxB === -1) return -1;
          return idxA - idxB;
        });
      }
    }

    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtradas, semestresExtras, busca, filtroSituacao, filtroPeriodo, ordemPorPeriodo]);

  const handleAdicionarSemestre = (e: React.FormEvent) => {
    e.preventDefault();
    const limpo = novoSemestreInput.trim();
    if (!/^\d{4}\.[12]$/.test(limpo)) {
      setErroSemestre("Use o formato YYYY.1 ou YYYY.2 (ex: 2026.1).");
      return;
    }
    if (!periodosDisponiveis.includes(limpo)) {
      setSemestresExtras((prev) => [...prev, limpo]);
    }
    setNovoSemestreInput("");
    setErroSemestre(null);
    setCriandoSemestre(false);
  };

  const limparDrag = () => {
    setDraggingId(null);
    setDropTargetPeriodo(null);
    setDropOverDisc(null);
  };

  const reordenarNoPeriodo = (
    periodo: string,
    draggedId: number,
    targetId?: number,
    position: "top" | "bottom" = "bottom"
  ) => {
    const idsAtuais = (agrupadas.find(([p]) => p === periodo)?.[1] ?? [])
      .map((d) => d.id)
      .filter((id) => id !== draggedId);

    if (targetId !== undefined && targetId !== draggedId) {
      const idx = idsAtuais.indexOf(targetId);
      if (idx !== -1) {
        const insertAt = position === "top" ? idx : idx + 1;
        idsAtuais.splice(insertAt, 0, draggedId);
      } else {
        idsAtuais.push(draggedId);
      }
    } else {
      idsAtuais.push(draggedId);
    }

    setOrdemPorPeriodo((prev) => ({
      ...prev,
      [periodo]: idsAtuais,
    }));
  };

  const handleDropNoSemestre = async (
    targetPeriodo: string,
    targetDiscId?: number,
    position: "top" | "bottom" = "bottom"
  ) => {
    if (draggingId === null) return;
    const origem = disciplinas.find((d) => d.id === draggingId);
    const movedId = draggingId;
    limparDrag();

    if (!origem) return;

    if (origem.periodo === targetPeriodo) {
      reordenarNoPeriodo(targetPeriodo, movedId, targetDiscId, position);
      return;
    }

    // Move para outro semestre e posiciona na lista do destino
    reordenarNoPeriodo(targetPeriodo, movedId, targetDiscId, position);
    await onMovePeriodo(movedId, targetPeriodo);
  };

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

        <div className="flex flex-wrap items-center gap-2.5" data-no-drag="true">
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
            <>
              <button
                type="button"
                onClick={() => {
                  setCriandoSemestre((v) => !v);
                  setErroSemestre(null);
                }}
                className="inline-flex items-center gap-1.5 border border-ink px-3 py-2 font-display text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-ink/5"
              >
                <CalendarPlus className="h-3.5 w-3.5" />
                Novo Semestre
              </button>
              <button
                type="button"
                onClick={() =>
                  onCreate(filtroPeriodo !== "TODOS" ? filtroPeriodo : undefined)
                }
                className="inline-flex items-center gap-2 bg-ink px-4 py-2 font-display text-[10.5px] font-semibold uppercase tracking-[0.14em] text-paper-light transition-colors hover:bg-cobalt"
              >
                <Plus className="h-3.5 w-3.5" />
                {filtroPeriodo !== "TODOS"
                  ? `Adicionar em ${filtroPeriodo}`
                  : "Nova Disciplina"}
              </button>
            </>
          )}
        </div>
      </div>

      {aba === "disciplinas" && criandoSemestre && (
        <form
          onSubmit={handleAdicionarSemestre}
          data-no-drag="true"
          className="flex flex-wrap items-center justify-between gap-3 border border-ink/30 bg-paper-light px-4 py-2.5"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="caption-editorial text-[10px] text-ink">
              Criar semestre:
            </span>
            <input
              autoFocus
              value={novoSemestreInput}
              onChange={(e) => {
                setNovoSemestreInput(e.target.value);
                setErroSemestre(null);
              }}
              placeholder="Ex: 2026.1"
              className="tabular-nums-mono w-28 border-b border-ink/50 bg-transparent py-1 text-sm font-semibold text-ink outline-none focus:border-cobalt"
            />
            {erroSemestre && (
              <span className="font-serif text-xs text-editorial">{erroSemestre}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCriandoSemestre(false)}
              className="border border-ink/30 px-3 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.12em] text-ink"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="bg-cobalt px-3 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.12em] text-paper-light"
            >
              Adicionar Semestre
            </button>
          </div>
        </form>
      )}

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

          {/* Lista agrupada por periodo com Drag & Drop */}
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
              agrupadas.map(([periodo, itens]) => {
                const isDropTarget = dropTargetPeriodo === periodo;
                return (
                  <div
                    key={periodo}
                    onDragOver={(e) => {
                      if (draggingId === null) return;
                      e.preventDefault();
                      setDropTargetPeriodo(periodo);
                    }}
                    onDragLeave={(e) => {
                      if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                        if (dropTargetPeriodo === periodo) setDropTargetPeriodo(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      void handleDropNoSemestre(periodo);
                    }}
                    className={`space-y-1 transition-colors ${
                      isDropTarget ? "bg-cobalt/[0.04] ring-1 ring-cobalt/40 p-1.5 -m-1.5" : ""
                    }`}
                  >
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

                    {itens.length === 0 ? (
                      <div className="border border-dashed border-ink/20 py-4 text-center font-serif text-xs italic text-graphite">
                        Semestre vazio — arraste uma disciplina para cá ou clique em &ldquo;Adicionar em {periodo}&rdquo;.
                      </div>
                    ) : (
                      itens.map((disc) => {
                        const mediaPrevia =
                          disc.media_final === null &&
                          disc.nota_1gq !== null &&
                          disc.nota_2gq !== null
                            ? calcularMediaPonderada(disc.nota_1gq, disc.nota_2gq)
                            : null;
                        const mediaExibida = disc.media_final ?? mediaPrevia;
                        const confirmando = confirmarExclusaoId === disc.id;
                        const isDraggingThis = draggingId === disc.id;
                        const isOverTop =
                          dropOverDisc?.id === disc.id && dropOverDisc.position === "top";
                        const isOverBottom =
                          dropOverDisc?.id === disc.id && dropOverDisc.position === "bottom";

                        return (
                          <div
                            key={disc.id}
                            draggable
                            onDragStart={(e) => {
                              e.stopPropagation();
                              e.dataTransfer.effectAllowed = "move";
                              e.dataTransfer.setData("text/plain", String(disc.id));
                              setDraggingId(disc.id);
                            }}
                            onDragOver={(e) => {
                              if (draggingId === null || draggingId === disc.id) return;
                              e.preventDefault();
                              e.stopPropagation();
                              const rect = e.currentTarget.getBoundingClientRect();
                              const midY = rect.top + rect.height / 2;
                              setDropTargetPeriodo(periodo);
                              setDropOverDisc({
                                id: disc.id,
                                position: e.clientY < midY ? "top" : "bottom",
                              });
                            }}
                            onDrop={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              const pos =
                                dropOverDisc?.id === disc.id
                                  ? dropOverDisc.position
                                  : "bottom";
                              void handleDropNoSemestre(periodo, disc.id, pos);
                            }}
                            onDragEnd={limparDrag}
                            className={`relative grid grid-cols-12 items-center gap-3 border-b border-ink/10 py-2.5 transition-colors cursor-grab active:cursor-grabbing ${
                              isDraggingThis
                                ? "opacity-40 bg-cobalt/5"
                                : "hover:bg-paper-light/70"
                            } ${isOverTop ? "border-t-2 border-t-cobalt" : ""} ${
                              isOverBottom ? "border-b-2 border-b-cobalt" : ""
                            }`}
                          >
                            <div className="col-span-2 sm:col-span-1 flex items-center gap-1.5 min-w-0">
                              <GripVertical className="h-3.5 w-3.5 shrink-0 text-graphite/50" />
                              <span className="tabular-nums-mono text-xs font-semibold text-graphite truncate">
                                {disc.codigo}
                              </span>
                            </div>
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
                              title={
                                mediaPrevia !== null
                                  ? "Prévia calculada via 1GQ/2GQ"
                                  : undefined
                              }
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
                      })
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ink/15 pt-2.5">
            <span className="caption-editorial text-[10px]">
              Exibindo{" "}
              <strong className="tabular-nums-mono text-ink">{filtradas.length}</strong>{" "}
              de{" "}
              <strong className="tabular-nums-mono text-ink">{disciplinas.length}</strong>{" "}
              registros
            </span>
            <span className="font-serif text-xs italic text-graphite">
              Arraste disciplinas pelo ícone lateral para reorganizar ou mover de semestre.
            </span>
          </div>
        </>
      )}
    </div>
  );
}
