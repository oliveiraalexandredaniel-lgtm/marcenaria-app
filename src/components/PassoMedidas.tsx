import { TriangleAlert } from 'lucide-react';
import type { ModeloMovel, ParamsModulo, Tamponamento } from '../types';
import EsquemaSvg from './EsquemaSvg';
import { Cartao, CampoMedida, Contador, Segmentado, Titulo } from './ui';

interface Props {
  modelo: ModeloMovel;
  params: ParamsModulo;
  erros: string[];
  espEstrutura: number;
  espPrateleira: number;
  onChange: (p: ParamsModulo) => void;
  onTamponamento: (t: Tamponamento) => void;
}

export default function PassoMedidas({ modelo, params, erros, espEstrutura, espPrateleira, onChange, onTamponamento }: Props) {
  const set = <K extends keyof ParamsModulo>(chave: K, valor: ParamsModulo[K]) => onChange({ ...params, [chave]: valor });

  return (
    <div className="flex flex-col gap-4">
      <Titulo sub={modelo.nome}>Medidas e divisões</Titulo>

      <Cartao className="sticky top-0 z-10 !p-1 shadow-lg">
        <EsquemaSvg modeloId={modelo.id} params={params} espEstrutura={espEstrutura} espPrateleira={espPrateleira} />
      </Cartao>

      <Cartao className="flex flex-col gap-4">
        <CampoMedida rotulo="Largura" valor={params.largura} onChange={(v) => set('largura', v)} />
        <CampoMedida rotulo="Altura" valor={params.altura} onChange={(v) => set('altura', v)} />
        <CampoMedida rotulo="Profundidade" valor={params.profundidade} onChange={(v) => set('profundidade', v)} />
      </Cartao>

      <Cartao className="flex flex-col gap-4">
        <Contador rotulo="Divisórias verticais" valor={params.divisorias} max={8} onChange={(v) => set('divisorias', v)} />
        <Contador rotulo="Prateleiras em cada vão" valor={params.prateleiras} max={10} onChange={(v) => set('prateleiras', v)} />
        {modelo.permitePortas && <Contador rotulo="Portas" valor={params.portas} max={6} onChange={(v) => set('portas', v)} />}
      </Cartao>

      <Cartao>
        <p className="mb-2 text-lg font-bold text-slate-900">Tamponamento (moldura engrossada na frente)</p>
        <Segmentado<Tamponamento>
          valor={params.tamponamento}
          onChange={onTamponamento}
          opcoes={[
            { valor: 'nenhum', rotulo: 'Sem' },
            { valor: 'simples', rotulo: '30 mm', sub: '2 × 15' },
            { valor: 'duplo', rotulo: '36 mm', sub: '2 × 18' },
          ]}
        />
      </Cartao>

      {erros.length > 0 && (
        <div className="flex gap-3 rounded-2xl border-4 border-red-700 bg-red-50 p-4 text-red-900" role="alert">
          <TriangleAlert className="mt-1 shrink-0" size={28} />
          <ul className="text-lg font-bold">
            {erros.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
