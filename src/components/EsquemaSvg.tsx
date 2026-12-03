import type { ModeloId, ParamsModulo } from '../types';
import { ALTURA_TRAVESSA, LARGURA_TAMPONAMENTO } from '../engine/comum';

interface Props {
  modeloId: ModeloId;
  params: ParamsModulo;
  /** Espessuras reais (mm) para desenhar na proporção correta. */
  espEstrutura: number;
  espPrateleira: number;
}

/** Vista frontal esquemática do módulo, atualizada em tempo real. */
export default function EsquemaSvg({ modeloId, params, espEstrutura, espPrateleira }: Props) {
  const W = Math.max(params.largura, 1);
  const H = Math.max(params.altura, 1);
  const k = Math.min(300 / W, 260 / H);
  const pw = W * k;
  const ph = H * k;
  const m = 38; // margem para as cotas
  const t = Math.max(4, espEstrutura * k);
  const tp = Math.max(3, espPrateleira * k);
  const nDiv = Math.max(0, params.divisorias);
  const nPrat = Math.max(0, params.prateleiras);
  const nPortas = modeloId === 'nicho' ? 0 : Math.max(0, params.portas);

  const topoH = modeloId === 'balcao' ? Math.max(t, ALTURA_TRAVESSA * k) : t;
  const x0 = t;
  const x1 = pw - t;
  const y0 = topoH;
  const y1 = ph - t;
  const vao = (x1 - x0 - nDiv * tp) / (nDiv + 1);
  const tamp = params.tamponamento !== 'nenhum' ? Math.max(5, LARGURA_TAMPONAMENTO * k) : 0;

  const divisorias = Array.from({ length: nDiv }, (_, i) => x0 + (i + 1) * vao + i * tp);
  const prateleiras: { x: number; y: number }[] = [];
  for (let j = 0; j <= nDiv; j++) {
    const xv = x0 + j * (vao + tp);
    for (let i = 1; i <= nPrat; i++) {
      prateleiras.push({ x: xv, y: y0 + (i * (y1 - y0)) / (nPrat + 1) - tp / 2 });
    }
  }

  const larguraPortaSvg = nPortas > 0 ? pw / nPortas : 0;
  const vbW = pw + 2 * m;
  const vbH = ph + 2 * m;

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      className="mx-auto block h-[26vh] min-h-36 w-full"
      role="img"
      aria-label="Desenho da vista frontal do móvel"
    >
      <g transform={`translate(${m} ${m})`}>
        <rect x={0} y={0} width={pw} height={ph} fill="#f8fafc" stroke="#0f172a" strokeWidth={2} />
        {/* laterais, topo/travessa e base */}
        <rect x={0} y={0} width={t} height={ph} fill="#475569" />
        <rect x={pw - t} y={0} width={t} height={ph} fill="#475569" />
        <rect x={0} y={0} width={pw} height={topoH} fill="#475569" />
        <rect x={0} y={ph - t} width={pw} height={t} fill="#475569" />
        {/* divisórias */}
        {divisorias.map((x) => (
          <rect key={`d${x}`} x={x} y={y0} width={tp} height={y1 - y0} fill="#2563eb" />
        ))}
        {/* prateleiras */}
        {prateleiras.map((p, i) => (
          <rect key={`p${i}`} x={p.x} y={p.y} width={vao} height={tp} fill="#0ea5e9" />
        ))}
        {/* tamponamento */}
        {tamp > 0 && (
          <g fill="#f59e0b" fillOpacity={0.75} stroke="#92400e" strokeWidth={1}>
            <rect x={0} y={0} width={tamp} height={ph} />
            <rect x={pw - tamp} y={0} width={tamp} height={ph} />
            <rect x={tamp} y={0} width={pw - 2 * tamp} height={tamp} />
            <rect x={tamp} y={ph - tamp} width={pw - 2 * tamp} height={tamp} />
          </g>
        )}
        {/* portas */}
        {Array.from({ length: nPortas }, (_, i) => (
          <g key={`porta${i}`}>
            <rect
              x={i * larguraPortaSvg + 1.5}
              y={1.5}
              width={larguraPortaSvg - 3}
              height={ph - 3}
              fill="#fde68a"
              fillOpacity={0.45}
              stroke="#b45309"
              strokeWidth={2}
              strokeDasharray="6 4"
            />
            <circle
              cx={i % 2 === 0 ? (i + 1) * larguraPortaSvg - 10 : i * larguraPortaSvg + 10}
              cy={ph / 2}
              r={4}
              fill="#b45309"
            />
          </g>
        ))}
        {/* cotas */}
        <text x={pw / 2} y={ph + 26} textAnchor="middle" fontSize={16} fontWeight={700} fill="#0f172a">
          {params.largura} mm
        </text>
        <text
          x={-24}
          y={ph / 2}
          textAnchor="middle"
          fontSize={16}
          fontWeight={700}
          fill="#0f172a"
          transform={`rotate(-90 -24 ${ph / 2})`}
        >
          {params.altura} mm
        </text>
      </g>
    </svg>
  );
}
