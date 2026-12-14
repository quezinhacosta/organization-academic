import { useCallback, useEffect, useRef, useState } from "react";
import { BoardArchive } from "./components/BoardArchive";
import { BoardEvolution } from "./components/BoardEvolution";
import { BoardFrame } from "./components/BoardFrame";
import { BoardOverview } from "./components/BoardOverview";
import { BoardSimulator } from "./components/BoardSimulator";
import { DisciplinaModal } from "./components/DisciplinaModal";
import { GalleryFooter } from "./components/GalleryFooter";
import { GalleryHeader } from "./components/GalleryHeader";
import { useHorizontalGallery } from "./hooks/useHorizontalGallery";
import { api } from "./lib/api";
import { simularNotasLocal } from "./lib/calculos";
import type {
  CriterioPonderacao,
  Disciplina,
  DisciplinaAtualSimulada,
  DisciplinaPayload,
  PerfilEstudante,
  ResumoCR,
} from "./types/academic";

const TOTAL_SLIDES = 4;

export default function App() {
  const [criterioCR, setCriterioCR] = useState<CriterioPonderacao>("carga_horaria");
  const [perfil, setPerfil] = useState<PerfilEstudante | null>(null);
  const [resumoCR, setResumoCR] = useState<ResumoCR | null>(null);
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([]);
  const [simuladas, setSimuladas] = useState<DisciplinaAtualSimulada[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<Disciplina | null>(null);

  const debounceTimers = useRef<Record<number, number>>({});

  const {
    containerRef,
    activeIndex,
    progress,
    scrollLeft,
    scrollToSlide,
    dragHandlers,
  } = useHorizontalGallery({ totalSlides: TOTAL_SLIDES });

  const carregarTudo = useCallback(
    async (criterio: CriterioPonderacao = criterioCR) => {
      try {
        setErro(null);
        const [p, cr, lista, atual] = await Promise.all([
          api.obterPerfil(),
          api.obterResumoCR(criterio),
          api.listarDisciplinas(),
          api.listarSimuladorAtual(),
        ]);
        setPerfil(p);
        setResumoCR(cr);
        setDisciplinas(lista);
        setSimuladas(atual);
      } catch (err) {
        setErro(
          err instanceof Error
            ? err.message
            : "Não foi possível carregar os dados acadêmicos."
        );
      } finally {
        setCarregando(false);
      }
    },
    [criterioCR]
  );

  useEffect(() => {
    void carregarTudo(criterioCR);
  }, [carregarTudo, criterioCR]);

  const handleChangeCriterio = async (novo: CriterioPonderacao) => {
    setCriterioCR(novo);
    try {
      const cr = await api.obterResumoCR(novo);
      setResumoCR(cr);
    } catch {
      // erro sera tratado na proxima recarga
    }
  };

  const handleChangeNota = (
    disciplinaId: number,
    nota1gq: number | null,
    nota2gq: number | null
  ) => {
    // Atualizacao otimista instantanea com ticker animado
    setSimuladas((prev) =>
      prev.map((item) => {
        if (item.id !== disciplinaId) return item;
        return {
          ...item,
          nota_1gq: nota1gq,
          nota_2gq: nota2gq,
          simulacao: simularNotasLocal(nota1gq, nota2gq, {
            disciplina_id: item.id,
            codigo: item.codigo,
            nome: item.nome,
          }),
        };
      })
    );

    // Persiste no backend com pequeno debounce
    window.clearTimeout(debounceTimers.current[disciplinaId]);
    debounceTimers.current[disciplinaId] = window.setTimeout(() => {
      void api.atualizarNotasSimuladas(disciplinaId, nota1gq, nota2gq);
    }, 280);
  };

  const handleUploadPdf = async (arquivo: File) => {
    await api.uploadHistorico(arquivo);
    await carregarTudo(criterioCR);
  };

  const handleRestoreSeed = async () => {
    await api.restaurarSeed();
    await carregarTudo(criterioCR);
  };

  const handleSaveDisciplina = async (
    payload: DisciplinaPayload,
    id?: number
  ) => {
    if (id !== undefined) {
      await api.atualizarDisciplina(id, payload);
    } else {
      await api.criarDisciplina(payload);
    }
    await carregarTudo(criterioCR);
  };

  const handleDeleteDisciplina = async (id: number) => {
    await api.removerDisciplina(id);
    await carregarTudo(criterioCR);
  };

  if (carregando) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-paper text-ink">
        <div className="paper-noise" />
        <span className="caption-editorial mb-3">UNICAP · Ciência da Computação</span>
        <p className="font-display text-2xl font-bold tracking-tight">
          Carregando galeria acadêmica...
        </p>
      </div>
    );
  }

  if (erro || !perfil || !resumoCR) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-paper px-6 text-center text-ink">
        <div className="paper-noise" />
        <span className="caption-editorial mb-2 text-editorial">Erro de conexão</span>
        <h1 className="font-display text-3xl font-bold tracking-tight mb-3">
          Servidor FastAPI indisponível
        </h1>
        <p className="font-serif text-sm text-graphite max-w-md mb-6">
          {erro ?? "Verifique se o backend está em execução em http://127.0.0.1:8000."}
        </p>
        <button
          type="button"
          onClick={() => {
            setCarregando(true);
            void carregarTudo(criterioCR);
          }}
          className="bg-ink px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.15em] text-paper-light hover:bg-cobalt"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const railText = `Ciência da Computação · UNICAP · ${perfil.temporal.periodo_letivo_atual}`;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-paper text-ink select-none">
      <div className="paper-noise" />

      <GalleryHeader
        activeIndex={activeIndex}
        onNavigate={scrollToSlide}
        criterioCR={criterioCR}
        onChangeCriterio={handleChangeCriterio}
        periodoAtual={perfil.temporal.periodo_letivo_atual}
      />

      <main
        ref={containerRef}
        {...dragHandlers}
        className="no-scrollbar flex h-screen w-screen cursor-grab overflow-x-auto overflow-y-hidden snap-x snap-mandatory active:cursor-grabbing"
      >
        <BoardFrame
          index={0}
          partLabel="01"
          title="Visão Geral"
          railText={railText}
          scrollLeft={scrollLeft}
        >
          <BoardOverview
            perfil={perfil}
            resumoCR={resumoCR}
            criterioCR={criterioCR}
            onUploadPdf={handleUploadPdf}
            onRestoreSeed={handleRestoreSeed}
            onGoToSimulator={() => scrollToSlide(1)}
          />
        </BoardFrame>

        <BoardFrame
          index={1}
          partLabel="02"
          title="Simulador 1GQ e 2GQ"
          railText={`Simulador 1GQ/2GQ · ${perfil.temporal.periodo_letivo_atual}`}
          scrollLeft={scrollLeft}
        >
          <BoardSimulator
            disciplinas={simuladas}
            periodoAtual={perfil.temporal.periodo_letivo_atual}
            onChangeNota={handleChangeNota}
          />
        </BoardFrame>

        <BoardFrame
          index={2}
          partLabel="03"
          title="Evolução do CR"
          railText={`Coeficiente de Rendimento · ${perfil.semestre_ingresso}–${perfil.temporal.periodo_letivo_atual}`}
          scrollLeft={scrollLeft}
        >
          <BoardEvolution
            resumoCR={resumoCR}
            criterioCR={criterioCR}
            onChangeCriterio={handleChangeCriterio}
          />
        </BoardFrame>

        <BoardFrame
          index={3}
          partLabel="04"
          title="Arquivo Histórico"
          railText={`Arquivo Curricular · ${perfil.total_disciplinas} registros`}
          scrollLeft={scrollLeft}
        >
          <BoardArchive
            disciplinas={disciplinas}
            onCreate={() => {
              setEditando(null);
              setModalOpen(true);
            }}
            onEdit={(disc) => {
              setEditando(disc);
              setModalOpen(true);
            }}
            onDelete={handleDeleteDisciplina}
          />
        </BoardFrame>
      </main>

      <GalleryFooter
        activeIndex={activeIndex}
        totalSlides={TOTAL_SLIDES}
        progress={progress}
        onNavigate={scrollToSlide}
      />

      <DisciplinaModal
        open={modalOpen}
        disciplina={editando}
        periodoPadrao={perfil.temporal.periodo_letivo_atual}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveDisciplina}
      />
    </div>
  );
}
