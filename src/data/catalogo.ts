import type { Chapa, Ferragem, Fita } from '../types';

// Catálogo inicial. Os preços já incluem a margem fixa da marcenaria.
// São valores de EXEMPLO: ajuste na tela "Tabela de Preços" do app.

const L = 2750;
const A = 1850;

export const CATALOGO_CHAPAS: Chapa[] = [
  { id: 'mdf-branco-15', nome: 'MDF Branco Tx 15mm', espessura_mm: 15, largura_chapa_mm: L, altura_chapa_mm: A, preco_chapa: 310, tem_veio: false },
  { id: 'mdf-branco-18', nome: 'MDF Branco Tx 18mm', espessura_mm: 18, largura_chapa_mm: L, altura_chapa_mm: A, preco_chapa: 365, tem_veio: false },
  { id: 'mdf-freijo-15', nome: 'MDF Amadeirado/Freijó 15mm', espessura_mm: 15, largura_chapa_mm: L, altura_chapa_mm: A, preco_chapa: 390, tem_veio: true },
  { id: 'mdf-freijo-18', nome: 'MDF Amadeirado/Freijó 18mm', espessura_mm: 18, largura_chapa_mm: L, altura_chapa_mm: A, preco_chapa: 450, tem_veio: true },
  { id: 'mdf-fundo-6', nome: 'MDF Fundo 6mm', espessura_mm: 6, largura_chapa_mm: L, altura_chapa_mm: A, preco_chapa: 120, tem_veio: false },
];

export const CATALOGO_FITAS: Fita[] = [
  { id: 'fita-branca-22', nome: 'Fita Branca 22mm', largura_mm: 22, cor: 'Branca', preco_metro: 1.9 },
  { id: 'fita-freijo-22', nome: 'Fita Freijó 22mm', largura_mm: 22, cor: 'Freijó', preco_metro: 2.1 },
  { id: 'fita-branca-35', nome: 'Fita Branca 35mm', largura_mm: 35, cor: 'Branca', preco_metro: 3.2 },
  { id: 'fita-freijo-35', nome: 'Fita Freijó 35mm', largura_mm: 35, cor: 'Freijó', preco_metro: 3.5 },
  { id: 'fita-branca-64', nome: 'Fita Branca 64mm', largura_mm: 64, cor: 'Branca', preco_metro: 5.8 },
  { id: 'fita-freijo-64', nome: 'Fita Freijó 64mm', largura_mm: 64, cor: 'Freijó', preco_metro: 6.4 },
];

export const CATALOGO_FERRAGENS: Ferragem[] = [
  { id: 'dob-reta-simples', nome: 'Dobradiça Reta Simples', categoria: 'dobradica', preco_unitario: 2.5 },
  { id: 'dob-reta-amortecedor', nome: 'Dobradiça Reta com Amortecedor', categoria: 'dobradica', preco_unitario: 7.9 },
  { id: 'dob-curva', nome: 'Dobradiça Curva', categoria: 'dobradica', preco_unitario: 3.2 },
  { id: 'pux-alca', nome: 'Puxador Alça Padrão', categoria: 'puxador', preco_unitario: 9 },
  { id: 'pux-ponto', nome: 'Puxador Ponto', categoria: 'puxador', preco_unitario: 6.5 },
  { id: 'pux-perfil-aluminio', nome: 'Perfil Puxador Alumínio (unid.)', categoria: 'puxador', preco_unitario: 38 },
];