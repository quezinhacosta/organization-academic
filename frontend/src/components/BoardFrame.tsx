import type { ReactNode } from "react";
import { VerticalRail } from "./StatusBadge";

interface BoardFrameProps {
  index: number;
  partLabel: string;
  title: string;
  railText: string;
  scrollLeft: number;
  children: ReactNode;
}

export function BoardFrame({
  index,
  partLabel,
  title,
  railText,
  scrollLeft,
  children,
}: BoardFrameProps) {
  const viewportWidth = typeof window !== "undefined" ? window.innerWidth : 1280;
  const offset = scrollLeft - index * viewportWidth;
  const parallaxX = Math.max(-90, Math.min(90, offset * -0.09));

  return (
    <section
      className="relative flex h-full w-screen shrink-0 snap-start overflow-hidden pt-14 pb-11"
      aria-label={`Prancha ${partLabel}: ${title}`}
    >
      <VerticalRail text={railText} />

      <div className="relative flex flex-1 flex-col overflow-hidden px-6 py-5 sm:px-10 sm:py-7 lg:px-14">
        {/* Numero gigante de fundo com efeito parallax sutil */}
        <span
          aria-hidden="true"
          style={{ transform: `translate3d(${parallaxX}px, 0, 0)` }}
          className="pointer-events-none absolute right-6 top-2 z-0 select-none font-display text-[8.5rem] sm:text-[13rem] lg:text-[16rem] font-bold leading-none tracking-tighter text-ink/[0.045] transition-transform duration-75"
        >
          {partLabel}
        </span>

        <div className="relative z-10 flex h-full flex-col">{children}</div>
      </div>
    </section>
  );
}
