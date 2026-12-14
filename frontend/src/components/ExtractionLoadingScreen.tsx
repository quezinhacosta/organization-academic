import { useEffect, useState } from "react";
import { motion } from "framer-motion";

interface ExtractionLoadingScreenProps {
  nomeArquivo?: string;
}

const ETAPAS = [
  "Lendo documento PDF de forma determinística",
  "Identificando matrícula, ingresso e curso",
  "Extraindo disciplinas, notas e frequências",
  "Distribuindo dados entre as pranchas da galeria",
];

export function ExtractionLoadingScreen({
  nomeArquivo,
}: ExtractionLoadingScreenProps) {
  const [etapaAtiva, setEtapaAtiva] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setEtapaAtiva((prev) => (prev < ETAPAS.length - 1 ? prev + 1 : prev));
    }, 650);
    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-paper px-6 text-ink">
      <div className="paper-noise" />

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative z-10 w-full max-w-lg space-y-6"
      >
        <div className="space-y-2 border-b border-ink pb-5">
          <div className="flex items-center gap-3">
            <span className="inline-block h-2 w-6 bg-cobalt" />
            <span className="caption-editorial text-ink">
              Processando Histórico
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink">
            Extraindo informações...
          </h1>
          {nomeArquivo && (
            <p className="tabular-nums-mono text-xs text-graphite truncate">
              {nomeArquivo}
            </p>
          )}
        </div>

        {/* Barra de progresso continua editorial */}
        <div className="h-[2px] w-full bg-ink/15 overflow-hidden">
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: "100%" }}
            transition={{
              repeat: Infinity,
              duration: 1.4,
              ease: "easeInOut",
            }}
            className="h-full w-1/2 bg-cobalt"
          />
        </div>

        <ul className="space-y-3 pt-1">
          {ETAPAS.map((texto, idx) => {
            const ativo = idx <= etapaAtiva;
            return (
              <li
                key={texto}
                className={`flex items-center gap-3 transition-opacity duration-300 ${
                  ativo ? "opacity-100" : "opacity-35"
                }`}
              >
                <span
                  className={`h-2 w-2 shrink-0 ${
                    idx < etapaAtiva
                      ? "bg-botanical"
                      : idx === etapaAtiva
                      ? "bg-cobalt"
                      : "bg-ink/25"
                  }`}
                />
                <span className="font-serif text-sm text-ink">{texto}</span>
              </li>
            );
          })}
        </ul>
      </motion.div>
    </div>
  );
}
