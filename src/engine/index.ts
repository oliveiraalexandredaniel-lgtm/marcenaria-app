import type { ModeloId, ModeloMovel } from '../types';
import { guardaRoupa } from './guardaRoupa';
import { balcao } from './balcao';
import { nicho } from './nicho';

/**
 * Registro dos modelos de móvel.
 * Para adicionar um móvel novo: crie um arquivo nesta pasta que exporte um ModeloMovel
 * (veja nicho.ts, o mais simples), inclua o id em ModeloId (src/types.ts) e coloque aqui na lista.
 * Nenhuma tela precisa ser alterada.
 */
export const MODELOS: ModeloMovel[] = [guardaRoupa, balcao, nicho];

export function obterModelo(id: ModeloId): ModeloMovel {
  const m = MODELOS.find((x) => x.id === id);
  if (!m) throw new Error(`Modelo desconhecido: ${id}`);
  return m;
}
