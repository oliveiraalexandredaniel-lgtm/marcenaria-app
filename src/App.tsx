import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Hammer, Tag } from 'lucide-react';
import type { Chapa, ConfigMateriais, Ferragem, Fita, ModeloId, ParamsModulo, Tamponamento } from './types';
import { MODELOS, obterModelo } from './engine';
import { calcularOrcamento } from './engine/orcamento';
import { gerarListaSketchCut, gerarResumoWhatsApp } from './engine/exportar';
import { sugerirFerragens } from './engine/ferragens';
import { CATALOGO_CHAPAS, CATALOGO_FERRAGENS, CATALOGO_FITAS } from './data/catalogo';
import {
  carregarRascunho,
  inicializarCatalogo,
  limparRascunho,
  listarChapas,
  listarFerragens,
  listarFitas,
  restaurarPadrao,
  salvarChapa,
  salvarFerragem,
  salvarFita,
  salvarRascunho,
} from './db/db';
import {
  ajustarTamponamento,
  espessurasDe,
  padroesMateriais,
  resolverChapas,
  resolverFerragens,
  sanearMateriais,
} from './services/materiais';
import PassoModelo from './components/PassoModelo';
import PassoMedidas from './components/PassoMedidas';
import PassoMateriais from './components/PassoMateriais';
import PassoResumo from './components/PassoResumo';
import TabelaPrecos from './components/TabelaPrecos';
import { BotaoGrande } from './components/ui';

type Passo = 1 | 2 | 3 | 4;
const NOMES_PASSOS = ['Móvel', 'Medidas', 'Materiais', 'Resumo'];

