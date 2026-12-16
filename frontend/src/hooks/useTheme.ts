import { useEffect, useState } from "react";

export type Tema = "light" | "dark";

const STORAGE_TEMA_KEY = "ia_tema";

function obterTemaInicial(): Tema {
  if (typeof window === "undefined") return "light";
  try {
    const salvo = localStorage.getItem(STORAGE_TEMA_KEY);
    if (salvo === "dark" || salvo === "light") return salvo;
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) return "dark";
  } catch {
    // ignora erro de storage
  }
  return "light";
}

export function useTheme() {
  const [tema, setTema] = useState<Tema>(obterTemaInicial);

  useEffect(() => {
    const root = document.documentElement;
    if (tema === "dark") {
      root.classList.add("dark");
      root.style.colorScheme = "dark";
    } else {
      root.classList.remove("dark");
      root.style.colorScheme = "light";
    }
    try {
      localStorage.setItem(STORAGE_TEMA_KEY, tema);
    } catch {
      // ignora erro de storage
    }
  }, [tema]);

  const toggleTema = () => setTema((prev) => (prev === "dark" ? "light" : "dark"));

  return { tema, toggleTema };
}
