import type { Chapa, ConfigMateriais, Espessuras, Fita, GrupoPeca, ModeloMovel, Tamponamento } from '../types';
import { ORDEM_GRUPOS } from '../types';

// Escolhas padrão de material por modelo (sem regra de cálculo aqui, só seleção do catálogo).

/** Espessura de cada camada do tamponamento: 2 × 15 = 30mm, 2 × 18 = 36mm. */
export const ESP_TAMPONAMENTO: Record<Tamponamento, number> = { nenhum: 15, simples: 15, duplo: 18 };
/** Fita larga recomendada para cada tamponamento. */
export const LARGURA_FITA_TAMPONAMENTO: Record<Tamponamento, 35 | 64> = { nenhum: 35, simples: 35, duplo: 64 };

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

export function padroesMateriais(modelo: ModeloMovel, tamp: Tamponamento, chapas: Chapa[], fitas: Fita[]): ConfigMateriais {
  const chapaPorGrupo = {} as Record<GrupoPeca, string>;
  for (const g of ORDEM_GRUPOS) {
    const esp = g === 'tamponamento' ? ESP_TAMPONAMENTO[tamp] : modelo.espessurasPadrao[g];
    chapaPorGrupo[g] = acharChapa(chapas, esp).id;
  }
  const principal = fitaPadrao(fitas, 22);
  const larga = fitaPadrao(fitas, LARGURA_FITA_TAMPONAMENTO[tamp], principal.cor);
  return { chapaPorGrupo, fitaPrincipalId: principal.id, fitaLargaId: larga.id, frentesFitaLarga: false };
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

/** Garante que as escolhas salvas ainda existem no catálogo (senão volta ao padrão). */
export function sanearMateriais(
  m: ConfigMateriais,
  modelo: ModeloMovel,
  tamp: Tamponamento,
  chapas: Chapa[],
  fitas: Fita[],
): ConfigMateriais {
  const padrao = padroesMateriais(modelo, tamp, chapas, fitas);
  const chapaPorGrupo = { ...padrao.chapaPorGrupo };
  for (const g of ORDEM_GRUPOS) {
    const id = m.chapaPorGrupo?.[g];
    if (id && chapas.some((c) => c.id === id)) chapaPorGrupo[g] = id;
  }
  return {
    chapaPorGrupo,
    fitaPrincipalId: fitas.some((f) => f.id === m.fitaPrincipalId) ? m.fitaPrincipalId : padrao.fitaPrincipalId,
    fitaLargaId: fitas.some((f) => f.id === m.fitaLargaId) ? m.fitaLargaId : padrao.fitaLargaId,
    frentesFitaLarga: !!m.frentesFitaLarga,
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
