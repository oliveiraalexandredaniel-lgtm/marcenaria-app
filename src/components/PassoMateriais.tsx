import type { Chapa, ConfigMateriais, Ferragem, Fita, GrupoPeca, ModeloMovel, ParamsModulo } from '../types';
import { ROTULO_GRUPO } from '../types';
import { brl } from '../engine/exportar';
import { sugerirFerragens } from '../engine/ferragens';
import { MAX_FERRAGENS, quantidadesFerragens } from '../services/materiais';
import { Cartao, Contador, Seletor, Titulo } from './ui';

interface Props {
  modelo: ModeloMovel;
  params: ParamsModulo;
  materiais: ConfigMateriais;
  chapas: Chapa[];
  fitas: Fita[];
  ferragens: Ferragem[];
  onChange: (m: ConfigMateriais) => void;
}

interface BlocoProps {
  rotuloModelo: string;
  rotuloQtd: string;
  ferragemId: string;
  opcoes: { valor: string; rotulo: string }[];
  quantidade: number;
  sugerida: number;
  manual: boolean;
  onTrocar: (id: string) => void;
  onQuantidade: (n: number) => void;
  onAutomatico: () => void;
}

/** Seletor do modelo + contador de quantidade (sugestão automática ou ajuste manual). */
function BlocoFerragem(p: BlocoProps) {
  return (
    <div className="flex flex-col gap-3">
      {p.opcoes.length > 0 && <Seletor rotulo={p.rotuloModelo} valor={p.ferragemId} opcoes={p.opcoes} onChange={p.onTrocar} />}
      <Contador rotulo={p.rotuloQtd} valor={p.quantidade} min={0} max={MAX_FERRAGENS} onChange={p.onQuantidade} />
      {p.manual ? (
        <button
          type="button"
          onClick={p.onAutomatico}
          className="min-h-12 rounded-xl border-2 border-slate-900 bg-white px-3 py-2 text-base font-extrabold text-slate-900 active:bg-slate-200"
        >
          Ajustado à mão. Voltar à sugestão ({p.sugerida})
        </button>
      ) : (
        <p className="text-base font-semibold text-slate-700">Quantidade sugerida automaticamente. Use + e − para ajustar.</p>
      )}
    </div>
  );
}

