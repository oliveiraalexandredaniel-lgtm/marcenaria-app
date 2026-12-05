import { RotateCcw } from 'lucide-react';
import type { Chapa, Ferragem, Fita } from '../types';
import { BotaoGrande, Cartao, CampoDecimal, Titulo } from './ui';

interface Props {
  chapas: Chapa[];
  fitas: Fita[];
  ferragens: Ferragem[];
  onSalvarChapa: (c: Chapa) => void;
  onSalvarFita: (f: Fita) => void;
  onSalvarFerragem: (f: Ferragem) => void;
  onRestaurar: () => void;
}

/** Tela simples para ajustar preços (salva ao sair de cada campo). */
export default function TabelaPrecos({ chapas, fitas, ferragens, onSalvarChapa, onSalvarFita, onSalvarFerragem, onRestaurar }: Props) {
  const dobradicas = ferragens.filter((f) => f.categoria === 'dobradica');
  const puxadores = ferragens.filter((f) => f.categoria === 'puxador');

  return (
    <div className="flex flex-col gap-4">
      <Titulo sub="Toque no valor, digite o novo preço e saia do campo. Salva sozinho.">Tabela de Preços</Titulo>

      <h3 className="text-xl font-extrabold text-slate-900">Chapas de MDF (preço da chapa)</h3>
      {chapas.map((c) => (
        <Cartao key={c.id}>
          <p className="mb-2 text-lg font-extrabold text-slate-900">{c.nome}</p>
          <p className="mb-2 text-sm text-slate-600">
            {c.largura_chapa_mm} x {c.altura_chapa_mm} mm{c.tem_veio ? ' · tem veio' : ''}
          </p>
          <CampoDecimal valor={c.preco_chapa} onSalvar={(v) => onSalvarChapa({ ...c, preco_chapa: v })} />
        </Cartao>
      ))}

      <h3 className="mt-2 text-xl font-extrabold text-slate-900">Fitas de borda (preço do metro)</h3>
      {fitas.map((f) => (
        <Cartao key={f.id}>
          <p className="mb-2 text-lg font-extrabold text-slate-900">{f.nome}</p>
          <CampoDecimal valor={f.preco_metro} sufixo="/ metro" onSalvar={(v) => onSalvarFita({ ...f, preco_metro: v })} />
        </Cartao>
      ))}

      <h3 className="mt-2 text-xl font-extrabold text-slate-900">Dobradiças (preço da unidade)</h3>
      {dobradicas.map((f) => (
        <Cartao key={f.id}>
          <p className="mb-2 text-lg font-extrabold text-slate-900">{f.nome}</p>
          <CampoDecimal valor={f.preco_unitario} sufixo="/ unid." onSalvar={(v) => onSalvarFerragem({ ...f, preco_unitario: v })} />
        </Cartao>
      ))}

      <h3 className="mt-2 text-xl font-extrabold text-slate-900">Puxadores (preço da unidade)</h3>
      {puxadores.map((f) => (
        <Cartao key={f.id}>
          <p className="mb-2 text-lg font-extrabold text-slate-900">{f.nome}</p>
          <CampoDecimal valor={f.preco_unitario} sufixo="/ unid." onSalvar={(v) => onSalvarFerragem({ ...f, preco_unitario: v })} />
        </Cartao>
      ))}

      <BotaoGrande
        variante="perigo"
        onClick={() => {
          if (window.confirm('Voltar todos os preços para os valores iniciais?')) onRestaurar();
        }}
      >
        <RotateCcw size={26} /> Restaurar preços iniciais
      </BotaoGrande>
    </div>
  );
}