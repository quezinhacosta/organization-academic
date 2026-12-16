import { Moon, Sun } from "lucide-react";
import type { Tema } from "../hooks/useTheme";
import type { CriterioPonderacao } from "../types/academic";

const NAV_ITEMS = [
  { index: 0, code: "01", label: "Visão Geral" },
  { index: 1, code: "02", label: "1GQ / 2GQ" },
  { index: 2, code: "03", label: "Evolução" },
  { index: 3, code: "04", label: "Arquivo" },
];

interface GalleryHeaderProps {
  activeIndex: number;
  onNavigate: (index: number) => void;
  criterioCR: CriterioPonderacao;
  onChangeCriterio: (criterio: CriterioPonderacao) => void;
  rotuloSituacao?: string;
  tema: Tema;
  onToggleTema: () => void;
}

export function GalleryHeader({
  activeIndex,
  onNavigate,
  criterioCR,
  onChangeCriterio,
  rotuloSituacao,
  tema,
  onToggleTema,
}: GalleryHeaderProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-40 flex h-14 items-center justify-between border-b border-ink bg-paper/95 px-6 backdrop-blur-sm">
      <div className="flex items-center gap-4 min-w-0">
        <span className="h-2.5 w-2.5 shrink-0 bg-cobalt" />
        <span className="font-display text-xs font-bold uppercase tracking-[0.2em] whitespace-nowrap">
          Inteligência Acadêmica
        </span>
        {rotuloSituacao && (
          <span className="hidden lg:inline-block border-l border-ink/25 pl-4 font-serif text-xs italic text-graphite truncate">
            {rotuloSituacao}
          </span>
        )}
      </div>

      <nav className="flex items-center gap-1 sm:gap-2" aria-label="Navegação de pranchas">
        {NAV_ITEMS.map((item) => {
          const active = activeIndex === item.index;
          return (
            <button
              key={item.code}
              type="button"
              onClick={() => onNavigate(item.index)}
              className={`group flex items-center gap-2 px-2.5 py-1.5 transition-colors ${
                active ? "bg-ink text-paper-light" : "text-graphite hover:text-ink"
              }`}
            >
              <span className="tabular-nums-mono text-[11px] font-semibold">
                {item.code}
              </span>
              <span className="hidden md:inline font-display text-[10px] font-semibold uppercase tracking-[0.15em]">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-2">
        <div className="hidden sm:flex items-center border border-ink/30">
          <button
            type="button"
            onClick={() => onChangeCriterio("carga_horaria")}
            className={`px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
              criterioCR === "carga_horaria"
                ? "bg-ink text-paper-light"
                : "text-graphite hover:text-ink"
            }`}
          >
            CH
          </button>
          <button
            type="button"
            onClick={() => onChangeCriterio("creditos")}
            className={`px-2.5 py-1 font-display text-[10px] font-semibold uppercase tracking-[0.12em] transition-colors ${
              criterioCR === "creditos"
                ? "bg-ink text-paper-light"
                : "text-graphite hover:text-ink"
            }`}
          >
            Créd.
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleTema}
          aria-label={tema === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
          title={tema === "dark" ? "Modo claro" : "Modo escuro"}
          className="flex h-7 w-7 items-center justify-center border border-ink/30 text-ink transition-colors hover:bg-ink hover:text-paper-light"
        >
          {tema === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        </button>
      </div>
    </header>
  );
}
