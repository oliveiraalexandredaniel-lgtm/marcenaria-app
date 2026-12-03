import type { GrupoPeca, Peca, TipoFita } from '../types';

interface DadosPeca {
  nome: string;
  grupo: GrupoPeca;
  /** Medida do lado "a" (mm). */
  a: number;
  /** Medida do lado "b" (mm). */
  b: number;
  quantidade: number;
  /** Quantos lados com a medida "a" recebem fita. */
  ladosA?: 0 | 1 | 2;
  /** Quantos lados com a medida "b" recebem fita. */
  ladosB?: 0 | 1 | 2;
  camadas?: number;
  fita?: TipoFita;
}

/**
 * Cria uma peça normalizada: comprimento = maior lado, largura = menor lado.
 * A contagem de lados com fita acompanha a troca, se houver.
 */
export function criarPeca(d: DadosPeca): Peca {
  const a = Math.floor(d.a);
  const b = Math.floor(d.b);
  const la = d.ladosA ?? 0;
  const lb = d.ladosB ?? 0;
  const base = {
    nome: d.nome,
    grupo: d.grupo,
    quantidade: d.quantidade,
    camadas: d.camadas ?? 1,
    fita: d.fita ?? ('principal' as TipoFita),
  };
  return a >= b
    ? { ...base, comprimento: a, largura: b, ladosComp: la, ladosLarg: lb }
    : { ...base, comprimento: b, largura: a, ladosComp: lb, ladosLarg: la };
}

/** Quantidade que vai para a lista de corte (peças × camadas coladas). */
export function qtdCorte(p: Peca): number {
  return p.quantidade * p.camadas;
}

/** Área total (m²) ocupada pela peça na chapa. */
export function areaM2(p: Peca): number {
  return (p.comprimento * p.largura * qtdCorte(p)) / 1_000_000;
}

/** Metros de fita da peça (a fita é aplicada depois de colar as camadas). */
export function metrosFita(p: Peca): number {
  return ((p.ladosComp * p.comprimento + p.ladosLarg * p.largura) * p.quantidade) / 1000;
}
