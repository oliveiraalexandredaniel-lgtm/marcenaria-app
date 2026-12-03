import type { ModeloMovel } from '../types';
import {
  gruposUsadosComum,
  pecaFundo,
  pecasDivisorias,
  pecasLaterais,
  pecasPortas,
  pecasPrateleiras,
  pecasTamponamento,
  pecasTopoEBase,
  validarComum,
} from './comum';

/** Guarda-Roupa / Caixote Padrão: 2 laterais, topo, base, divisórias, prateleiras, portas e fundo. */
export const guardaRoupa: ModeloMovel = {
  id: 'guarda-roupa',
  nome: 'Guarda-Roupa / Caixote Padrão',
  descricao: 'Caixa fechada com laterais, topo e base, divisórias, prateleiras e portas.',
  icone: 'guarda-roupa',
  padroes: { largura: 1200, altura: 2400, profundidade: 550, prateleiras: 3, divisorias: 1, portas: 2, tamponamento: 'nenhum' },
  permitePortas: true,
  espessurasPadrao: { estrutura: 18, prateleira: 15, frente: 18, fundo: 6, tamponamento: 15 },
  gruposUsados: (p) => gruposUsadosComum(p, true),
  validar: (p, e) => validarComum(p, e, true),
  gerarPecas(p, e, op) {
    return [
      ...pecasLaterais(p, e),
      ...pecasTopoEBase(p, e),
      // divisória vai de topo a base: altura - 2 × espessura da estrutura
      ...pecasDivisorias(p, e, p.altura - 2 * e.estrutura),
      ...pecasPrateleiras(p, e),
      ...pecasPortas(p, op),
      ...pecaFundo(p),
      ...pecasTamponamento(p),
    ];
  },
};
