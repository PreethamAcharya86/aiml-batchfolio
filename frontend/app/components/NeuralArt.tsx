/**
 * A small neural network drawn from a seed, so every student gets a cover that is
 * theirs and never changes between visits. Pure SVG; colours come from CSS.
 */
const WIDTH = 320;
const COVER_HEIGHT = 112;

function seeded(text: string) {
  let a = 2166136261;
  for (let i = 0; i < text.length; i++) a = Math.imul(a ^ text.charCodeAt(i), 16777619);
  // mulberry32
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Node = { x: number; y: number };

function network(seed: string, height: number) {
  const random = seeded(seed);
  const columns = 5;
  // Taller canvases get proportionally more nodes per layer.
  const extra = Math.round(height / COVER_HEIGHT) - 1;
  const layers: Node[][] = Array.from({ length: columns }, (_, c) => {
    const count = 2 + extra + Math.floor(random() * 3);
    return Array.from({ length: count }, (_, i) => ({
      x: Math.round(18 + (c * (WIDTH - 36)) / (columns - 1) + (random() - 0.5) * 34),
      y: Math.round(((i + 0.5) * height) / count + (random() - 0.5) * 20),
    }));
  });

  let edges = "";
  for (let c = 0; c < columns - 1; c++) {
    for (const from of layers[c]) {
      for (const to of layers[c + 1]) {
        // Skip very long links, which turn tall canvases into a tangle (covers are too short to be affected).
        if (random() > 0.42 && Math.abs(from.y - to.y) < 135) edges += `M${from.x} ${from.y}L${to.x} ${to.y}`;
      }
    }
  }
  // One highlighted "activation path" running left to right.
  const path = layers.map((layer) => layer[Math.floor(random() * layer.length)]);
  return {
    edges,
    path,
    route: path.map((n, i) => `${i ? "L" : "M"}${n.x} ${n.y}`).join(""),
    nodes: layers.flat().map((n) => ({ ...n, r: 1.4 + random() * 1.6 })),
  };
}

export default function NeuralArt({ seed, height = COVER_HEIGHT }: { seed: string; height?: number }) {
  const { edges, route, path, nodes } = network(seed, height);
  return (
    <svg
      className="neural"
      viewBox={`0 0 ${WIDTH} ${height}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <path className="neural-edges" d={edges} />
      <path className="neural-route" d={route} />
      <path className="neural-pulse" d={route} pathLength={100} />
      {nodes.map((n, i) => (
        <circle key={i} className="neural-node" cx={n.x} cy={n.y} r={n.r.toFixed(1)} />
      ))}
      {path.map((n, i) => (
        <circle key={i} className="neural-hot" cx={n.x} cy={n.y} r={3} />
      ))}
    </svg>
  );
}
