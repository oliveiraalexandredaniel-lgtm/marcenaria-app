import { useRef, useState } from 'react';
import { ArrowLeft, Check, Copy, Download, Lock, MessageCircle, RotateCcw, RotateCw, TriangleAlert } from 'lucide-react';
import type { ModeloMovel, ParamsModulo } from '../types';
import type { Orcamento } from '../engine/orcamento';
import { COEF_PERDA } from '../engine/orcamento';
import { qtdCorte } from '../engine/helpers';
import { brl, num2 } from '../engine/exportar';
import { baixarTxt, compartilharWhatsApp, copiarTexto } from '../services/compartilhar';
import { BotaoGrande, Cartao, Titulo } from './ui';

interface Props {
  modelo: ModeloMovel;
  params: ParamsModulo;
  orcamento: Orcamento;
  textoLista: string;
  textoWhats: string;
  onVoltar: () => void;
  onNovo: () => void;
}

/** Botão de toque único que copia só um valor (ex.: "400"). */
function BotaoCopia({
  rotulo,
  valor,
  copiado,
  onCopiar,
  className = '',
}: {
  rotulo: string;
  valor: string;
  copiado: boolean;
  onCopiar: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onCopiar}
      aria-label={`Copiar ${rotulo}: ${valor}`}
      className={`flex min-h-16 flex-col items-center justify-center rounded-xl border-2 px-2 py-1 text-center ${
        copiado ? 'border-green-700 bg-green-600 text-white' : 'border-slate-900 bg-white text-slate-900 active:bg-slate-200'
      } ${className}`}
    >
      <span className={`flex items-center gap-1 text-xs font-bold uppercase ${copiado ? 'text-white' : 'text-slate-600'}`}>
        {copiado && <Check size={14} strokeWidth={4} />}
        {copiado ? 'Copiado!' : rotulo}
      </span>
      <span className="break-words text-2xl font-extrabold leading-tight">{valor}</span>
    </button>
  );
}

