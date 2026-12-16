import { useCallback, useEffect, useRef, useState } from "react";
import { BoardArchive } from "./components/BoardArchive";
import { BoardEvolution } from "./components/BoardEvolution";
import { BoardFrame } from "./components/BoardFrame";
import { BoardOverview } from "./components/BoardOverview";
import { BoardSimulator } from "./components/BoardSimulator";
import { DisciplinaModal } from "./components/DisciplinaModal";
import { ExtractionLoadingScreen } from "./components/ExtractionLoadingScreen";
import { GalleryFooter } from "./components/GalleryFooter";
import { GalleryHeader } from "./components/GalleryHeader";
import { MissingInfoScreen } from "./components/MissingInfoScreen";
import { OnboardingUploadScreen } from "./components/OnboardingUploadScreen";
import { useHorizontalGallery } from "./hooks/useHorizontalGallery";
import { useTheme } from "./hooks/useTheme";
import { api } from "./lib/api";
import { simularNotasLocal } from "./lib/calculos";
import type {
  AtividadeComplementar,
  CriterioPonderacao,
  Disciplina,
  DisciplinaAtualSimulada,
  DisciplinaPayload,
  PerfilEstudante,
  PerfilEstudanteUpdate,
  ResumoCR,
} from "./types/academic";

const TOTAL_SLIDES = 4;

type EtapaFluxo = "carregando" | "onboarding" | "extraindo" | "faltantes" | "galeria";

function proximoSemestre(periodo: string | null | undefined, fallback: string): string {
  if (!periodo || !/^\d{4}\.[12]$/.test(periodo)) return fallback;
  const [anoStr, semStr] = periodo.split(".");
  const ano = Number(anoStr);
  return semStr === "1" ? `${ano}.2` : `${ano + 1}.1`;
}

