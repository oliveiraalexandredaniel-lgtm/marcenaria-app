import { Box, Shirt, UtensilsCrossed, type LucideIcon } from 'lucide-react';
import { MODELOS } from '../engine';
import type { ModeloId } from '../types';
import { Titulo } from './ui';

const ICONES: Record<string, LucideIcon> = {
  'guarda-roupa': Shirt,
  balcao: UtensilsCrossed,
  nicho: Box,
};

export default function PassoModelo({ selecionado, onEscolher }: { selecionado: ModeloId | null; onEscolher: (id: ModeloId) => void }) {
  return (
    <div>
      <Titulo sub="Toque no móvel que você vai fazer.">Qual é o móvel?</Titulo>
      <div className="flex flex-col gap-4">
        {MODELOS.map((m) => {
          const Icone = ICONES[m.icone] ?? Box;
          const ativo = m.id === selecionado;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onEscolher(m.id)}
              className={`flex items-center gap-4 rounded-2xl border-4 p-5 text-left active:bg-blue-50 ${
                ativo ? 'border-blue-900 bg-blue-50' : 'border-slate-900 bg-white'
              }`}
            >
              <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-blue-900 text-white">
                <Icone size={44} />
              </span>
              <span>
                <span className="block text-2xl font-extrabold leading-tight text-slate-900">{m.nome}</span>
                <span className="mt-1 block text-base text-slate-700">{m.descricao}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
