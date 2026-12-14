import { useRef, useState } from "react";
import { Upload, FileText, Trash2 } from "lucide-react";
import { motion } from "framer-motion";

interface PdfUploadZoneProps {
  onUpload: (file: File) => Promise<void>;
  onResetProfile: () => Promise<void>;
  fonteDados: string;
}

export function PdfUploadZone({
  onUpload,
  onResetProfile,
  fonteDados,
}: PdfUploadZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setLoading(true);
    setErro(null);
    try {
      await onUpload(file);
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Falha ao processar o PDF.");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setLoading(true);
    setErro(null);
    try {
      await onResetProfile();
    } catch (err) {
      setErro(err instanceof Error ? err.message : "Falha ao limpar os dados.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-3" data-no-drag="true">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFile(e.dataTransfer.files?.[0]);
        }}
        onClick={() => inputRef.current?.click()}
        className={`group relative cursor-pointer border border-dashed p-6 transition-all ${
          isDragging
            ? "border-cobalt bg-cobalt/5"
            : "border-ink/40 bg-paper-light/80 hover:border-ink"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="caption-editorial flex items-center gap-2 text-ink">
              <FileText className="h-3.5 w-3.5 text-cobalt" />
              Atualizar Histórico · PDF
            </span>
            <p className="font-serif text-sm text-graphite">
              {loading
                ? "Processando documento..."
                : "Envie um novo PDF para atualizar suas informações."}
            </p>
          </div>
          <motion.div
            whileHover={{ y: -2 }}
            className="flex h-9 w-9 shrink-0 items-center justify-center border border-ink bg-paper transition-colors group-hover:bg-ink group-hover:text-paper-light"
          >
            <Upload className="h-4 w-4" />
          </motion.div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="caption-editorial text-[10px]">
          Origem ativa:{" "}
          <strong className="text-ink">
            {fonteDados === "pdf" ? "PDF importado" : "Cadastro manual"}
          </strong>
        </span>

        <button
          type="button"
          onClick={() => void handleReset()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 border border-ink/30 px-3 py-1.5 font-display text-[10px] font-semibold uppercase tracking-[0.14em] text-ink transition-colors hover:border-editorial hover:text-editorial disabled:opacity-40"
        >
          <Trash2 className="h-3 w-3" />
          Limpar dados
        </button>
      </div>

      {erro && (
        <p className="border-l-2 border-editorial pl-3 font-serif text-xs text-editorial">
          {erro}
        </p>
      )}
    </div>
  );
}
