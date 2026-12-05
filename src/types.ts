// ---------------------------------------------------------------------------
// Tipos compartilhados (motor de cálculo, banco de dados e interface)
// ---------------------------------------------------------------------------

/** Grupos de peças: cada grupo pode ter uma chapa (material/espessura) própria. */
export type GrupoPeca = 'estrutura' | 'prateleira' | 'frente' | 'fundo' | 'tamponamento';

export const ORDEM_GRUPOS: GrupoPeca[] = ['estrutura', 'prateleira', 'frente', 'fundo', 'tamponamento'];

export const ROTULO_GRUPO: Record<GrupoPeca, string> = {
  estrutura: 'Estrutura / Laterais',
  prateleira: 'Prateleiras / Divisórias',
  frente: 'Portas / Frentes',
  fundo: 'Fundo',
  tamponamento: 'Tamponamento (2 camadas coladas)',
};

export type Tamponamento = 'nenhum' | 'simples' | 'duplo';
export type ModeloId = 'guarda-roupa' | 'balcao' | 'nicho';
export type TipoFita = 'principal' | 'larga';

export interface Chapa {
  id: string;
  nome: string;
  espessura_mm: number;
  /** Comprimento da chapa (sentido do veio), ex.: 2750 */
  largura_chapa_mm: number;
  /** Largura da chapa, ex.: 1850 */
  altura_chapa_mm: number;
  preco_chapa: number;
  /** true = tem veio, a peça NÃO pode girar 90° no plano de corte */
  tem_veio: boolean;
}

export interface Fita {
  id: string;
  nome: string;
  largura_mm: 22 | 35 | 64;
  cor: string;
  preco_metro: number;
}

export type CategoriaFerragem = 'dobradica' | 'puxador';

/** Ferragem vendida por unidade (dobradiça ou puxador). */
export interface Ferragem {
  id: string;
  nome: string;
  categoria: CategoriaFerragem;
  preco_unitario: number;
}

/** Medidas e divisões informadas pelo usuário (milímetros). */
export interface ParamsModulo {
  largura: number;
  altura: number;
  profundidade: number;
  /** Prateleiras em CADA vão (entre laterais/divisórias). */
  prateleiras: number;
  divisorias: number;
  portas: number;
  tamponamento: Tamponamento;
}

/** Espessura (mm) escolhida para cada grupo — é o que o motor precisa para descontar medidas. */
export type Espessuras = Record<GrupoPeca, number>;

export interface OpcoesGeracao {
  /** Usa fita larga também nas bordas das portas/frentes (detalhe especial). */
  frentesFitaLarga: boolean;
}

export interface Peca {
  nome: string;
  grupo: GrupoPeca;
  /** Sempre o maior lado. */
  comprimento: number;
  /** Sempre o menor lado. */
  largura: number;
  /** Quantidade de peças montadas. */
  quantidade: number;
  /** Camadas coladas por peça (tamponamento = 2). A lista de corte usa quantidade × camadas. */
  camadas: number;
  /** Quantos lados do tamanho "comprimento" recebem fita (0 a 2). */
  ladosComp: 0 | 1 | 2;
  /** Quantos lados do tamanho "largura" recebem fita (0 a 2). */
  ladosLarg: 0 | 1 | 2;
  fita: TipoFita;
}

/** Regra de cálculo de um tipo de móvel. Para criar um móvel novo basta implementar isto. */
export interface ModeloMovel {
  id: ModeloId;
  nome: string;
  descricao: string;
  /** Nome do ícone (a interface faz a ligação com o desenho). */
  icone: string;
  padroes: ParamsModulo;
  permitePortas: boolean;
  /** Espessuras pré-selecionadas por grupo (mm). */
  espessurasPadrao: Espessuras;
  gruposUsados(p: ParamsModulo): GrupoPeca[];
  validar(p: ParamsModulo, esp: Espessuras): string[];
  gerarPecas(p: ParamsModulo, esp: Espessuras, op: OpcoesGeracao): Peca[];
}

/** Escolhas da tela de materiais. */
export interface ConfigMateriais {
  chapaPorGrupo: Record<GrupoPeca, string>;
  fitaPrincipalId: string;
  fitaLargaId: string;
  frentesFitaLarga: boolean;
  dobradicaId: string;
  puxadorId: string;
  /** null = usa a quantidade sugerida automaticamente; número = ajustada à mão. */
  qtdDobradicas: number | null;
  qtdPuxadores: number | null;
}

/** Estado salvo automaticamente no IndexedDB para continuar de onde parou. */
export interface Rascunho {
  modeloId: ModeloId;
  params: ParamsModulo;
  materiais: ConfigMateriais;
  passo: 1 | 2 | 3 | 4;
}