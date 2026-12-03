import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';

// Componentes de interface simples e grandes (uso com uma mão, no celular).

export function Cartao({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border-2 border-slate-300 bg-white p-4 shadow-sm ${className}`}>{children}</section>;
}

export function Titulo({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-3">
      <h2 className="text-2xl font-extrabold text-slate-900">{children}</h2>
      {sub && <p className="mt-1 text-base text-slate-700">{sub}</p>}
    </div>
  );
}

type Variante = 'primario' | 'verde' | 'neutro' | 'perigo';
const CORES: Record<Variante, string> = {
  primario: 'bg-blue-900 text-white active:bg-blue-950',
  verde: 'bg-green-600 text-white active:bg-green-700',
  neutro: 'bg-white text-slate-900 border-2 border-slate-900 active:bg-slate-200',
  perigo: 'bg-red-700 text-white active:bg-red-800',
};

export function BotaoGrande({
  children,
  onClick,
  variante = 'primario',
  disabled,
  className = '',
}: {
  children: ReactNode;
  onClick?: () => void;
  variante?: Variante;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xl font-extrabold disabled:cursor-not-allowed disabled:opacity-40 ${CORES[variante]} ${className}`}
    >
      {children}
    </button>
  );
}

/** Campo de medida: abre o teclado numérico do celular. */
export function CampoMedida({ rotulo, valor, onChange }: { rotulo: string; valor: number; onChange: (v: number) => void }) {
  const [texto, setTexto] = useState(String(valor));
  const focado = useRef(false);

  useEffect(() => {
    if (!focado.current) setTexto(valor ? String(valor) : '');
  }, [valor]);

  return (
    <label className="block">
      <span className="mb-1 block text-lg font-bold text-slate-900">{rotulo}</span>
      <div className="flex items-center rounded-xl border-2 border-slate-900 bg-white">
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          enterKeyHint="done"
          autoComplete="off"
          placeholder="0"
          value={texto}
          onFocus={(e) => {
            focado.current = true;
            e.target.select();
          }}
          onBlur={() => {
            focado.current = false;
            setTexto(valor ? String(valor) : '');
          }}
          onChange={(e) => {
            const t = e.target.value.replace(/\D/g, '').slice(0, 5);
            setTexto(t);
            onChange(t === '' ? 0 : parseInt(t, 10));
          }}
          className="w-full min-w-0 bg-transparent px-4 py-3 text-3xl font-extrabold text-slate-900 outline-none"
        />
        <span className="pr-4 text-xl font-bold text-slate-600">mm</span>
      </div>
    </label>
  );
}

export function parseDecimal(t: string): number | null {
  let s = t.trim().replace(/[^\d.,]/g, '');
  if (!s) return null;
  // Com vírgula: ponto é separador de milhar. Sem vírgula: ponto é decimal.
  s = s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s;
  const n = parseFloat(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Campo de valor em reais. Salva ao sair do campo. */
export function CampoDecimal({ valor, onSalvar, sufixo }: { valor: number; onSalvar: (v: number) => void; sufixo?: string }) {
  const formatar = (n: number) => n.toFixed(2).replace('.', ',');
  const [texto, setTexto] = useState(formatar(valor));
  const focado = useRef(false);

  useEffect(() => {
    if (!focado.current) setTexto(formatar(valor));
  }, [valor]);

  return (
    <div className="flex items-center rounded-xl border-2 border-slate-900 bg-white">
      <span className="pl-3 text-lg font-bold text-slate-600">R$</span>
      <input
        type="text"
        inputMode="decimal"
        enterKeyHint="done"
        autoComplete="off"
        value={texto}
        onFocus={(e) => {
          focado.current = true;
          e.target.select();
        }}
        onChange={(e) => setTexto(e.target.value)}
        onBlur={() => {
          focado.current = false;
          const n = parseDecimal(texto);
          if (n === null) setTexto(formatar(valor));
          else {
            setTexto(formatar(n));
            if (n !== valor) onSalvar(n);
          }
        }}
        className="w-full min-w-0 bg-transparent px-2 py-3 text-2xl font-extrabold text-slate-900 outline-none"
      />
      {sufixo && <span className="pr-3 text-base font-bold text-slate-600">{sufixo}</span>}
    </div>
  );
}

/** Contador com botões grandes − e +. */
export function Contador({
  rotulo,
  valor,
  min = 0,
  max = 10,
  onChange,
}: {
  rotulo: string;
  valor: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex-1 text-lg font-bold leading-tight text-slate-900">{rotulo}</span>
      <button
        type="button"
        aria-label={`Diminuir ${rotulo}`}
        disabled={valor <= min}
        onClick={() => onChange(valor - 1)}
        className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-900 text-white active:bg-slate-700 disabled:opacity-30"
      >
        <Minus size={32} strokeWidth={3} />
      </button>
      <span className="w-12 text-center text-4xl font-extrabold text-slate-900">{valor}</span>
      <button
        type="button"
        aria-label={`Aumentar ${rotulo}`}
        disabled={valor >= max}
        onClick={() => onChange(valor + 1)}
        className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-900 text-white active:bg-blue-950 disabled:opacity-30"
      >
        <Plus size={32} strokeWidth={3} />
      </button>
    </div>
  );
}

/** Escolha entre poucas opções, com botões grandes lado a lado. */
export function Segmentado<T extends string>({
  opcoes,
  valor,
  onChange,
}: {
  opcoes: { valor: T; rotulo: string; sub?: string }[];
  valor: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            onClick={() => onChange(o.valor)}
            className={`min-h-16 rounded-xl border-2 px-1 py-2 text-center font-extrabold leading-tight ${
              ativo ? 'border-blue-900 bg-blue-900 text-white' : 'border-slate-900 bg-white text-slate-900 active:bg-slate-200'
            }`}
          >
            <span className="block text-lg">{o.rotulo}</span>
            {o.sub && <span className="block text-sm font-semibold opacity-90">{o.sub}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Lista de opções (menu nativo do celular, grande e fácil de tocar). */
export function Seletor({
  rotulo,
  valor,
  opcoes,
  onChange,
}: {
  rotulo: string;
  valor: string;
  opcoes: { valor: string; rotulo: string }[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-lg font-bold text-slate-900">{rotulo}</span>
      <select
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-14 w-full rounded-xl border-2 border-slate-900 bg-white px-3 py-3 text-lg font-bold text-slate-900"
      >
        {opcoes.map((o) => (
          <option key={o.valor} value={o.valor}>
            {o.rotulo}
          </option>
        ))}
      </select>
    </label>
  );
}
