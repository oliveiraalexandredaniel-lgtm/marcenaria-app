import type { Chapa, ConfigMateriais, Fita, GrupoPeca, ModeloMovel, ParamsModulo } from '../types';
import { ROTULO_GRUPO } from '../types';
import { brl } from '../engine/exportar';
import { Cartao, Seletor, Titulo } from './ui';

interface Props {
  modelo: ModeloMovel;
  params: ParamsModulo;
  materiais: ConfigMateriais;
  chapas: Chapa[];
  fitas: Fita[];
  onChange: (m: ConfigMateriais) => void;
}

export default function PassoMateriais({ modelo, params, materiais, chapas, fitas, onChange }: Props) {
  const grupos = modelo.gruposUsados(params);
  const opcoesChapa = chapas.map((c) => ({ valor: c.id, rotulo: `${c.nome} — ${brl(c.preco_chapa)}` }));
  const opcoesPrincipal = fitas
    .filter((f) => f.largura_mm === 22)
    .map((f) => ({ valor: f.id, rotulo: `${f.nome} — ${brl(f.preco_metro)}/m` }));
  const opcoesLarga = fitas
    .filter((f) => f.largura_mm !== 22)
    .map((f) => ({ valor: f.id, rotulo: `${f.nome} — ${brl(f.preco_metro)}/m` }));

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
    </div>
  );
}
