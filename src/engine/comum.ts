import type { Espessuras, GrupoPeca, OpcoesGeracao, ParamsModulo, Peca } from '../types';
import { ORDEM_GRUPOS } from '../types';
import { criarPeca } from './helpers';

// Regras de marcenaria compartilhadas pelos modelos de móvel.
// Cada módulo (guardaRoupa.ts, balcao.ts, nicho.ts) combina estas peças do seu jeito.

/** O fundo (costas) é menor que o vão para entrar sem forçar (mm no total). */
export const FOLGA_FUNDO = 10;
/** As prateleiras ficam recuadas na frente (mm). */
export const RECUO_PRATELEIRA = 20;
/** Folga entre portas e nas bordas das portas (mm). */
export const FOLGA_PORTA = 2;
/** Largura das tiras do tamponamento (mm). */
export const LARGURA_TAMPONAMENTO = 60;
/** Altura das travessas superiores do balcão (mm). */
export const ALTURA_TRAVESSA = 100;
/** Vão mínimo útil entre duas peças verticais (mm). */
export const VAO_MINIMO = 80;

/** Profundidade das laterais: o fundo é pregado nas costas e conta na profundidade total. */
export const profundidadeLateral = (p: ParamsModulo, e: Espessuras): number => p.profundidade - e.fundo;

export const larguraInterna = (p: ParamsModulo, e: Espessuras): number => p.largura - 2 * e.estrutura;

export function pecasLaterais(p: ParamsModulo, e: Espessuras): Peca[] {
  return [
    criarPeca({ nome: 'Lateral', grupo: 'estrutura', a: p.altura, b: profundidadeLateral(p, e), quantidade: 2, ladosA: 1 }),
  ];
}

export function pecasTopoEBase(p: ParamsModulo, e: Espessuras): Peca[] {
  return [
    criarPeca({ nome: 'Topo e Base', grupo: 'estrutura', a: larguraInterna(p, e), b: profundidadeLateral(p, e), quantidade: 2, ladosA: 1 }),
  ];
}

export function pecasDivisorias(p: ParamsModulo, e: Espessuras, alturaDivisoria: number): Peca[] {
  if (p.divisorias <= 0) return [];
  return [
    criarPeca({ nome: 'Divisória vertical', grupo: 'prateleira', a: alturaDivisoria, b: profundidadeLateral(p, e), quantidade: p.divisorias, ladosA: 1 }),
  ];
}

/** Largura de cada prateleira = vão interno dividido igualmente entre as divisórias. */
export function larguraPrateleira(p: ParamsModulo, e: Espessuras): number {
  const vao = larguraInterna(p, e) - p.divisorias * e.prateleira;
  return Math.floor(vao / (p.divisorias + 1));
}

export function pecasPrateleiras(p: ParamsModulo, e: Espessuras): Peca[] {
  if (p.prateleiras <= 0) return [];
  return [
    criarPeca({
      nome: 'Prateleira',
      grupo: 'prateleira',
      a: larguraPrateleira(p, e),
      b: profundidadeLateral(p, e) - RECUO_PRATELEIRA,
      quantidade: p.prateleiras * (p.divisorias + 1),
      ladosA: 1,
    }),
  ];
}

export function larguraPorta(p: ParamsModulo): number {
  return Math.floor((p.largura - (p.portas + 1) * FOLGA_PORTA) / p.portas);
}

export function pecasPortas(p: ParamsModulo, op: OpcoesGeracao): Peca[] {
  if (p.portas <= 0) return [];
  return [
    criarPeca({
      nome: 'Porta',
      grupo: 'frente',
      a: p.altura - 2 * FOLGA_PORTA,
      b: larguraPorta(p),
      quantidade: p.portas,
      ladosA: 2,
      ladosB: 2,
      fita: op.frentesFitaLarga ? 'larga' : 'principal',
    }),
  ];
}

export function pecaFundo(p: ParamsModulo): Peca[] {
  return [criarPeca({ nome: 'Fundo', grupo: 'fundo', a: p.altura - FOLGA_FUNDO, b: p.largura - FOLGA_FUNDO, quantidade: 1 })];
}

/**
 * Tamponamento = moldura colada na frente, feita de tiras com 2 camadas coladas
 * (2 × 15mm = 30mm  ou  2 × 18mm = 36mm). A fita larga cobre a espessura engrossada.
 */
export function pecasTamponamento(p: ParamsModulo): Peca[] {
  if (p.tamponamento === 'nenhum') return [];
  const L = LARGURA_TAMPONAMENTO;
  return [
    criarPeca({ nome: 'Tamponamento lateral (colar 2 a 2)', grupo: 'tamponamento', a: p.altura, b: L, quantidade: 2, camadas: 2, ladosA: 2, fita: 'larga' }),
    criarPeca({ nome: 'Tamponamento topo/base (colar 2 a 2)', grupo: 'tamponamento', a: p.largura - 2 * L, b: L, quantidade: 2, camadas: 2, ladosA: 2, fita: 'larga' }),
  ];
}

export function gruposUsadosComum(p: ParamsModulo, permitePortas: boolean): GrupoPeca[] {
  const usados = new Set<GrupoPeca>(['estrutura', 'fundo']);
  if (p.prateleiras > 0 || p.divisorias > 0) usados.add('prateleira');
  if (permitePortas && p.portas > 0) usados.add('frente');
  if (p.tamponamento !== 'nenhum') usados.add('tamponamento');
  return ORDEM_GRUPOS.filter((g) => usados.has(g));
}

/** Verificações comuns: devolve mensagens simples em português (lista vazia = tudo certo). */
export function validarComum(p: ParamsModulo, e: Espessuras, permitePortas: boolean): string[] {
  const erros: string[] = [];
  if (!(p.largura > 0)) erros.push('Informe a LARGURA do módulo.');
  if (!(p.altura > 0)) erros.push('Informe a ALTURA do módulo.');
  if (!(p.profundidade > 0)) erros.push('Informe a PROFUNDIDADE do módulo.');
  if (erros.length) return erros;

  const minLargura = 2 * e.estrutura + p.divisorias * e.prateleira + (p.divisorias + 1) * VAO_MINIMO;
  if (p.largura < minLargura) {
    erros.push(
      p.divisorias > 0
        ? `Largura pequena demais para ${p.divisorias} divisória(s). Mínimo: ${minLargura} mm.`
        : `Largura pequena demais. Mínimo: ${minLargura} mm.`,
    );
  }
  const minAltura = 2 * e.estrutura + 100;
  if (p.altura < minAltura) erros.push(`Altura pequena demais. Mínimo: ${minAltura} mm.`);
  const minProf = e.fundo + RECUO_PRATELEIRA + 60;
  if (p.profundidade < minProf) erros.push(`Profundidade pequena demais. Mínimo: ${minProf} mm.`);
  if (permitePortas && p.portas > 0 && larguraPorta(p) < 150) {
    erros.push('Portas ficariam muito estreitas. Diminua a quantidade de portas.');
  }
  if (p.tamponamento !== 'nenhum') {
    const minTamp = 2 * LARGURA_TAMPONAMENTO + 100;
    if (p.largura < minTamp || p.altura < minTamp) erros.push(`Medidas pequenas demais para o tamponamento (mínimo ${minTamp} mm).`);
  }
  return erros;
}