export default function App() {
  const { tema, toggleTema } = useTheme();
  const [etapa, setEtapa] = useState<EtapaFluxo>("carregando");
  const [nomeArquivoAtual, setNomeArquivoAtual] = useState<string | undefined>(undefined);
  const [camposFaltantes, setCamposFaltantes] = useState<string[]>([]);
  const [erroUpload, setErroUpload] = useState<string | null>(null);

  const [criterioCR, setCriterioCR] = useState<CriterioPonderacao>("carga_horaria");
  const [perfil, setPerfil] = useState<PerfilEstudante | null>(null);
  const [resumoCR, setResumoCR] = useState<ResumoCR | null>(null);
  const [disciplinas, setDisciplinas] = useState<Disciplina[]>([]);
  const [atividades, setAtividades] = useState<AtividadeComplementar[]>([]);
  const [simuladas, setSimuladas] = useState<DisciplinaAtualSimulada[]>([]);
  const [erroConexao, setErroConexao] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editando, setEditando] = useState<Disciplina | null>(null);
  const [modalPeriodo, setModalPeriodo] = useState<string | null>(null);

  const debounceTimers = useRef<Record<number, number>>({});
  const criterioRef = useRef<CriterioPonderacao>(criterioCR);

  useEffect(() => {
    criterioRef.current = criterioCR;
  }, [criterioCR]);

  const limparTimersPendentes = useCallback(() => {
    for (const timer of Object.values(debounceTimers.current)) {
      window.clearTimeout(timer);
    }
    debounceTimers.current = {};
  }, []);

  useEffect(() => () => limparTimersPendentes(), [limparTimersPendentes]);

  const {
    containerRef,
    activeIndex,
    progress,
    scrollLeft,
    isDragging,
    scrollToSlide,
    dragHandlers,
  } = useHorizontalGallery({ totalSlides: TOTAL_SLIDES });

  const carregarDados = useCallback(async (criterio: CriterioPonderacao) => {
    const p = await api.obterPerfil();
    if (!p) {
      setPerfil(null);
      setResumoCR(null);
      setDisciplinas([]);
      setAtividades([]);
      setSimuladas([]);
      return null;
    }

    const [cr, lista, listaAtiv, atual] = await Promise.all([
      api.obterResumoCR(criterio),
      api.listarDisciplinas(),
      api.listarAtividades(),
      api.listarSimuladorAtual(),
    ]);
    setPerfil(p);
    setResumoCR(cr);
    setDisciplinas(lista);
    setAtividades(listaAtiv);
    setSimuladas(atual);
    return p;
  }, []);

  const inicializar = useCallback(async () => {
    try {
      setErroConexao(null);
      setEtapa("carregando");
      const p = await carregarDados(criterioRef.current);
      setEtapa(p ? "galeria" : "onboarding");
    } catch (err) {
      setErroConexao(
        err instanceof Error
          ? err.message
          : "Não foi possível conectar ao servidor."
      );
      setEtapa("onboarding");
    }
  }, [carregarDados]);

  useEffect(() => {
    void inicializar();
  }, [inicializar]);

  const mostrarAviso = useCallback((mensagem: string) => {
    setAviso(mensagem);
    window.setTimeout(() => {
      setAviso((atual) => (atual === mensagem ? null : atual));
    }, 3500);
  }, []);

  const handleChangeCriterio = async (novo: CriterioPonderacao) => {
    if (novo === criterioCR) return;
    setCriterioCR(novo);
    try {
      const cr = await api.obterResumoCR(novo);
      setResumoCR(cr);
    } catch (err) {
      mostrarAviso(
        err instanceof Error ? err.message : "Erro ao recalcular CR."
      );
    }
  };

  const handleChangeNota = (
    disciplinaId: number,
    nota1gq: number | null,
    nota2gq: number | null
  ) => {
    const anteriorSimuladas = simuladas;
    const anteriorDisciplinas = disciplinas;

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

    setDisciplinas((prev) =>
      prev.map((item) =>
        item.id === disciplinaId
          ? { ...item, nota_1gq: nota1gq, nota_2gq: nota2gq }
          : item
      )
    );

    window.clearTimeout(debounceTimers.current[disciplinaId]);
    debounceTimers.current[disciplinaId] = window.setTimeout(() => {
      void (async () => {
        try {
          await api.atualizarNotasSimuladas(disciplinaId, nota1gq, nota2gq);
          delete debounceTimers.current[disciplinaId];
        } catch (err) {
          setSimuladas(anteriorSimuladas);
          setDisciplinas(anteriorDisciplinas);
          mostrarAviso(
            err instanceof Error
              ? err.message
              : "Falha ao salvar notas no servidor."
          );
        }
      })();
    }, 300);
  };

  const handleUploadPdf = async (arquivo: File) => {
    limparTimersPendentes();
    setErroUpload(null);
    setNomeArquivoAtual(arquivo.name);
    setEtapa("extraindo");

    try {
      const resposta = await api.uploadHistorico(arquivo);
      await carregarDados(criterioCR);

      if (resposta.campos_faltantes.length > 0) {
        setCamposFaltantes(resposta.campos_faltantes);
        setEtapa("faltantes");
      } else {
        setCamposFaltantes([]);
        setEtapa("galeria");
        scrollToSlide(0);
      }
    } catch (err) {
      const mensagem =
        err instanceof Error ? err.message : "Falha ao processar o PDF.";
      setErroUpload(mensagem);
      setEtapa(perfil ? "galeria" : "onboarding");
      if (perfil) {
        mostrarAviso(mensagem);
      }
    }
  };

  const handleStartManual = async () => {
    setErroUpload(null);
    try {
      await api.atualizarPerfil({});
      await carregarDados(criterioCR);
      setCamposFaltantes(["nome", "matricula", "semestre_ingresso", "disciplinas"]);
      setEtapa("faltantes");
    } catch (err) {
      setErroUpload(
        err instanceof Error ? err.message : "Não foi possível iniciar manualmente."
      );
    }
  };

  const handleSaveMissingInfo = async (payload: PerfilEstudanteUpdate) => {
    await api.atualizarPerfil(payload);
    await carregarDados(criterioCR);
    setCamposFaltantes([]);
    setEtapa("galeria");
    scrollToSlide(0);
  };

  const handleResetProfile = async () => {
    limparTimersPendentes();
    await api.limparPerfil();
    setPerfil(null);
    setResumoCR(null);
    setDisciplinas([]);
    setAtividades([]);
    setSimuladas([]);
    setCamposFaltantes([]);
    setErroUpload(null);
    setEtapa("onboarding");
  };

  const handleSaveDisciplina = async (
    payload: DisciplinaPayload,
    id?: number
  ) => {
    limparTimersPendentes();
    if (id !== undefined) {
      await api.atualizarDisciplina(id, payload);
    } else {
      await api.criarDisciplina(payload);
    }
    await carregarDados(criterioCR);
  };

  const handleDeleteDisciplina = async (id: number) => {
    limparTimersPendentes();
    try {
      await api.removerDisciplina(id);
      await carregarDados(criterioCR);
    } catch (err) {
      mostrarAviso(
        err instanceof Error ? err.message : "Erro ao remover disciplina."
      );
    }
  };

  const handleMovePeriodo = async (disciplinaId: number, novoPeriodo: string) => {
    limparTimersPendentes();
    const anterior = disciplinas;
    setDisciplinas((prev) =>
      prev.map((d) => (d.id === disciplinaId ? { ...d, periodo: novoPeriodo } : d))
    );
    try {
      await api.atualizarDisciplina(disciplinaId, { periodo: novoPeriodo });
      await carregarDados(criterioCR);
    } catch (err) {
      setDisciplinas(anterior);
      mostrarAviso(
        err instanceof Error ? err.message : "Erro ao mover disciplina de semestre."
      );
    }
  };

  const handleDeleteAtividade = async (id: number) => {
    try {
      await api.removerAtividade(id);
      await carregarDados(criterioCR);
    } catch (err) {
      mostrarAviso(
        err instanceof Error ? err.message : "Erro ao remover atividade."
      );
    }
  };

  const sugestaoProximoPeriodo = proximoSemestre(
    resumoCR?.inteligencia.ultimo_periodo_cursado,
    perfil?.semestre_ingresso ?? `${new Date().getFullYear()}.1`
  );

  const abrirModalNovaDisciplina = (periodoInicial?: string) => {
    setEditando(null);
    setModalPeriodo(
      periodoInicial ??
        resumoCR?.inteligencia.periodo_em_curso ??
        sugestaoProximoPeriodo
    );
    setModalOpen(true);
  };

  if (etapa === "carregando") {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-paper text-ink">
        <div className="paper-noise" />
        <span className="caption-editorial mb-3">Inteligência Acadêmica</span>
        <p className="font-display text-2xl font-bold tracking-tight">
          Verificando registros acadêmicos...
        </p>
      </div>
    );
  }

  if (etapa === "extraindo") {
    return <ExtractionLoadingScreen nomeArquivo={nomeArquivoAtual} />;
  }

  if (erroConexao && !perfil) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-paper px-6 text-center text-ink">
        <div className="paper-noise" />
        <span className="caption-editorial mb-2 text-editorial">Erro de conexão</span>
        <h1 className="font-display text-3xl font-bold tracking-tight mb-3">
          Servidor FastAPI indisponível
        </h1>
        <p className="font-serif text-sm text-graphite max-w-md mb-6">
          {erroConexao}
        </p>
        <button
          type="button"
          onClick={() => void inicializar()}
          className="bg-ink px-5 py-2.5 font-display text-xs font-semibold uppercase tracking-[0.15em] text-paper-light hover:bg-cobalt"
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  if (etapa === "onboarding" || !perfil) {
    return (
      <OnboardingUploadScreen
        onSelectPdf={(file) => void handleUploadPdf(file)}
        onStartManual={() => void handleStartManual()}
        erro={erroUpload}
        tema={tema}
        onToggleTema={toggleTema}
      />
    );
  }

  if (etapa === "faltantes" && perfil) {
    return (
      <MissingInfoScreen
        perfil={perfil}
        camposFaltantes={camposFaltantes}
        onSave={handleSaveMissingInfo}
        onSkip={() => {
          setEtapa("galeria");
          scrollToSlide(0);
        }}
      />
    );
  }

  if (!perfil || !resumoCR) {
    return null;
  }

  const { inteligencia } = resumoCR;
  const railText = `${perfil.curso} · ${perfil.instituicao} · CR ${resumoCR.cr_geral.toFixed(2)}`;

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden bg-paper text-ink ${
        isDragging ? "select-none" : ""
      }`}
    >
      <div className="paper-noise" />

      {aviso && (
        <div
          role="alert"
          className="fixed top-16 right-6 z-50 border border-editorial bg-paper px-4 py-2.5 font-serif text-xs text-editorial shadow-sm"
        >
          {aviso}
        </div>
      )}

      <GalleryHeader
        activeIndex={activeIndex}
        onNavigate={scrollToSlide}
        criterioCR={criterioCR}
        onChangeCriterio={handleChangeCriterio}
        rotuloSituacao={inteligencia.rotulo_situacao}
        tema={tema}
        onToggleTema={toggleTema}
      />

      <main
        ref={containerRef}
        {...dragHandlers}
        className="no-scrollbar flex h-screen w-screen cursor-grab overflow-x-auto overflow-y-hidden active:cursor-grabbing"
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
            onResetProfile={handleResetProfile}
            onGoToSimulator={() => scrollToSlide(1)}
          />
        </BoardFrame>

        <BoardFrame
          index={1}
          partLabel="02"
          title="Simulador 1GQ e 2GQ"
          railText={`Simulador 1GQ/2GQ · ${inteligencia.periodo_em_curso ?? "Em Curso"}`}
          scrollLeft={scrollLeft}
        >
          <BoardSimulator
            disciplinas={simuladas}
            periodoEmCurso={inteligencia.periodo_em_curso}
            sugestaoProximoPeriodo={sugestaoProximoPeriodo}
            onChangeNota={handleChangeNota}
            onAddDisciplina={(per) => abrirModalNovaDisciplina(per)}
          />
        </BoardFrame>

        <BoardFrame
          index={2}
          partLabel="03"
          title="Evolução do CR"
          railText={`Coeficiente de Rendimento · ${inteligencia.semestres_cursados} semestres`}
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
            atividades={atividades}
            onCreate={(per) => abrirModalNovaDisciplina(per)}
            onEdit={(disc) => {
              setEditando(disc);
              setModalPeriodo(disc.periodo);
              setModalOpen(true);
            }}
            onDelete={handleDeleteDisciplina}
            onMovePeriodo={handleMovePeriodo}
            onDeleteAtividade={handleDeleteAtividade}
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
        periodoPadrao={
          modalPeriodo ??
          inteligencia.periodo_em_curso ??
          sugestaoProximoPeriodo
        }
        periodosExistentes={Array.from(new Set(disciplinas.map((d) => d.periodo)))}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveDisciplina}
      />
    </div>
  );
}
