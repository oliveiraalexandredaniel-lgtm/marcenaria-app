import type { Chapa, Ferragem, Fita, GrupoPeca, Peca } from '../types';
import { areaM2, metrosFita, qtdCorte } from './helpers';

/** Aproveitamento: soma das áreas + 20% de perda de corte. */
export const COEF_PERDA = 1.2;

export interface LinhaChapa {
  chapa: Chapa;
  pecas: Peca[];
  totalPecas: number;
  areaM2: number;
  chapasNecessarias: number;
  custo: number;
}

export interface LinhaFita {
  fita: Fita;
  metros: number;
  custo: number;
}

export interface LinhaFerragem {
  ferragem: Ferragem;
  quantidade: number;
  custo: number;
}

/** Ferragem escolhida + quantidade (entrada do cálculo). */
export interface ItemFerragem {
  ferragem: Ferragem;
  quantidade: number;
}

export interface Orcamento {
  linhasChapa: LinhaChapa[];
  linhasFita: LinhaFita[];
  linhasFerragem: LinhaFerragem[];
  totalChapas: number;
  totalFitas: number;
  totalFerragens: number;
  total: number;
  avisos: string[];
}

/** A peça cabe na chapa? Se a chapa tem veio, não pode girar 90°. */
export function cabeNaChapa(p: Peca, c: Chapa): boolean {
  const normal = p.comprimento <= c.largura_chapa_mm && p.largura <= c.altura_chapa_mm;
  const girada = p.comprimento <= c.altura_chapa_mm && p.largura <= c.largura_chapa_mm;
  return c.tem_veio ? normal : normal || girada;
}

export function calcularOrcamento(
  pecas: Peca[],
  chapaPorGrupo: Record<GrupoPeca, Chapa>,
  fitaPrincipal: Fita,
  fitaLarga: Fita,
  ferragens: ItemFerragem[] = [],
): Orcamento {
  const avisos: string[] = [];

  // Agrupa por chapa (grupos com a mesma chapa somam na mesma conta)
  const porChapa = new Map<string, LinhaChapa>();
  for (const p of pecas) {
    const chapa = chapaPorGrupo[p.grupo];
    let linha = porChapa.get(chapa.id);
    if (!linha) {
      linha = { chapa, pecas: [], totalPecas: 0, areaM2: 0, chapasNecessarias: 0, custo: 0 };
      porChapa.set(chapa.id, linha);
    }
    linha.pecas.push(p);
    linha.totalPecas += qtdCorte(p);
    linha.areaM2 += areaM2(p);
    if (!cabeNaChapa(p, chapa)) {
      avisos.push(
        `A peça "${p.nome}" (${p.comprimento} x ${p.largura} mm) não cabe na chapa ${chapa.nome}. Será preciso emendar ou mudar as medidas.`,
      );
    }
  }

  const linhasChapa = [...porChapa.values()].sort(
    (a, b) => b.chapa.espessura_mm - a.chapa.espessura_mm || a.chapa.nome.localeCompare(b.chapa.nome),
  );
  for (const l of linhasChapa) {
    const areaChapa = (l.chapa.largura_chapa_mm * l.chapa.altura_chapa_mm) / 1_000_000;
    l.chapasNecessarias = Math.ceil((l.areaM2 * COEF_PERDA) / areaChapa);
    l.custo = l.chapasNecessarias * l.chapa.preco_chapa;
  }

  // Fita de borda: metragem separada por fita (cor + largura)
  const porFita = new Map<string, LinhaFita>();
  for (const p of pecas) {
    const metros = metrosFita(p);
    if (metros <= 0) continue;
    const fita = p.fita === 'larga' ? fitaLarga : fitaPrincipal;
    const linha = porFita.get(fita.id) ?? { fita, metros: 0, custo: 0 };
    linha.metros += metros;
    porFita.set(fita.id, linha);
  }
  const linhasFita = [...porFita.values()].sort((a, b) => a.fita.largura_mm - b.fita.largura_mm);
  for (const l of linhasFita) l.custo = l.metros * l.fita.preco_metro;

  // Ferragens (dobradiças e puxadores): quantidade × preço unitário
  const linhasFerragem: LinhaFerragem[] = ferragens
    .filter((i) => i.quantidade > 0)
    .map((i) => ({ ferragem: i.ferragem, quantidade: i.quantidade, custo: i.quantidade * i.ferragem.preco_unitario }));

  const totalChapas = linhasChapa.reduce((s, l) => s + l.custo, 0);
  const totalFitas = linhasFita.reduce((s, l) => s + l.custo, 0);
  const totalFerragens = linhasFerragem.reduce((s, l) => s + l.custo, 0);
  return {
    linhasChapa,
    linhasFita,
    linhasFerragem,
    totalChapas,
    totalFitas,
    totalFerragens,
    total: totalChapas + totalFitas + totalFerragens,
    avisos,
  };
}