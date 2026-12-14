import { motion } from "framer-motion";
import type { Classificacao2GQ, SituacaoDisciplina } from "../types/academic";

interface StatusBadgeProps {
  label: string;
  tone: Classificacao2GQ | SituacaoDisciplina;
}

const TONE_MAP: Record<
  Classificacao2GQ | SituacaoDisciplina,
  { dot: string; border: string; text: string; bg: string }
> = {
  acessivel: {
    dot: "bg-botanical",
    border: "border-botanical/40",
    text: "text-botanical",
    bg: "bg-botanical/5",
  },
  aprovado_media: {
    dot: "bg-botanical",
    border: "border-botanical/40",
    text: "text-botanical",
    bg: "bg-botanical/5",
  },
  APROVADO: {
    dot: "bg-botanical",
    border: "border-botanical/40",
    text: "text-botanical",
    bg: "bg-botanical/5",
  },
  foco: {
    dot: "bg-ochre",
    border: "border-ochre/45",
    text: "text-[#9c6f16]",
    bg: "bg-ochre/10",
  },
  final: {
    dot: "bg-editorial",
    border: "border-editorial/45",
    text: "text-editorial",
    bg: "bg-editorial/5",
  },
  em_final: {
    dot: "bg-editorial",
    border: "border-editorial/45",
    text: "text-editorial",
    bg: "bg-editorial/5",
  },
  REPROVADO: {
    dot: "bg-editorial",
    border: "border-editorial/45",
    text: "text-editorial",
    bg: "bg-editorial/5",
  },
  MATRICULADO: {
    dot: "bg-cobalt",
    border: "border-cobalt/40",
    text: "text-cobalt",
    bg: "bg-cobalt/5",
  },
  DISPENSADO: {
    dot: "bg-graphite",
    border: "border-graphite/30",
    text: "text-graphite",
    bg: "bg-graphite/5",
  },
  aguardando: {
    dot: "bg-graphite/50",
    border: "border-ink/20",
    text: "text-graphite",
    bg: "bg-transparent",
  },
};

export function StatusBadge({ label, tone }: StatusBadgeProps) {
  const styles = TONE_MAP[tone];
  return (
    <motion.span
      layout
      initial={{ opacity: 0.6, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.22 }}
      className={`inline-flex items-center gap-2 border px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.14em] whitespace-nowrap ${styles.border} ${styles.text} ${styles.bg}`}
    >
      <span className={`h-1.5 w-1.5 shrink-0 ${styles.dot}`} />
      {label}
    </motion.span>
  );
}

interface VerticalRailProps {
  text: string;
}

export function VerticalRail({ text }: VerticalRailProps) {
  return (
    <div className="hidden lg:flex h-full w-10 shrink-0 items-center justify-center border-r border-ink/15 select-none">
      <span className="vertical-rail caption-editorial text-[10px] whitespace-nowrap text-graphite/80">
        {text}
      </span>
    </div>
  );
}