export default function App() {
  const [carregado, setCarregado] = useState(false);
  const [semBanco, setSemBanco] = useState(false);
  const [chapas, setChapas] = useState<Chapa[]>([]);
  const [fitas, setFitas] = useState<Fita[]>([]);
  const [ferragens, setFerragens] = useState<Ferragem[]>([]);
  const [tela, setTela] = useState<'orcamento' | 'precos'>('orcamento');
  const [passo, setPasso] = useState<Passo>(1);
  const [modeloId, setModeloId] = useState<ModeloId | null>(null);
  const [params, setParams] = useState<ParamsModulo | null>(null);
  const [materiais, setMateriais] = useState<ConfigMateriais | null>(null);
  const topo = useRef<HTMLDivElement>(null);

  // --- Carrega o banco local (e o rascunho anterior) ---
  useEffect(() => {
    let vivo = true;
    (async () => {
      let ch = CATALOGO_CHAPAS;
      let fi = CATALOGO_FITAS;
      let fe = CATALOGO_FERRAGENS;
      let rascunho = undefined as Awaited<ReturnType<typeof carregarRascunho>>;
      try {
        await inicializarCatalogo();
        [ch, fi, fe] = await Promise.all([listarChapas(), listarFitas(), listarFerragens()]);
        rascunho = await carregarRascunho();
        void navigator.storage?.persist?.();
      } catch {
        if (vivo) setSemBanco(true);
      }
      if (!vivo) return;
      setChapas(ch);
      setFitas(fi);
      setFerragens(fe);
      if (rascunho && MODELOS.some((m) => m.id === rascunho.modeloId)) {
        const m = obterModelo(rascunho.modeloId);
        const p = { ...m.padroes, ...rascunho.params };
        setModeloId(m.id);
        setParams(p);
        setMateriais(sanearMateriais(rascunho.materiais, m, p.tamponamento, ch, fi, fe));
        setPasso(rascunho.passo >= 1 && rascunho.passo <= 4 ? rascunho.passo : 2);
      }
      setCarregado(true);
    })();
    return () => {
      vivo = false;
    };
  }, []);

  // --- Salva o rascunho automaticamente ---
  useEffect(() => {
    if (!carregado || !modeloId || !params || !materiais) return;
    const id = setTimeout(() => {
      salvarRascunho({ modeloId, params, materiais, passo }).catch(() => undefined);
    }, 400);
    return () => clearTimeout(id);
  }, [carregado, modeloId, params, materiais, passo]);

  // --- Cálculo (motor isolado da interface) ---
  const modelo = modeloId ? obterModelo(modeloId) : null;
  const calculo = useMemo(() => {
    if (!modelo || !params || !materiais || chapas.length === 0 || fitas.length === 0) return null;
    const chapaPorGrupo = resolverChapas(materiais, chapas);
    const esp = espessurasDe(chapaPorGrupo);
    const erros = modelo.validar(params, esp);
    if (erros.length > 0) return { chapaPorGrupo, esp, erros, orcamento: null };
    const pecas = modelo.gerarPecas(params, esp, { frentesFitaLarga: materiais.frentesFitaLarga });
    const principal = fitas.find((f) => f.id === materiais.fitaPrincipalId) ?? fitas[0];
    const larga = fitas.find((f) => f.id === materiais.fitaLargaId) ?? fitas[0];
    const itensFerragem = resolverFerragens(materiais, ferragens, sugerirFerragens(params, modelo.permitePortas));
    return { chapaPorGrupo, esp, erros, orcamento: calcularOrcamento(pecas, chapaPorGrupo, principal, larga, itensFerragem) };
  }, [modelo, params, materiais, chapas, fitas, ferragens]);

  const textos = useMemo(() => {
    if (!modelo || !params || !calculo?.orcamento) return null;
    return {
      lista: gerarListaSketchCut(calculo.orcamento),
      whats: gerarResumoWhatsApp(modelo, params, calculo.orcamento),
    };
  }, [modelo, params, calculo]);

  // --- Ações ---
  const irPara = useCallback((p: Passo) => {
    setPasso(p);
    setTela('orcamento');
    window.scrollTo({ top: 0 });
  }, []);

  const escolherModelo = (id: ModeloId) => {
    const m = obterModelo(id);
    setModeloId(id);
    setParams({ ...m.padroes });
    setMateriais(padroesMateriais(m, m.padroes.tamponamento, chapas, fitas, ferragens));
    irPara(2);
  };

  const mudarTamponamento = (t: Tamponamento) => {
    if (!params || !materiais) return;
    setParams({ ...params, tamponamento: t });
    setMateriais(ajustarTamponamento(materiais, t, chapas, fitas));
  };

  const novoOrcamento = () => {
    setModeloId(null);
    setParams(null);
    setMateriais(null);
    limparRascunho().catch(() => undefined);
    irPara(1);
  };

  const salvarPrecoChapa = (c: Chapa) => {
    setChapas((l) => l.map((x) => (x.id === c.id ? c : x)));
    salvarChapa(c).catch(() => undefined);
  };
  const salvarPrecoFita = (f: Fita) => {
    setFitas((l) => l.map((x) => (x.id === f.id ? f : x)));
    salvarFita(f).catch(() => undefined);
  };
  const salvarPrecoFerragem = (f: Ferragem) => {
    setFerragens((l) => l.map((x) => (x.id === f.id ? f : x)));
    salvarFerragem(f).catch(() => undefined);
  };
  const restaurarPrecos = async () => {
    try {
      await restaurarPadrao();
    } catch {
      /* sem banco: só restaura na tela */
    }
    setChapas(CATALOGO_CHAPAS);
    setFitas(CATALOGO_FITAS);
    setFerragens(CATALOGO_FERRAGENS);
  };

  if (!carregado) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-blue-900 text-2xl font-extrabold text-white">Carregando…</div>
    );
  }

  const podeAvancar = passo === 2 ? !!calculo && calculo.erros.length === 0 : true;
  const noOrcamento = tela === 'orcamento';
  const barraFixa = noOrcamento && (passo === 2 || passo === 3) && modelo && params && materiais;

  return (
    <div ref={topo} className="mx-auto min-h-screen max-w-md bg-slate-100 pb-32">
      {/* Cabeçalho sempre visível */}
      <header className="relative bg-blue-900 text-white shadow-md">
        <div className="flex items-center justify-between gap-2 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <h1 className="flex items-center gap-2 text-xl font-extrabold">
            <Hammer size={26} /> Orçamento
          </h1>
          {noOrcamento ? (
            <button
              type="button"
              onClick={() => setTela('precos')}
              className="flex min-h-12 items-center gap-2 rounded-xl bg-amber-400 px-4 text-lg font-extrabold text-slate-900 active:bg-amber-500"
            >
              <Tag size={22} /> Preços
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setTela('orcamento')}
              className="flex min-h-12 items-center gap-2 rounded-xl bg-white px-4 text-lg font-extrabold text-blue-900 active:bg-slate-200"
            >
              <ArrowLeft size={22} /> Voltar
            </button>
          )}
        </div>
        {noOrcamento && (
          <nav className="grid grid-cols-4 gap-1 px-3 pb-2" aria-label="Passos">
            {NOMES_PASSOS.map((nome, i) => {
              const n = (i + 1) as Passo;
              const ativo = n === passo;
              const liberado = n === 1 || (!!modelo && (n <= passo || n === 2));
              return (
                <button
                  key={nome}
                  type="button"
                  disabled={!liberado}
                  onClick={() => irPara(n)}
                  className={`rounded-lg px-1 py-1.5 text-center text-sm font-extrabold leading-tight ${
                    ativo ? 'bg-white text-blue-900' : 'bg-blue-800 text-white'
                  } disabled:opacity-40`}
                >
                  <span className="block text-base">{n}</span>
                  {nome}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {semBanco && (
        <p className="m-4 rounded-xl border-2 border-amber-600 bg-amber-50 p-3 text-base font-bold text-amber-950">
          Atenção: o armazenamento do navegador não está disponível. Os preços alterados não serão guardados.
        </p>
      )}

      <main className="px-4 pt-4">
        {tela === 'precos' && (
          <TabelaPrecos
            chapas={chapas}
            fitas={fitas}
            ferragens={ferragens}
            onSalvarChapa={salvarPrecoChapa}
            onSalvarFita={salvarPrecoFita}
            onSalvarFerragem={salvarPrecoFerragem}
            onRestaurar={restaurarPrecos}
          />
        )}

        {noOrcamento && passo === 1 && <PassoModelo selecionado={modeloId} onEscolher={escolherModelo} />}

        {noOrcamento && passo === 2 && modelo && params && calculo && (
          <PassoMedidas
            modelo={modelo}
            params={params}
            erros={calculo.erros}
            espEstrutura={calculo.esp.estrutura}
            espPrateleira={calculo.esp.prateleira}
            onChange={setParams}
            onTamponamento={mudarTamponamento}
          />
        )}

        {noOrcamento && passo === 3 && modelo && params && materiais && (
          <PassoMateriais
            modelo={modelo}
            params={params}
            materiais={materiais}
            chapas={chapas}
            fitas={fitas}
            ferragens={ferragens}
            onChange={setMateriais}
          />
        )}

        {noOrcamento && passo === 4 && modelo && params && calculo?.orcamento && textos && (
          <PassoResumo
            modelo={modelo}
            params={params}
            orcamento={calculo.orcamento}
            textoLista={textos.lista}
            textoWhats={textos.whats}
            onVoltar={() => irPara(3)}
            onNovo={novoOrcamento}
          />
        )}

        {noOrcamento && passo === 4 && !calculo?.orcamento && (
          <div className="flex flex-col gap-4">
            <p className="text-xl font-bold text-slate-900">Corrija as medidas para ver o resumo.</p>
            <BotaoGrande onClick={() => irPara(2)}>Voltar às medidas</BotaoGrande>
          </div>
        )}
      </main>

      {barraFixa && (
        <div className="fixed inset-x-0 bottom-0 z-20 border-t-4 border-slate-900 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-md gap-3">
            <BotaoGrande variante="neutro" className="!w-1/3" onClick={() => irPara((passo - 1) as Passo)}>
              <ArrowLeft size={28} />
            </BotaoGrande>
            <BotaoGrande disabled={!podeAvancar} onClick={() => irPara((passo + 1) as Passo)}>
              Avançar <ArrowRight size={28} />
            </BotaoGrande>
          </div>
        </div>
      )}
    </div>
  );
}