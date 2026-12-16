import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import type {
  Disciplina,
  DisciplinaPayload,
  SituacaoDisciplina,
} from "../types/academic";

interface DisciplinaModalProps {
  open: boolean;
  disciplina: Disciplina | null;
  periodoPadrao: string;
  periodosExistentes?: string[];
  onClose: () => void;
  onSave: (payload: DisciplinaPayload, id?: number) => Promise<void>;
}

const SITUACOES: SituacaoDisciplina[] = [
  "APROVADO",
  "REPROVADO",
  "MATRICULADO",
  "DISPENSADO",
];

function parseDecimal(valor: string): number | null {
  const limpo = valor.trim().replace(",", ".");
  if (limpo === "") return null;
  const num = Number(limpo);
  return Number.isNaN(num) ? null : num;
}

function sugerirPeriodos(periodoPadrao: string, existentes: string[]): string[] {
  const anoAtual = new Date().getFullYear();
  const base = [
    `${anoAtual - 1}.2`,
    `${anoAtual}.1`,
    `${anoAtual}.2`,
    periodoPadrao,
    ...existentes,
  ];
  return Array.from(new Set(base.filter((p) => /^\d{4}\.[12]$/.test(p)))).sort(
    (a, b) => b.localeCompare(a)
  );
}

export function DisciplinaModal({
  open,
  disciplina,
  periodoPadrao,
  periodosExistentes = [],
  onClose,
  onSave,
}: DisciplinaModalProps) {
  const [codigo, setCodigo] = useState("");
  const [nome, setNome] = useState("");
  const [periodo, setPeriodo] = useState(periodoPadrao);
  const [cargaHoraria, setCargaHoraria] = useState("60");
  const [creditos, setCreditos] = useState("4");
  const [mediaFinal, setMediaFinal] = useState("");
  const [nota1gq, setNota1gq] = useState("");
  const [nota2gq, setNota2gq] = useState("");
  const [frequencia, setFrequencia] = useState("");
  const [situacao, setSituacao] = useState<SituacaoDisciplina>("APROVADO");
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucessoSequencial, setSucessoSequencial] = useState<string | null>(null);

  const codigoInputRef = useRef<HTMLInputElement | null>(null);

  const sugestoesPeriodo = useMemo(
    () => sugerirPeriodos(periodoPadrao, periodosExistentes).slice(0, 6),
    [periodoPadrao, periodosExistentes]
  );

  useEffect(() => {
    if (disciplina) {
      setCodigo(disciplina.codigo);
      setNome(disciplina.nome);
      setPeriodo(disciplina.periodo);
      setCargaHoraria(String(disciplina.carga_horaria));
      setCreditos(String(disciplina.creditos));
      setMediaFinal(disciplina.media_final !== null ? String(disciplina.media_final) : "");
      setNota1gq(disciplina.nota_1gq !== null ? String(disciplina.nota_1gq) : "");
      setNota2gq(disciplina.nota_2gq !== null ? String(disciplina.nota_2gq) : "");
      setFrequencia(disciplina.frequencia !== null ? String(disciplina.frequencia) : "");
      setSituacao(disciplina.situacao);
    } else {
      setCodigo("");
      setNome("");
      setPeriodo(periodoPadrao);
      setCargaHoraria("60");
      setCreditos("4");
      setMediaFinal("");
      setNota1gq("");
      setNota2gq("");
      setFrequencia("95");
      setSituacao(periodoPadrao === `${new Date().getFullYear()}.${new Date().getMonth() < 6 ? 1 : 2}` ? "MATRICULADO" : "APROVADO");
    }
    setErro(null);
    setSucessoSequencial(null);
  }, [disciplina, open, periodoPadrao]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const construirPayload = (): DisciplinaPayload => ({
    codigo: codigo.trim().toUpperCase(),
    nome: nome.trim(),
    periodo: periodo.trim(),
    carga_horaria: Number(cargaHoraria),
    creditos: Number(creditos),
    media_final: parseDecimal(mediaFinal),
    nota_1gq: parseDecimal(nota1gq),
    nota_2gq: parseDecimal(nota2gq),
    frequencia: parseDecimal(frequencia),
    situacao,
  });

  const salvar = async (continuar: boolean) => {
    setSalvando(true);
    setErro(null);
    setSucessoSequencial(null);
    try {
      const payload = construirPayload();
      await onSave(payload, disciplina?.id);
      if (continuar && !disciplina) {
        setSucessoSequencial(`${payload.codigo} adicionada em ${payload.periodo}.`);
        setCodigo("");
        setNome("");
        setMediaFinal("");
        setNota1gq("");
        setNota2gq("");
        window.setTimeout(() => codigoInputRef.current?.focus(), 20);
      } else {
        onClose();
      }
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Erro ao salvar disciplina.");
    } finally {
      setSalvando(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await salvar(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      data-no-drag="true"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="disciplina-modal-title"
        className="w-full max-w-lg border border-ink bg-paper p-6 sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-ink pb-4">
          <div>
            <span className="caption-editorial block">Registro Curricular</span>
            <h3
              id="disciplina-modal-title"
              className="font-display text-2xl font-bold text-ink"
            >
              {disciplina ? "Editar Disciplina" : `Adicionar em ${periodo}`}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal"
            className="flex h-8 w-8 items-center justify-center border border-ink/25 hover:bg-ink hover:text-paper-light"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Atalhos rapidos de periodo */}
          <div className="space-y-1.5">
            <span className="caption-editorial text-[10px] block">
              Selecionar Período Letivo
            </span>
            <div className="flex flex-wrap gap-1.5">
              {sugestoesPeriodo.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriodo(p)}
                  className={`border px-2.5 py-1 tabular-nums-mono text-[11px] font-semibold transition-colors ${
                    periodo === p
                      ? "border-ink bg-ink text-paper-light"
                      : "border-ink/25 text-graphite hover:border-ink hover:text-ink"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <label className="col-span-1 block">
              <span className="caption-editorial text-[10px]">Código</span>
              <input
                ref={codigoInputRef}
                required
                value={codigo}
                onChange={(e) => setCodigo(e.target.value)}
                placeholder="INF401"
                className="tabular-nums-mono mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 text-sm text-ink outline-none focus:border-cobalt"
              />
            </label>
            <label className="col-span-2 block">
              <span className="caption-editorial text-[10px]">Nome da Disciplina</span>
              <input
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Computação Gráfica"
                className="mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 font-display text-sm text-ink outline-none focus:border-cobalt"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <label className="block">
              <span className="caption-editorial text-[10px]">Período</span>
              <input
                required
                pattern="^\d{4}\.[12]$"
                value={periodo}
                onChange={(e) => setPeriodo(e.target.value)}
                placeholder="2026.2"
                className="tabular-nums-mono mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 text-sm text-ink outline-none focus:border-cobalt"
              />
            </label>
            <label className="block">
              <span className="caption-editorial text-[10px]">Carga Horária</span>
              <input
                required
                type="number"
                min={1}
                max={600}
                value={cargaHoraria}
                onChange={(e) => setCargaHoraria(e.target.value)}
                className="tabular-nums-mono mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 text-sm text-ink outline-none focus:border-cobalt"
              />
            </label>
            <label className="block">
              <span className="caption-editorial text-[10px]">Créditos</span>
              <input
                required
                type="number"
                min={0}
                max={20}
                value={creditos}
                onChange={(e) => setCreditos(e.target.value)}
                className="tabular-nums-mono mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 text-sm text-ink outline-none focus:border-cobalt"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <label className="block">
              <span className="caption-editorial text-[10px]">Média Final</span>
              <input
                type="text"
                inputMode="decimal"
                value={mediaFinal}
                onChange={(e) => setMediaFinal(e.target.value)}
                placeholder="—"
                className="tabular-nums-mono mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 text-sm text-ink outline-none focus:border-cobalt"
              />
            </label>
            <label className="block">
              <span className="caption-editorial text-[10px]">Frequência (%)</span>
              <input
                type="text"
                inputMode="decimal"
                value={frequencia}
                onChange={(e) => setFrequencia(e.target.value)}
                placeholder="—"
                className="tabular-nums-mono mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 text-sm text-ink outline-none focus:border-cobalt"
              />
            </label>
            <label className="block">
              <span className="caption-editorial text-[10px]">Situação</span>
              <select
                value={situacao}
                onChange={(e) => setSituacao(e.target.value as SituacaoDisciplina)}
                className="mt-1 w-full border-b border-ink/40 bg-paper py-1.5 font-display text-xs uppercase tracking-[0.08em] text-ink outline-none focus:border-cobalt"
              >
                {SITUACOES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {situacao === "MATRICULADO" && (
            <div className="grid grid-cols-2 gap-4 border-t border-ink/15 pt-3">
              <label className="block">
                <span className="caption-editorial text-[10px]">Nota 1GQ (×2)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={nota1gq}
                  onChange={(e) => setNota1gq(e.target.value)}
                  placeholder="—"
                  className="tabular-nums-mono mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 text-sm text-ink outline-none focus:border-cobalt"
                />
              </label>
              <label className="block">
                <span className="caption-editorial text-[10px]">Nota 2GQ (×3)</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={nota2gq}
                  onChange={(e) => setNota2gq(e.target.value)}
                  placeholder="—"
                  className="tabular-nums-mono mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 text-sm text-ink outline-none focus:border-cobalt"
                />
              </label>
            </div>
          )}

          {sucessoSequencial && (
            <p className="border-l-2 border-botanical pl-3 font-serif text-xs text-botanical">
              {sucessoSequencial}
            </p>
          )}
          {erro && (
            <p className="border-l-2 border-editorial pl-3 font-serif text-xs text-editorial">
              {erro}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-ink/20 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="border border-ink/30 px-4 py-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-ink hover:bg-ink/5"
            >
              Fechar
            </button>
            {!disciplina && (
              <button
                type="button"
                disabled={salvando || !codigo.trim() || !nome.trim()}
                onClick={() => void salvar(true)}
                className="inline-flex items-center gap-1.5 border border-ink px-4 py-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-ink/5 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                Salvar e adicionar outra
              </button>
            )}
            <button
              type="submit"
              disabled={salvando}
              className="bg-ink px-5 py-2 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-paper-light transition-colors hover:bg-cobalt disabled:opacity-40"
            >
              {salvando ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
