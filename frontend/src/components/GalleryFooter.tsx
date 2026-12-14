import { ArrowLeft, ArrowRight } from "lucide-react";

interface GalleryFooterProps {
  activeIndex: number;
  totalSlides: number;
  progress: number;
  onNavigate: (index: number) => void;
}

export function GalleryFooter({
  activeIndex,
  totalSlides,
  progress,
  onNavigate,
}: GalleryFooterProps) {
  const widthPct = Math.max(4, Math.min(100, progress * 100));

  return (
    <footer className="fixed bottom-0 left-0 right-0 z-40 h-11 border-t border-ink bg-paper/95 px-6 backdrop-blur-sm">
      <div className="absolute top-0 left-0 h-[2px] bg-cobalt transition-all duration-150" style={{ width: `${widthPct}%` }} />

      <div className="flex h-full items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="tabular-nums-mono text-[11px] font-semibold text-ink">
            0{activeIndex + 1} / 0{totalSlides}
          </span>
          <span className="hidden sm:inline caption-editorial text-[10px]">
            Arraste, role ou use ← → para percorrer as pranchas
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => onNavigate(activeIndex - 1)}
            aria-label="Prancha anterior"
            className="flex h-7 w-7 items-center justify-center border border-ink/25 text-ink transition-colors hover:bg-ink hover:text-paper-light disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={activeIndex === totalSlides - 1}
            onClick={() => onNavigate(activeIndex + 1)}
            aria-label="Próxima prancha"
            className="flex h-7 w-7 items-center justify-center border border-ink/25 text-ink transition-colors hover:bg-ink hover:text-paper-light disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-ink"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </footer>
  );
}
