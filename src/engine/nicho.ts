import type { ModeloMovel } from '../types';
import {
  gruposUsadosComum,
  pecaFundo,
  pecasDivisorias,
  pecasLaterais,
  pecasPrateleiras,
  pecasTamponamento,
  pecasTopoEBase,
  validarComum,
} from './comum';

/** Nicho / Tamponamento: caixa aberta (sem portas) com moldura engrossada na frente. */
export const nicho: ModeloMovel = {
  id: 'nicho',
  nome: 'Nicho / Tamponamento',
  descricao: 'Caixa aberta, sem portas, com moldura engrossada (30mm ou 36mm) na frente.',
  icone: 'nicho',
  padroes: { largura: 600, altura: 400, profundidade: 300, prateleiras: 0, divisorias: 0, portas: 0, tamponamento: 'simples' },
  permitePortas: false,
  espessurasPadrao: { estrutura: 18, prateleira: 15, frente: 18, fundo: 6, tamponamento: 15 },
  gruposUsados: (p) => gruposUsadosComum({ ...p, portas: 0 }, false),
  validar: (p, e) => validarComum(p, e, false),
  gerarPecas(p, e) {
    return [
      ...pecasLaterais(p, e),
      ...pecasTopoEBase(p, e),
      ...pecasDivisorias(p, e, p.altura - 2 * e.estrutura),
      ...pecasPrateleiras(p, e),
      ...pecaFundo(p),
      ...pecasTamponamento(p),
    ];
  },
};
