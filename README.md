# Marcenaria – Orçamento Rápido (PWA offline)

App para celular: escolhe o móvel, informa as medidas, escolhe materiais e recebe
custo + lista de corte (SketchCut) para mandar no WhatsApp. Tudo roda no aparelho (IndexedDB), sem servidor.

## Rodar
    npm install
    npm run dev        # desenvolvimento (abre também na rede: use o IP no celular)
    npm test           # testes do motor de cálculo
    npm run build      # gera a pasta dist/

## Instalar no celular (funcionar offline)
O modo offline exige HTTPS. Publique a pasta `dist/` em qualquer hospedagem estática
gratuita (Netlify, Vercel, GitHub Pages, Cloudflare Pages), abra o link no celular
e use "Adicionar à tela inicial". Depois da primeira visita o app abre sem internet.

## Estrutura
- `src/engine/`   regras de marcenaria (sem React): `comum.ts` (fórmulas e constantes),
                  `guardaRoupa.ts`, `balcao.ts`, `nicho.ts`, `orcamento.ts` (chapas/fitas/custo), `exportar.ts` (SketchCut/WhatsApp)
- `src/db/`       IndexedDB (biblioteca idb); `src/data/catalogo.ts` = catálogo inicial e preços de exemplo
- `src/components/` telas dos 4 passos + Tabela de Preços
- Novo móvel: crie um arquivo em `src/engine/` com um `ModeloMovel` (copie `nicho.ts`), adicione o id em `src/types.ts` e registre em `src/engine/index.ts`.

## Ajustes rápidos
- Constantes (folga de portas, recuo de prateleira, fundo, largura do tamponamento): `src/engine/comum.ts`
- Valores da coluna PodeGirar (1/0): `src/engine/exportar.ts`
- Preços: tela "Preços" do app (ou `src/data/catalogo.ts` para o padrão)
# marcenaria-app
