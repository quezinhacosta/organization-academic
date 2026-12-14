import { useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, ArrowRight } from "lucide-react";
import type { PerfilEstudante, PerfilEstudanteUpdate } from "../types/academic";

interface MissingInfoScreenProps {
  perfil: PerfilEstudante;
  camposFaltantes: string[];
  onSave: (payload: PerfilEstudanteUpdate) => Promise<void>;
  onSkip: () => void;
}

const DESCRICAO_AVISOS: Record<string, string> = {
  disciplinas:
    "Nenhuma disciplina pôde ser extraída automaticamente do PDF. Você pode adicioná-las na Prancha 04.",
  disciplinas_matriculadas:
    "Nenhuma disciplina em curso (MATRICULADO) foi encontrada para o Simulador 1GQ/2GQ.",
  medias_incompletas:
    "Algumas disciplinas concluídas vieram sem média final e podem ser revisadas na Prancha 04.",
};

export function MissingInfoScreen({
  perfil,
  camposFaltantes,
  onSave,
  onSkip,
}: MissingInfoScreenProps) {
  const [nome, setNome] = useState(
    perfil.nome === "Não identificado" ? "" : perfil.nome
  );
  const [matricula, setMatricula] = useState(
    perfil.matricula === "PENDENTE" ? "" : perfil.matricula
  );
  const [curso, setCurso] = useState(perfil.curso);
  const [semestreIngresso, setSemestreIngresso] = useState(
    perfil.semestre_ingresso
  );
  const [cargaHorariaTotal, setCargaHorariaTotal] = useState(
    String(perfil.carga_horaria_total)
  );
  const [creditosTotal, setCreditosTotal] = useState(
    String(perfil.creditos_total)
  );
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const faltaNome = camposFaltantes.includes("nome");
  const faltaMatricula = camposFaltantes.includes("matricula");
  const faltaCurso = camposFaltantes.includes("curso");
  const faltaIngresso = camposFaltantes.includes("semestre_ingresso");

  const avisosDisciplinas = camposFaltantes
    .filter((c) => c in DESCRICAO_AVISOS)
    .map((c) => DESCRICAO_AVISOS[c]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSalvando(true);
    setErro(null);
    try {
      const payload: PerfilEstudanteUpdate = {};
      if (nome.trim()) payload.nome = nome.trim();
      if (matricula.trim()) payload.matricula = matricula.trim();
      if (curso.trim()) payload.curso = curso.trim();
      if (semestreIngresso.trim()) payload.semestre_ingresso = semestreIngresso.trim();
      if (Number(cargaHorariaTotal) > 0)
        payload.carga_horaria_total = Number(cargaHorariaTotal);
      if (Number(creditosTotal) > 0)
        payload.creditos_total = Number(creditosTotal);

      await onSave(payload);
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : "Não foi possível salvar as informações."
      );
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="relative flex h-screen w-screen flex-col items-center justify-center overflow-y-auto bg-paper px-6 py-10 text-ink">
      <div className="paper-noise" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-full max-w-2xl border border-ink bg-paper p-6 sm:p-10"
      >
        <div className="space-y-2 border-b border-ink pb-5">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="h-4 w-4 text-ochre" />
            <span className="caption-editorial text-ink">
              Revisão de Extração — Dados Pendentes
            </span>
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink">
            Faltam algumas informações
          </h1>
          <p className="font-serif text-sm italic text-graphite">
            Complete os campos abaixo agora ou deixe para depois e explore a galeria
            normalmente.
          </p>
        </div>

        {avisosDisciplinas.length > 0 && (
          <div className="mt-5 space-y-2 border-l-2 border-ochre bg-ochre/5 p-3.5">
            {avisosDisciplinas.map((aviso) => (
              <p key={aviso} className="font-serif text-xs text-ink">
                • {aviso}
              </p>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="caption-editorial text-[10px]">
                Nome completo {faltaNome && <strong className="text-editorial">*</strong>}
              </span>
              <input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome completo"
                className="mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 font-display text-sm text-ink outline-none focus:border-cobalt"
              />
            </label>

            <label className="block">
              <span className="caption-editorial text-[10px]">
                Matrícula {faltaMatricula && <strong className="text-editorial">*</strong>}
              </span>
              <input
                value={matricula}
                onChange={(e) => setMatricula(e.target.value)}
                placeholder="Ex: 2024100123-4"
                className="tabular-nums-mono mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 text-sm text-ink outline-none focus:border-cobalt"
              />
            </label>

            <label className="block sm:col-span-2">
              <span className="caption-editorial text-[10px]">
                Curso {faltaCurso && <strong className="text-editorial">*</strong>}
              </span>
              <input
                value={curso}
                onChange={(e) => setCurso(e.target.value)}
                placeholder="Ciência da Computação"
                className="mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 font-display text-sm text-ink outline-none focus:border-cobalt"
              />
            </label>

            <label className="block">
              <span className="caption-editorial text-[10px]">
                Semestre de ingresso{" "}
                {faltaIngresso && <strong className="text-editorial">*</strong>}
              </span>
              <input
                pattern="^\d{4}\.[12]$"
                value={semestreIngresso}
                onChange={(e) => setSemestreIngresso(e.target.value)}
                placeholder="2024.1"
                className="tabular-nums-mono mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 text-sm text-ink outline-none focus:border-cobalt"
              />
            </label>

            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="caption-editorial text-[10px]">CH Total</span>
                <input
                  type="number"
                  min={1}
                  max={10000}
                  value={cargaHorariaTotal}
                  onChange={(e) => setCargaHorariaTotal(e.target.value)}
                  className="tabular-nums-mono mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 text-sm text-ink outline-none focus:border-cobalt"
                />
              </label>
              <label className="block">
                <span className="caption-editorial text-[10px]">Créditos Tot.</span>
                <input
                  type="number"
                  min={1}
                  max={600}
                  value={creditosTotal}
                  onChange={(e) => setCreditosTotal(e.target.value)}
                  className="tabular-nums-mono mt-1 w-full border-b border-ink/40 bg-transparent py-1.5 text-sm text-ink outline-none focus:border-cobalt"
                />
              </label>
            </div>
          </div>

          {erro && (
            <p className="border-l-2 border-editorial pl-3 font-serif text-xs text-editorial">
              {erro}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/20 pt-5">
            <button
              type="button"
              onClick={onSkip}
              disabled={salvando}
              className="border border-ink/30 px-4 py-2.5 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:bg-ink/5"
            >
              Deixar para depois
            </button>

            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-2 bg-ink px-5 py-2.5 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-paper-light transition-colors hover:bg-cobalt disabled:opacity-40"
            >
              {salvando ? "Salvando..." : "Salvar e continuar"}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
