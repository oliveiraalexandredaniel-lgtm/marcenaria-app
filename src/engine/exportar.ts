import type { ModeloMovel, ParamsModulo, Tamponamento } from '../types';
import type { Orcamento } from './orcamento';
import { qtdCorte } from './helpers';

// Textos de exportação (SketchCut e WhatsApp). Sem nada de navegador aqui.

/** Valores usados na coluna "PodeGirar". Se o seu SketchCut pedir outro formato, troque aqui. */
export const PODE_GIRAR_SIM = '1';
export const PODE_GIRAR_NAO = '0';
export const CABECALHO_LISTA = 'Comprimento;Largura;Quantidade;Nome;PodeGirar';

export const brl = (n: number): string => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const num2 = (n: number): string => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const limpar = (s: string): string => s.replace(/[;\r\n]+/g, ' ').trim();

/** Lista para o SketchCut, separada por chapa (espessura/cor). Linhas com ### são títulos. */
export function gerarListaSketchCut(orc: Orcamento): string {
  const blocos = orc.linhasChapa.map((l) => {
    const c = l.chapa;
    const pode = c.tem_veio ? PODE_GIRAR_NAO : PODE_GIRAR_SIM;
    const titulo = `### ${c.nome} (${c.largura_chapa_mm}x${c.altura_chapa_mm})${c.tem_veio ? ' - tem veio' : ''}`;
    const linhas = l.pecas.map((p) => `${p.comprimento};${p.largura};${qtdCorte(p)};${limpar(p.nome)};${pode}`);
    return [titulo, CABECALHO_LISTA, ...linhas].join('\n');
  });
  return blocos.join('\n\n');
}

const NOME_TAMP: Record<Tamponamento, string> = { nenhum: '', simples: 'tamponamento 30mm', duplo: 'tamponamento 36mm' };

export function gerarResumoWhatsApp(modelo: ModeloMovel, p: ParamsModulo, orc: Orcamento): string {
  const L: string[] = [];
  L.push(`*ORÇAMENTO - ${modelo.nome}*`);
  L.push(`Medidas: ${p.largura} x ${p.altura} x ${p.profundidade} mm (L x A x P)`);
  const det = [`Divisórias: ${p.divisorias}`, `Prateleiras por vão: ${p.prateleiras}`];
  if (modelo.permitePortas) det.push(`Portas: ${p.portas}`);
  if (p.tamponamento !== 'nenhum') det.push(NOME_TAMP[p.tamponamento]);
  L.push(det.join(' | '));
  L.push('');
  L.push('*Chapas*');
  for (const l of orc.linhasChapa) {
    L.push(`- ${l.chapa.nome}: ${l.chapasNecessarias} chapa(s) x ${brl(l.chapa.preco_chapa)} = ${brl(l.custo)}`);
  }
  L.push('');
  L.push('*Fitas de borda*');
  for (const l of orc.linhasFita) {
    L.push(`- ${l.fita.nome}: ${num2(l.metros)} m x ${brl(l.fita.preco_metro)} = ${brl(l.custo)}`);
  }
  if (orc.linhasFerragem.length > 0) {
    L.push('');
    L.push('*Ferragens*');
    for (const l of orc.linhasFerragem) {
      L.push(`- ${l.ferragem.nome}: ${l.quantidade} un x ${brl(l.ferragem.preco_unitario)} = ${brl(l.custo)}`);
    }
  }
  L.push('');
  L.push(`*TOTAL: ${brl(orc.total)}*`);
  L.push('');
  L.push('*LISTA DE CORTE (SketchCut)*');
  L.push(gerarListaSketchCut(orc));
  return L.join('\n');
}