export default function PassoResumo({ modelo, params, orcamento, textoLista, textoWhats, onVoltar, onNovo }: Props) {
  const [aviso, setAviso] = useState('');
  const [copiado, setCopiado] = useState(false);
  const [copiadoChave, setCopiadoChave] = useState<string | null>(null);
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);

  const mostrar = (msg: string) => {
    setAviso(msg);
    setTimeout(() => setAviso(''), 4000);
  };

  const copiar = async () => {
    const ok = await copiarTexto(textoLista);
    setCopiado(ok);
    mostrar(ok ? 'Lista copiada!' : 'Não consegui copiar. Use o botão Baixar .txt.');
    if (ok) setTimeout(() => setCopiado(false), 3000);
  };

  /** Copia um único valor e mostra "Copiado!" por 1 segundo. */
  const copiarValor = async (chave: string, valor: string) => {
    const ok = await copiarTexto(valor);
    if (!ok) {
      mostrar('Não consegui copiar. Tente de novo.');
      return;
    }
    if (temporizador.current) clearTimeout(temporizador.current);
    setCopiadoChave(chave);
    temporizador.current = setTimeout(() => setCopiadoChave(null), 1000);
  };

  const baixar = () => {
    baixarTxt(`orcamento-${modelo.id}-${params.largura}x${params.altura}x${params.profundidade}.txt`, textoWhats.replace(/\*/g, ''));
    mostrar('Arquivo .txt baixado.');
  };

  const compartilhar = async () => {
    const r = await compartilharWhatsApp(textoWhats);
    if (r === 'whatsapp') mostrar('Abrindo o WhatsApp…');
  };

  return (
    <div className="flex flex-col gap-4 pb-28">
      <Titulo sub={`${modelo.nome} — ${params.largura} x ${params.altura} x ${params.profundidade} mm`}>Resumo e custo</Titulo>

      {orcamento.avisos.length > 0 && (
        <div className="flex gap-3 rounded-2xl border-4 border-amber-600 bg-amber-50 p-4 text-amber-950" role="alert">
          <TriangleAlert className="mt-1 shrink-0" size={28} />
          <ul className="text-lg font-bold">
            {orcamento.avisos.map((a) => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        </div>
      )}

      <section className="rounded-2xl bg-blue-900 p-4 text-white shadow-sm">
        <p className="text-lg font-bold text-blue-100">Custo total</p>
        <p className="text-5xl font-extrabold">{brl(orcamento.total)}</p>
        <p className="mt-2 text-base font-semibold text-blue-100">
          Chapas {brl(orcamento.totalChapas)} + Fitas {brl(orcamento.totalFitas)} + Ferragens {brl(orcamento.totalFerragens)}
        </p>
      </section>

      <h3 className="text-xl font-extrabold text-slate-900">Chapas e peças</h3>
      {orcamento.linhasChapa.map((l) => (
        <Cartao key={l.chapa.id}>
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-xl font-extrabold text-slate-900">{l.chapa.nome}</h4>
            <span className="shrink-0 rounded-lg bg-blue-900 px-2 py-1 text-lg font-extrabold text-white">
              {l.chapasNecessarias} chapa{l.chapasNecessarias === 1 ? '' : 's'}
            </span>
          </div>
          <p className="mt-1 text-base font-semibold text-slate-700">
            {brl(l.chapa.preco_chapa)} cada = <span className="font-extrabold text-slate-900">{brl(l.custo)}</span>
          </p>
          <p className="text-sm text-slate-600">
            Peças: {num2(l.areaM2)} m² (+{Math.round((COEF_PERDA - 1) * 100)}% de perda){l.chapa.tem_veio ? ' · tem veio, não gira' : ''}
          </p>
          <ul className="mt-3 divide-y divide-slate-200 border-t-2 border-slate-200">
            {l.pecas.map((p) => (
              <li key={`${p.grupo}-${p.nome}`} className="flex items-center justify-between gap-2 py-2 text-base">
                <span className="font-bold text-slate-900">{p.nome}</span>
                <span className="shrink-0 font-mono font-bold text-slate-900">
                  {p.comprimento} × {p.largura} <span className="ml-1 rounded bg-slate-900 px-1.5 py-0.5 text-white">{qtdCorte(p)}x</span>
                </span>
              </li>
            ))}
          </ul>
        </Cartao>
      ))}

      <h3 className="text-xl font-extrabold text-slate-900">Fitas de borda</h3>
      <Cartao>
        {orcamento.linhasFita.length === 0 ? (
          <p className="text-base text-slate-700">Nenhuma fita necessária.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {orcamento.linhasFita.map((l) => (
              <li key={l.fita.id} className="py-2">
                <p className="text-lg font-extrabold text-slate-900">{l.fita.nome}</p>
                <p className="text-base font-semibold text-slate-700">
                  {num2(l.metros)} m × {brl(l.fita.preco_metro)} = <span className="font-extrabold text-slate-900">{brl(l.custo)}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </Cartao>

      <h3 className="text-xl font-extrabold text-slate-900">Ferragens</h3>
      <Cartao>
        {orcamento.linhasFerragem.length === 0 ? (
          <p className="text-base text-slate-700">Nenhuma ferragem. Para incluir, volte aos Materiais.</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {orcamento.linhasFerragem.map((l) => (
              <li key={l.ferragem.id} className="py-2">
                <p className="text-lg font-extrabold text-slate-900">{l.ferragem.nome}</p>
                <p className="text-base font-semibold text-slate-700">
                  {l.quantidade} un × {brl(l.ferragem.preco_unitario)} = <span className="font-extrabold text-slate-900">{brl(l.custo)}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
      </Cartao>

      <h3 className="text-xl font-extrabold text-slate-900">Lançamento rápido no SketchCut</h3>
      <p className="-mt-2 text-base text-slate-700">Toque em cada valor para copiar e cole no SketchCut. Veja ao lado se a peça pode girar.</p>
      {orcamento.linhasChapa.map((l) => (
        <div key={`rapido-${l.chapa.id}`} className="flex flex-col gap-2">
          <h4 className="rounded-xl bg-slate-900 px-3 py-2 text-lg font-extrabold text-white">
            {l.chapa.nome}
            <span className="block text-sm font-semibold text-slate-300">
              {l.chapa.tem_veio ? 'Tem veio: nenhuma peça gira' : 'Sem veio: todas as peças podem girar'}
            </span>
          </h4>
          {l.pecas.map((p, i) => {
            const chave = `${l.chapa.id}-${i}`;
            const campo = (nome: string) => `${chave}-${nome}`;
            const comp = String(p.comprimento);
            const larg = String(p.largura);
            const qtd = String(qtdCorte(p));
            return (
              <div key={chave} className="rounded-2xl border-2 border-slate-300 bg-white p-2 shadow-sm">
                <div className="grid grid-cols-3 gap-2">
                  <BotaoCopia rotulo="Comprimento" valor={comp} copiado={copiadoChave === campo('comp')} onCopiar={() => copiarValor(campo('comp'), comp)} />
                  <BotaoCopia rotulo="Largura" valor={larg} copiado={copiadoChave === campo('larg')} onCopiar={() => copiarValor(campo('larg'), larg)} />
                  <BotaoCopia rotulo="Qtd" valor={qtd} copiado={copiadoChave === campo('qtd')} onCopiar={() => copiarValor(campo('qtd'), qtd)} />
                </div>
                <div className="mt-2 flex gap-2">
                  {l.chapa.tem_veio ? (
                    <div className="flex w-28 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-amber-600 bg-amber-100 px-1 py-1 text-center text-amber-950">
                      <Lock size={26} />
                      <span className="text-xs font-extrabold leading-tight">NÃO GIRA (tem veio)</span>
                    </div>
                  ) : (
                    <div className="flex w-28 shrink-0 flex-col items-center justify-center rounded-xl border-2 border-green-700 bg-green-100 px-1 py-1 text-center text-green-900">
                      <RotateCw size={26} />
                      <span className="text-xs font-extrabold leading-tight">PODE GIRAR</span>
                    </div>
                  )}
                  <BotaoCopia
                    className="flex-1"
                    rotulo="Nome"
                    valor={p.nome}
                    copiado={copiadoChave === campo('nome')}
                    onCopiar={() => copiarValor(campo('nome'), p.nome)}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ))}

      <h3 className="text-xl font-extrabold text-slate-900">Lista de corte (SketchCut)</h3>
      <Cartao className="!p-3">
        <pre className="max-h-72 overflow-auto whitespace-pre rounded-xl bg-slate-900 p-3 text-sm text-green-300">{textoLista}</pre>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <BotaoGrande variante="neutro" onClick={copiar}>
            {copiado ? <Check size={26} /> : <Copy size={26} />} Copiar lista
          </BotaoGrande>
          <BotaoGrande variante="neutro" onClick={baixar}>
            <Download size={26} /> Baixar .txt
          </BotaoGrande>
        </div>
      </Cartao>

      <BotaoGrande variante="neutro" onClick={onNovo}>
        <RotateCcw size={26} /> Novo orçamento
      </BotaoGrande>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t-4 border-slate-900 bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-md">
          {aviso && <p className="mb-2 text-center text-lg font-extrabold text-green-800">{aviso}</p>}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onVoltar}
              aria-label="Voltar"
              className="flex min-h-16 w-20 shrink-0 items-center justify-center rounded-2xl border-2 border-slate-900 bg-white text-slate-900 active:bg-slate-200"
            >
              <ArrowLeft size={32} />
            </button>
            <BotaoGrande variante="verde" onClick={compartilhar}>
              <MessageCircle size={28} /> Compartilhar no WhatsApp
            </BotaoGrande>
          </div>
        </div>
      </div>
    </div>
  );
}