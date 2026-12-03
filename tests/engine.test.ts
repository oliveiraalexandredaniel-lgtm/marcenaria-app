// Testes do motor de cálculo (sem navegador). Rodar: npm test
import assert from 'node:assert/strict';
import { MODELOS, obterModelo } from '../src/engine';
import { calcularOrcamento, cabeNaChapa } from '../src/engine/orcamento';
import { gerarListaSketchCut, gerarResumoWhatsApp } from '../src/engine/exportar';
import { qtdCorte } from '../src/engine/helpers';
import { CATALOGO_CHAPAS, CATALOGO_FITAS } from '../src/data/catalogo';
import { ORDEM_GRUPOS, type Chapa, type Espessuras, type GrupoPeca, type Peca } from '../src/types';

let ok = 0;
function teste(nome: string, fn: () => void) {
  try {
    fn();
    ok++;
    console.log(`  ok  ${nome}`);
  } catch (e) {
    console.error(`FALHOU  ${nome}\n`, e);
    process.exitCode = 1;
  }
}
const chapa = (id: string): Chapa => CATALOGO_CHAPAS.find((c) => c.id === id)!;
const fita = (id: string) => CATALOGO_FITAS.find((f) => f.id === id)!;
const achar = (pecas: Peca[], nome: string) => pecas.find((p) => p.nome === nome)!;
const esp: Espessuras = { estrutura: 18, prateleira: 15, frente: 18, fundo: 6, tamponamento: 15 };
const op = { frentesFitaLarga: false };

const grupoChapas = (e: Espessuras = esp): Record<GrupoPeca, Chapa> => {
  const m = {} as Record<GrupoPeca, Chapa>;
  for (const g of ORDEM_GRUPOS) m[g] = chapa(e[g] === 6 ? 'mdf-fundo-6' : `mdf-branco-${e[g]}`);
  return m;
};

console.log('Guarda-Roupa 1200x2400x550');
const gr = obterModelo('guarda-roupa');
const pGR = gr.gerarPecas(gr.padroes, esp, op);

teste('sem erros de validação nas medidas padrão', () => assert.deepEqual(gr.validar(gr.padroes, esp), []));
teste('lateral = altura x (profundidade - fundo), 2 un', () => {
  const p = achar(pGR, 'Lateral');
  assert.deepEqual([p.comprimento, p.largura, p.quantidade], [2400, 544, 2]);
});
teste('topo e base descontam 2 x espessura da lateral', () => {
  const p = achar(pGR, 'Topo e Base');
  assert.deepEqual([p.comprimento, p.largura, p.quantidade], [1200 - 2 * 18, 544, 2]);
});
teste('prateleira desconta laterais e divisória (vão / 2), 3 por vão x 2 vãos', () => {
  const p = achar(pGR, 'Prateleira');
  assert.equal(p.comprimento, Math.floor((1200 - 36 - 15) / 2));
  assert.equal(p.largura, 544 - 20);
  assert.equal(p.quantidade, 6);
});
teste('divisória vai de topo a base', () => assert.equal(achar(pGR, 'Divisória vertical').comprimento, 2400 - 36));
teste('portas com folga', () => {
  const p = achar(pGR, 'Porta');
  assert.deepEqual([p.comprimento, p.largura, p.quantidade], [2396, 597, 2]);
});
teste('fundo menor que o vão', () => assert.deepEqual([achar(pGR, 'Fundo').comprimento, achar(pGR, 'Fundo').largura], [2390, 1190]));

teste('espessura diferente na lateral muda o desconto (20mm)', () => {
  const e2 = { ...esp, estrutura: 20 };
  const p = achar(gr.gerarPecas(gr.padroes, e2, op), 'Topo e Base');
  assert.equal(p.comprimento, 1200 - 40);
});

teste('chapas = ceil(área x 1,20 / área da chapa), por espessura', () => {
  const orc = calcularOrcamento(pGR, grupoChapas(), fita('fita-branca-22'), fita('fita-branca-35'));
  const l18 = orc.linhasChapa.find((l) => l.chapa.id === 'mdf-branco-18')!;
  const area18 = pGR.filter((p) => p.grupo === 'estrutura' || p.grupo === 'frente').reduce((s, p) => s + (p.comprimento * p.largura * qtdCorte(p)) / 1e6, 0);
  assert.equal(l18.chapasNecessarias, Math.ceil((area18 * 1.2) / ((2750 * 1850) / 1e6)));
  assert.equal(l18.chapasNecessarias, 2);
  assert.deepEqual(orc.linhasChapa.map((l) => l.chapa.espessura_mm), [18, 15, 6]);
  assert.equal(orc.linhasChapa.reduce((s, l) => s + l.custo, 0), orc.totalChapas);
  assert.equal(orc.avisos.length, 0);
});

teste('fita 22mm: metragem por peça', () => {
  const orc = calcularOrcamento(pGR, grupoChapas(), fita('fita-branca-22'), fita('fita-branca-35'));
  const esperado =
    (2400 * 2 + // laterais (1 lado x 2)
      1164 * 2 + // topo e base
      2364 + // divisória
      574 * 6 + // prateleiras
      (2396 * 2 + 597 * 2) * 2) / // portas, 4 lados x 2
    1000;
  assert.equal(orc.linhasFita.length, 1);
  assert.ok(Math.abs(orc.linhasFita[0].metros - esperado) < 1e-9);
});

console.log('Balcão');
const ba = obterModelo('balcao');
teste('balcão tem travessas e não tem topo', () => {
  const p = ba.gerarPecas(ba.padroes, esp, op);
  assert.equal(achar(p, 'Travessa superior').quantidade, 2);
  assert.equal(achar(p, 'Travessa superior').largura, 100);
  assert.ok(!p.some((x) => x.nome === 'Topo e Base'));
  assert.equal(achar(p, 'Base').comprimento, 800 - 36);
});