export default function PassoMateriais({ modelo, params, materiais, chapas, fitas, ferragens, onChange }: Props) {
  const grupos = modelo.gruposUsados(params);
  const opcoesChapa = chapas.map((c) => ({ valor: c.id, rotulo: `${c.nome} — ${brl(c.preco_chapa)}` }));
  const opcoesPrincipal = fitas
    .filter((f) => f.largura_mm === 22)
    .map((f) => ({ valor: f.id, rotulo: `${f.nome} — ${brl(f.preco_metro)}/m` }));
  const opcoesLarga = fitas
    .filter((f) => f.largura_mm !== 22)
    .map((f) => ({ valor: f.id, rotulo: `${f.nome} — ${brl(f.preco_metro)}/m` }));
  const opcoesDobradica = ferragens
    .filter((f) => f.categoria === 'dobradica')
    .map((f) => ({ valor: f.id, rotulo: `${f.nome} — ${brl(f.preco_unitario)}` }));
  const opcoesPuxador = ferragens
    .filter((f) => f.categoria === 'puxador')
    .map((f) => ({ valor: f.id, rotulo: `${f.nome} — ${brl(f.preco_unitario)}` }));

  const sugestao = sugerirFerragens(params, modelo.permitePortas);
  const qtd = quantidadesFerragens(materiais, sugestao);

  const temPortas = modelo.permitePortas && params.portas > 0;
  const mostrarLarga = params.tamponamento !== 'nenhum' || (temPortas && materiais.frentesFitaLarga);
  const espTamp = chapas.find((c) => c.id === materiais.chapaPorGrupo.tamponamento)?.espessura_mm ?? 0;

  const trocarChapa = (g: GrupoPeca, id: string) =>
    onChange({ ...materiais, chapaPorGrupo: { ...materiais.chapaPorGrupo, [g]: id } });

  return (
    <div className="flex flex-col gap-4">
      <Titulo sub="Já vem preenchido com o padrão. Troque só se precisar.">Materiais e fitas</Titulo>

      <Cartao className="flex flex-col gap-4">
        <h3 className="text-xl font-extrabold text-slate-900">Chapas de MDF</h3>
        {grupos.map((g) => (
          <div key={g}>
            <Seletor rotulo={ROTULO_GRUPO[g]} valor={materiais.chapaPorGrupo[g]} opcoes={opcoesChapa} onChange={(id) => trocarChapa(g, id)} />
            {g === 'tamponamento' && espTamp > 0 && (
              <p className="mt-1 text-base font-semibold text-slate-700">
                2 camadas de {espTamp} mm coladas = {2 * espTamp} mm de espessura
              </p>
            )}
          </div>
        ))}
      </Cartao>

      <Cartao className="flex flex-col gap-4">
        <h3 className="text-xl font-extrabold text-slate-900">Fitas de borda</h3>
        <Seletor
          rotulo="Fita principal (22 mm)"
          valor={materiais.fitaPrincipalId}
          opcoes={opcoesPrincipal}
          onChange={(id) => onChange({ ...materiais, fitaPrincipalId: id })}
        />

        {temPortas && (
          <button
            type="button"
            onClick={() => onChange({ ...materiais, frentesFitaLarga: !materiais.frentesFitaLarga })}
            className={`min-h-16 rounded-xl border-2 px-4 py-3 text-left text-lg font-extrabold ${
              materiais.frentesFitaLarga ? 'border-blue-900 bg-blue-900 text-white' : 'border-slate-900 bg-white text-slate-900'
            }`}
          >
            {materiais.frentesFitaLarga ? '✔ ' : ''}Usar fita larga também nas portas (frente especial)
          </button>
        )}

        {mostrarLarga ? (
          <div>
            <Seletor
              rotulo="Fita larga (35 ou 64 mm)"
              valor={materiais.fitaLargaId}
              opcoes={opcoesLarga}
              onChange={(id) => onChange({ ...materiais, fitaLargaId: id })}
            />
            {params.tamponamento !== 'nenhum' && (
              <p className="mt-1 text-base font-semibold text-slate-700">
                Usada no tamponamento. Recomendado: {params.tamponamento === 'simples' ? '35 mm (para 30 mm)' : '64 mm (para 36 mm)'}.
              </p>
            )}
          </div>
        ) : (
          <p className="text-base text-slate-700">Este móvel não usa fita larga. Ela aparece aqui quando você ativa tamponamento ou frente especial.</p>
        )}
      </Cartao>

      <Cartao className="flex flex-col gap-5">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900">Ferragens</h3>
          <p className="mt-1 text-base text-slate-700">
            {temPortas
              ? 'Sugestão: 1 puxador por porta e 2 dobradiças por porta (3 se a porta passar de 1500 mm, 4 se passar de 2000 mm).'
              : 'Este móvel não tem portas, então a sugestão é zero. Use + para adicionar se precisar.'}
          </p>
        </div>

        <BlocoFerragem
          rotuloModelo="Modelo da dobradiça"
          rotuloQtd="Dobradiças"
          ferragemId={materiais.dobradicaId}
          opcoes={opcoesDobradica}
          quantidade={qtd.dobradicas}
          sugerida={sugestao.dobradicas}
          manual={materiais.qtdDobradicas !== null}
          onTrocar={(id) => onChange({ ...materiais, dobradicaId: id })}
          onQuantidade={(n) => onChange({ ...materiais, qtdDobradicas: n })}
          onAutomatico={() => onChange({ ...materiais, qtdDobradicas: null })}
        />

        <div className="border-t-2 border-slate-200" />

        <BlocoFerragem
          rotuloModelo="Modelo do puxador"
          rotuloQtd="Puxadores"
          ferragemId={materiais.puxadorId}
          opcoes={opcoesPuxador}
          quantidade={qtd.puxadores}
          sugerida={sugestao.puxadores}
          manual={materiais.qtdPuxadores !== null}
          onTrocar={(id) => onChange({ ...materiais, puxadorId: id })}
          onQuantidade={(n) => onChange({ ...materiais, qtdPuxadores: n })}
          onAutomatico={() => onChange({ ...materiais, qtdPuxadores: null })}
        />
      </Cartao>
    </div>
  );
}