import type { ModeloMovel } from '../types';
import { criarPeca } from './helpers';
import {
  ALTURA_TRAVESSA,
  gruposUsadosComum,
  larguraInterna,
  pecaFundo,
  pecasDivisorias,
  pecasLaterais,
  pecasPortas,
  pecasPrateleiras,
  pecasTamponamento,
  profundidadeLateral,
  validarComum,
} from './comum';

/** Balcão de Cozinha: base + 2 travessas no lugar do topo (para encaixar o tampo), prateleiras e portas. */
export const balcao: ModeloMovel = {
  id: 'balcao',
  nome: 'Balcão de Cozinha',
  descricao: 'Base com travessas no topo (para o tampo), prateleira interna e portas.',
  icone: 'balcao',
  padroes: { largura: 800, altura: 720, profundidade: 550, prateleiras: 1, divisorias: 0, portas: 2, tamponamento: 'nenhum' },
  permitePortas: true,
  espessurasPadrao: { estrutura: 18, prateleira: 15, frente: 18, fundo: 6, tamponamento: 15 },
  gruposUsados: (p) => gruposUsadosComum(p, true),
  validar: (p, e) => validarComum(p, e, true),
  gerarPecas(p, e, op) {
    return [
      ...pecasLaterais(p, e),
      criarPeca({ nome: 'Base', grupo: 'estrutura', a: larguraInterna(p, e), b: profundidadeLateral(p, e), quantidade: 1, ladosA: 1 }),
      criarPeca({ nome: 'Travessa superior', grupo: 'estrutura', a: larguraInterna(p, e), b: ALTURA_TRAVESSA, quantidade: 2, ladosA: 1 }),
      // sem topo: a divisória vai da base até o tampo (altura - 1 × espessura da estrutura)
      ...pecasDivisorias(p, e, p.altura - e.estrutura),
      ...pecasPrateleiras(p, e),
      ...pecasPortas(p, op),
      ...pecaFundo(p),
      ...pecasTamponamento(p),
    ];
  },
};