console.log('Nicho / Tamponamento');
const ni = obterModelo('nicho');
const pNi = ni.gerarPecas(ni.padroes, esp, op);
teste('nicho não tem portas', () => assert.ok(!pNi.some((p) => p.grupo === 'frente')));
teste('tamponamento: camadas dobram a lista de corte, mas a fita conta uma vez', () => {
  const t = achar(pNi, 'Tamponamento lateral (colar 2 a 2)');
  assert.equal(qtdCorte(t), 4);
  const orc = calcularOrcamento(pNi, grupoChapas(), fita('fita-branca-22'), fita('fita-branca-35'));
  const larga = orc.linhasFita.find((l) => l.fita.largura_mm === 35)!;
  // lateral: 2 un x 2 lados x 400 = 1600 ; topo/base: 2 un x 2 lados x 480 = 1920
  assert.ok(Math.abs(larga.metros - 3.52) < 1e-9);
  const principal = orc.linhasFita.find((l) => l.fita.largura_mm === 22)!;
  // laterais 2x400 + topo/base 2x(600-36)
  assert.ok(Math.abs(principal.metros - (800 + 1128) / 1000) < 1e-9);
});
teste('tamponamento duplo usa fita 64mm separada', () => {
  const p = { ...ni.padroes, tamponamento: 'duplo' as const };
  const e = { ...esp, tamponamento: 18 };
  const orc = calcularOrcamento(ni.gerarPecas(p, e, op), grupoChapas(e), fita('fita-branca-22'), fita('fita-branca-64'));
  assert.ok(orc.linhasFita.some((l) => l.fita.largura_mm === 64));
  assert.ok(orc.linhasFita.some((l) => l.fita.largura_mm === 22));
});
teste('frente especial usa a fita larga', () => {
  const p = gr.gerarPecas(gr.padroes, esp, { frentesFitaLarga: true });
  assert.equal(achar(p, 'Porta').fita, 'larga');
});

console.log('Validação e encaixe na chapa');
teste('medidas pequenas geram erro em português', () => {
  assert.ok(gr.validar({ ...gr.padroes, largura: 100 }, esp).length > 0);
  assert.ok(gr.validar({ ...gr.padroes, largura: 0 }, esp)[0].includes('LARGURA'));
  assert.ok(gr.validar({ ...gr.padroes, portas: 6, largura: 600 }, esp).some((m) => m.includes('Portas')));
});
teste('peça maior que a chapa gera aviso', () => {
  const p = { ...gr.padroes, altura: 3000 };
  const orc = calcularOrcamento(gr.gerarPecas(p, esp, op), grupoChapas(), fita('fita-branca-22'), fita('fita-branca-35'));
  assert.ok(orc.avisos.length > 0);
});
teste('chapa com veio não deixa a peça girar', () => {
  const peca = { comprimento: 2000, largura: 1900 } as Peca;
  assert.equal(cabeNaChapa(peca, chapa('mdf-branco-18')), false); // 1900 > 1850 e girada: 2000 > 1850
  const peca2 = { comprimento: 1900, largura: 2000 } as Peca;
  assert.equal(cabeNaChapa(peca2, chapa('mdf-branco-18')), false);
  const peca3 = { comprimento: 1800, largura: 2700 } as Peca; // só cabe girada
  assert.equal(cabeNaChapa(peca3, chapa('mdf-branco-18')), true);
  assert.equal(cabeNaChapa(peca3, chapa('mdf-freijo-18')), false);
});

console.log('Exportação');
teste('lista SketchCut no formato Comprimento;Largura;Quantidade;Nome;PodeGirar', () => {
  const orc = calcularOrcamento(pGR, grupoChapas(), fita('fita-branca-22'), fita('fita-branca-35'));
  const txt = gerarListaSketchCut(orc);
  assert.ok(txt.includes('Comprimento;Largura;Quantidade;Nome;PodeGirar'));
  assert.ok(txt.includes('2400;544;2;Lateral;1'));
  assert.ok(txt.includes('### MDF Branco Tx 18mm'));
  assert.ok(txt.indexOf('18mm') < txt.indexOf('15mm') && txt.indexOf('15mm') < txt.indexOf('6mm'));
});
teste('peças com veio saem com PodeGirar = 0', () => {
  const m = { ...grupoChapas(), estrutura: chapa('mdf-freijo-18') };
  const txt = gerarListaSketchCut(calcularOrcamento(pGR, m, fita('fita-branca-22'), fita('fita-branca-35')));
  assert.ok(txt.includes('2400;544;2;Lateral;0'));
});
teste('resumo WhatsApp traz total e lista de corte', () => {
  const orc = calcularOrcamento(pGR, grupoChapas(), fita('fita-branca-22'), fita('fita-branca-35'));
  const t = gerarResumoWhatsApp(gr, gr.padroes, orc);
  assert.ok(t.includes('*TOTAL:') && t.includes('LISTA DE CORTE') && t.includes('1200 x 2400 x 550'));
});
teste('todos os modelos geram peças com medidas positivas', () => {
  for (const m of MODELOS) {
    const pecas = m.gerarPecas(m.padroes, esp, op);
    assert.ok(pecas.length > 0);
    for (const p of pecas) assert.ok(p.comprimento > 0 && p.largura > 0 && p.comprimento >= p.largura, `${m.id}/${p.nome}`);
  }
});

console.log(`\n${ok} testes passaram.`);
