import type { Chapa, ConfigMateriais, Espessuras, Ferragem, Fita, GrupoPeca, ModeloMovel, Tamponamento } from '../types';
import { ORDEM_GRUPOS } from '../types';
import type { ItemFerragem } from '../engine/orcamento';
import type { SugestaoFerragens } from '../engine/ferragens';

// Escolhas padrão de material por modelo (sem regra de cálculo aqui, só seleção do catálogo).

/** Espessura de cada camada do tamponamento: 2 × 15 = 30mm, 2 × 18 = 36mm. */
export const ESP_TAMPONAMENTO: Record<Tamponamento, number> = { nenhum: 15, simples: 15, duplo: 18 };
/** Fita larga recomendada para cada tamponamento. */
export const LARGURA_FITA_TAMPONAMENTO: Record<Tamponamento, 35 | 64> = { nenhum: 35, simples: 35, duplo: 64 };

/** Limite do contador de ferragens. */
export const MAX_FERRAGENS = 99;

function acharChapa(chapas: Chapa[], esp: number): Chapa {
  return (
    chapas.find((c) => c.espessura_mm === esp && /branco/i.test(c.nome)) ??
    chapas.find((c) => c.espessura_mm === esp) ??
    chapas[0]
  );
}

function fitaPadrao(fitas: Fita[], largura: number, cor?: string): Fita {
  return (
    fitas.find((f) => f.largura_mm === largura && f.cor === cor) ??
    fitas.find((f) => f.largura_mm === largura) ??
    fitas[0]
  );
}

/** Primeira ferragem da categoria (a primeira do catálogo é a opção mais simples). */
function ferragemPadrao(ferragens: Ferragem[], categoria: Ferragem['categoria']): string {
  return ferragens.find((f) => f.categoria === categoria)?.id ?? '';
}

export function padroesMateriais(
  modelo: ModeloMovel,
  tamp: Tamponamento,
  chapas: Chapa[],
  fitas: Fita[],
  ferragens: Ferragem[],
): ConfigMateriais {
  const chapaPorGrupo = {} as Record<GrupoPeca, string>;
  for (const g of ORDEM_GRUPOS) {
    const esp = g === 'tamponamento' ? ESP_TAMPONAMENTO[tamp] : modelo.espessurasPadrao[g];
    chapaPorGrupo[g] = acharChapa(chapas, esp).id;
  }
  const principal = fitaPadrao(fitas, 22);
  const larga = fitaPadrao(fitas, LARGURA_FITA_TAMPONAMENTO[tamp], principal.cor);
  return {
    chapaPorGrupo,
    fitaPrincipalId: principal.id,
    fitaLargaId: larga.id,
    frentesFitaLarga: false,
    dobradicaId: ferragemPadrao(ferragens, 'dobradica'),
    puxadorId: ferragemPadrao(ferragens, 'puxador'),
    qtdDobradicas: null,
    qtdPuxadores: null,
  };
}

/** Ao trocar o tamponamento, atualiza só a chapa do tamponamento e a fita larga recomendada. */
export function ajustarTamponamento(m: ConfigMateriais, tamp: Tamponamento, chapas: Chapa[], fitas: Fita[]): ConfigMateriais {
  const cor = fitas.find((f) => f.id === m.fitaPrincipalId)?.cor;
  return {
    ...m,
    chapaPorGrupo: { ...m.chapaPorGrupo, tamponamento: acharChapa(chapas, ESP_TAMPONAMENTO[tamp]).id },
    fitaLargaId: fitaPadrao(fitas, LARGURA_FITA_TAMPONAMENTO[tamp], cor).id,
  };
}

function qtdValida(n: unknown): number | null {
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= MAX_FERRAGENS ? n : null;
}

/**
 * Garante que as escolhas salvas ainda existem no catálogo (senão volta ao padrão).
 * Também aceita rascunhos antigos, salvos antes das ferragens existirem.
 */
export function sanearMateriais(
  m: Partial<ConfigMateriais>,
  modelo: ModeloMovel,
  tamp: Tamponamento,
  chapas: Chapa[],
  fitas: Fita[],
  ferragens: Ferragem[],
): ConfigMateriais {
  const padrao = padroesMateriais(modelo, tamp, chapas, fitas, ferragens);
  const chapaPorGrupo = { ...padrao.chapaPorGrupo };
  for (const g of ORDEM_GRUPOS) {
    const id = m.chapaPorGrupo?.[g];
    if (id && chapas.some((c) => c.id === id)) chapaPorGrupo[g] = id;
  }
  const dobradicaOk = ferragens.some((f) => f.id === m.dobradicaId && f.categoria === 'dobradica');
  const puxadorOk = ferragens.some((f) => f.id === m.puxadorId && f.categoria === 'puxador');
  return {
    chapaPorGrupo,
    fitaPrincipalId: fitas.some((f) => f.id === m.fitaPrincipalId) ? (m.fitaPrincipalId as string) : padrao.fitaPrincipalId,
    fitaLargaId: fitas.some((f) => f.id === m.fitaLargaId) ? (m.fitaLargaId as string) : padrao.fitaLargaId,
    frentesFitaLarga: !!m.frentesFitaLarga,
    dobradicaId: dobradicaOk ? (m.dobradicaId as string) : padrao.dobradicaId,
    puxadorId: puxadorOk ? (m.puxadorId as string) : padrao.puxadorId,
    qtdDobradicas: qtdValida(m.qtdDobradicas),
    qtdPuxadores: qtdValida(m.qtdPuxadores),
  };
}

export function resolverChapas(m: ConfigMateriais, chapas: Chapa[]): Record<GrupoPeca, Chapa> {
  const mapa = {} as Record<GrupoPeca, Chapa>;
  for (const g of ORDEM_GRUPOS) mapa[g] = chapas.find((c) => c.id === m.chapaPorGrupo[g]) ?? chapas[0];
  return mapa;
}

export function espessurasDe(mapa: Record<GrupoPeca, Chapa>): Espessuras {
  const e = {} as Espessuras;
  for (const g of ORDEM_GRUPOS) e[g] = mapa[g].espessura_mm;
  return e;
}

/** Quantidade em uso: a ajustada à mão ou, se não houver, a sugerida. */
export function quantidadesFerragens(m: ConfigMateriais, sugestao: SugestaoFerragens): SugestaoFerragens {
  return {
    dobradicas: m.qtdDobradicas ?? sugestao.dobradicas,
    puxadores: m.qtdPuxadores ?? sugestao.puxadores,
  };
}

/** Ferragens escolhidas com as quantidades finais, prontas para o cálculo do orçamento. */
export function resolverFerragens(m: ConfigMateriais, ferragens: Ferragem[], sugestao: SugestaoFerragens): ItemFerragem[] {
  const q = quantidadesFerragens(m, sugestao);
  const itens: ItemFerragem[] = [];
  const dobradica = ferragens.find((f) => f.id === m.dobradicaId);
  const puxador = ferragens.find((f) => f.id === m.puxadorId);
  if (dobradica) itens.push({ ferragem: dobradica, quantidade: q.dobradicas });
  if (puxador) itens.push({ ferragem: puxador, quantidade: q.puxadores });
  return itens;
}