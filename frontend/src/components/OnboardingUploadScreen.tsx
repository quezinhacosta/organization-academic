import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { FileText, Upload, ArrowRight, Moon, Sun } from "lucide-react";
import type { Tema } from "../hooks/useTheme";

interface OnboardingUploadScreenProps {
  onSelectPdf: (file: File) => void;
  onStartManual: () => void;
  erro?: string | null;
  tema?: Tema;
  onToggleTema?: () => void;
}

export function OnboardingUploadScreen({
  onSelectPdf,
  onStartManual,
  erro,
  tema = "light",
  onToggleTema,
}: OnboardingUploadScreenProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    onSelectPdf(file);
  };

  return (
    <div className="relative flex h-screen w-screen flex-col justify-between overflow-hidden bg-paper text-ink">
      <div className="paper-noise" />

      {/* Topo editorial minimalista */}
      <header className="relative z-10 flex h-14 items-center justify-between border-b border-ink px-6 sm:px-10">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 bg-cobalt" />
          <span className="font-display text-xs font-bold uppercase tracking-[0.2em]">
            Inteligência Acadêmica
          </span>
        </div>
        <div className="flex items-center gap-4">
          <span className="caption-editorial hidden sm:inline text-[10px]">
            Ingestão de Histórico Escolar
          </span>
          {onToggleTema && (
            <button
              type="button"
              onClick={onToggleTema}
              aria-label={tema === "dark" ? "Ativar modo claro" : "Ativar modo escuro"}
              className="flex h-7 w-7 items-center justify-center border border-ink/30 text-ink transition-colors hover:bg-ink hover:text-paper-light"
            >
              {tema === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      </header>

      {/* Conteudo central */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-6 sm:px-10">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-8 top-4 select-none font-display text-[10rem] sm:text-[15rem] font-bold leading-none tracking-tighter text-ink/[0.04]"
        >
          00
        </span>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="w-full max-w-2xl space-y-8"
        >
          <div className="space-y-3 border-b border-ink pb-6">
            <div className="flex items-center gap-3">
              <span className="inline-block h-2 w-6 bg-cobalt" />
              <span className="caption-editorial text-ink">
                Início — Documento Oficial
              </span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[0.95] text-ink">
              Envie seu último histórico escolar
            </h1>
            <p className="font-serif text-base sm:text-lg italic text-graphite max-w-xl">
              Nenhum dado fictício é pré-carregado. Ao enviar o PDF, extraímos suas
              disciplinas e distribuímos cada informação diretamente na galeria.
            </p>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFile(e.dataTransfer.files?.[0]);
            }}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            className={`group cursor-pointer border border-dashed p-8 sm:p-10 transition-all ${
              isDragging
                ? "border-cobalt bg-cobalt/5"
                : "border-ink/45 bg-paper-light/85 hover:border-ink"
            }`}
          >
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="hidden"
              onChange={(e) => {
                handleFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <span className="caption-editorial flex items-center gap-2 text-ink">
                  <FileText className="h-4 w-4 text-cobalt" />
                  Arquivo PDF · Máx. 10 MB
                </span>
                <p className="font-display text-lg font-semibold text-ink">
                  Arraste o PDF aqui ou clique para selecionar
                </p>
                <p className="font-serif text-sm text-graphite">
                  Extração determinística local via PyMuPDF e pdfplumber.
                </p>
              </div>

              <motion.div
                whileHover={{ y: -2 }}
                className="flex h-12 w-12 shrink-0 items-center justify-center border border-ink bg-paper transition-colors group-hover:bg-ink group-hover:text-paper-light"
              >
                <Upload className="h-5 w-5" />
              </motion.div>
            </div>
          </div>

          {erro && (
            <p
              role="alert"
              className="border-l-2 border-editorial pl-3 font-serif text-sm text-editorial"
            >
              {erro}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
            <span className="caption-editorial text-[10px]">
              Se algum campo não for encontrado, você poderá preenchê-lo ou pular.
            </span>

            <button
              type="button"
              onClick={onStartManual}
              className="inline-flex items-center gap-2 border-b border-ink/40 pb-0.5 font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:border-cobalt hover:text-cobalt"
            >
              Preencher manualmente
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      </main>

      <footer className="relative z-10 flex h-11 items-center justify-between border-t border-ink px-6 sm:px-10">
        <span className="caption-editorial text-[10px]">
          Plataforma Horizontal de Inteligência Acadêmica
        </span>
        <span className="tabular-nums-mono text-[11px] text-graphite">
          Armazenamento local SQLite
        </span>
      </footer>
    </div>
  );
}
