import type { ParamsModulo } from '../types';
import { FOLGA_PORTA } from './comum';

// Regras de ferragens (sem React): quantidades sugeridas de dobradiças e puxadores.

/** Altura (mm) a partir da qual a porta leva 3 dobradiças. */
export const ALTURA_3_DOBRADICAS = 1500;
/** Altura (mm) a partir da qual a porta leva 4 dobradiças. */
export const ALTURA_4_DOBRADICAS = 2000;

/** 2 dobradiças por porta; 3 se passar de 1500 mm; 4 se passar de 2000 mm. */
export function dobradicasPorPorta(alturaPorta: number): number {
  if (alturaPorta > ALTURA_4_DOBRADICAS) return 4;
  if (alturaPorta > ALTURA_3_DOBRADICAS) return 3;
  return 2;
}

export interface SugestaoFerragens {
  dobradicas: number;
  puxadores: number;
}

/** Sugestão automática: 1 puxador por porta e dobradiças conforme a altura da porta. */
export function sugerirFerragens(p: ParamsModulo, permitePortas: boolean): SugestaoFerragens {
  if (!permitePortas || p.portas <= 0 || !(p.altura > 0)) return { dobradicas: 0, puxadores: 0 };
  const alturaPorta = p.altura - 2 * FOLGA_PORTA;
  return { dobradicas: p.portas * dobradicasPorPorta(alturaPorta), puxadores: p.portas };
}