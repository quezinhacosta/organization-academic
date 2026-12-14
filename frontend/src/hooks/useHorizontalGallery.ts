import { useCallback, useEffect, useRef, useState } from "react";

interface UseHorizontalGalleryOptions {
  totalSlides: number;
}

export function useHorizontalGallery({ totalSlides }: UseHorizontalGalleryOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const isDraggingRef = useRef(false);
  const startXRef = useRef(0);
  const startScrollLeftRef = useRef(0);
  const velocityRef = useRef(0);
  const lastXRef = useRef(0);
  const lastTimeRef = useRef(0);
  const momentumFrameRef = useRef<number | null>(null);

  const scrollToSlide = useCallback(
    (index: number) => {
      const container = containerRef.current;
      if (!container) return;
      const clamped = Math.max(0, Math.min(totalSlides - 1, index));
      container.scrollTo({
        left: clamped * container.clientWidth,
        behavior: "smooth",
      });
    },
    [totalSlides]
  );

  // Atualiza indice e progresso continuo
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const maxScroll = Math.max(1, container.scrollWidth - container.clientWidth);
      const current = container.scrollLeft;
      setScrollLeft(current);
      setProgress(Math.max(0, Math.min(1, current / maxScroll)));
      const idx = Math.round(current / Math.max(1, container.clientWidth));
      setActiveIndex(Math.max(0, Math.min(totalSlides - 1, idx)));
    };

    handleScroll();
    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [totalSlides]);

  // Converte roda do mouse vertical (Y) para horizontal (X), exceto em areas internas rolaveis
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (event: WheelEvent) => {
      const target = event.target as HTMLElement | null;
      const innerScroll = target?.closest("[data-vertical-scroll='true']") as HTMLElement | null;
      if (innerScroll) {
        const canScrollDown =
          event.deltaY > 0 &&
          innerScroll.scrollTop + innerScroll.clientHeight < innerScroll.scrollHeight - 2;
        const canScrollUp = event.deltaY < 0 && innerScroll.scrollTop > 2;
        if (canScrollDown || canScrollUp) {
          return;
        }
      }

      if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
        event.preventDefault();
        container.scrollLeft += event.deltaY * 1.15;
      }
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, []);

  // Navegacao por setas do teclado
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollToSlide(activeIndex + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollToSlide(activeIndex - 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeIndex, scrollToSlide]);

  // Arrasto horizontal com inercia fisica
  const stopMomentum = () => {
    if (momentumFrameRef.current !== null) {
      cancelAnimationFrame(momentumFrameRef.current);
      momentumFrameRef.current = null;
    }
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest("input, button, select, textarea, a, label, [data-no-drag='true']")) {
      return;
    }
    const container = containerRef.current;
    if (!container) return;

    stopMomentum();
    isDraggingRef.current = true;
    startXRef.current = event.clientX;
    startScrollLeftRef.current = container.scrollLeft;
    lastXRef.current = event.clientX;
    lastTimeRef.current = performance.now();
    velocityRef.current = 0;
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const container = containerRef.current;
    if (!container) return;

    const now = performance.now();
    const dx = event.clientX - startXRef.current;
    container.scrollLeft = startScrollLeftRef.current - dx;

    const dt = Math.max(1, now - lastTimeRef.current);
    velocityRef.current = (lastXRef.current - event.clientX) / dt;
    lastXRef.current = event.clientX;
    lastTimeRef.current = now;
  };

  const onPointerUp = () => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;

    const container = containerRef.current;
    if (!container) return;

    let velocity = velocityRef.current * 18;
    const step = () => {
      if (Math.abs(velocity) < 0.4) return;
      container.scrollLeft += velocity;
      velocity *= 0.92;
      momentumFrameRef.current = requestAnimationFrame(step);
    };
    momentumFrameRef.current = requestAnimationFrame(step);
  };

  useEffect(() => () => stopMomentum(), []);

  return {
    containerRef,
    activeIndex,
    progress,
    scrollLeft,
    scrollToSlide,
    dragHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerLeave: onPointerUp,
    },
  };
}
