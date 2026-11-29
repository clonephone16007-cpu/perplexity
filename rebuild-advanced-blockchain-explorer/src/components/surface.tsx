// A projected Gaussian mixture, drawn as an occluding wireframe surface.
// Each mesh vertex is sampled from the same continuous height field.
function vertex(u: number, v: number) {
  const peak = (x: number, y: number, sx: number, sy: number, h: number) =>
    h * Math.exp(-((u - x) ** 2 / sx + (v - y) ** 2 / sy));
  const z =
    peak(0.26, 0.57, 0.012, 0.054, 95) +
    peak(0.6, 0.63, 0.018, 0.04, 159) +
    peak(0.82, 0.65, 0.013, 0.08, 64) +
    peak(0.48, 0.19, 0.026, 0.022, 62);
  return [14 + u * 418 + v * 140, 206 + u * 49 - v * 100 - z];
}
const point = (p: number[]) => p.map((n) => n.toFixed(2)).join(",");
export function Surface() {
  const slices: React.ReactNode[] = [];
  const rows = 37,
    cols = 58;
  for (let j = rows - 1; j >= 0; j--) {
    const back = Array.from({ length: cols + 1 }, (_, i) =>
      vertex(i / cols, (j + 1) / rows),
    );
    const front = Array.from({ length: cols + 1 }, (_, i) =>
      vertex(i / cols, j / rows),
    );
    const lines = back
      .map((p, i) => `M${point(p)}L${point(front[i])}`)
      .join("");
    slices.push(
      <g key={j}>
        <path
          d={`M${back.map(point).join("L")}L${front.slice().reverse().map(point).join("L")}Z`}
          fill="#151d18"
        />
        <path
          d={`M${back.map(point).join("L")}M${front.map(point).join("L")}${lines}`}
          fill="none"
          stroke="#c2ed7e"
          strokeWidth=".87"
          strokeLinejoin="round"
          opacity={0.61 + (j / rows) * 0.33}
        />
      </g>,
    );
  }
  return (
    <svg
      className="surface-art"
      viewBox="-12 -15 615 290"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="surface-glow">
          <stop offset="0" stopColor="#a0dc48" stopOpacity=".12" />
          <stop offset="1" stopColor="#a0dc48" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="310" cy="152" rx="270" ry="130" fill="url(#surface-glow)" />
      {slices}
      <g stroke="#c5ddab" strokeWidth="1" opacity=".5">
        <path d="M35 95h7m-3.5-3.5v7M522 36h7m-3.5-3.5v7M561 213h7m-3.5-3.5v7" />
      </g>
    </svg>
  );
}
export function Hero() {
  return (
    <section className="lab-hero">
      <div className="hero-copy">
        <div className="hero-eyebrow">
          <span className="little-line" />
          INTERACTIVE LANGUAGE LAB
        </div>
        <h1>
          Perplexity Lab<span className="title-dot">.</span>
        </h1>
        <p>
          A hands-on workspace for understanding token probability,
          <br className="desktop-break" /> model surprise, and the math that
          connects them.
        </p>
        <div className="hero-meta">
          <span>
            <i />
            Live calculations
          </span>
          <b>/</b>
          <span>4 experiment modes</span>
        </div>
      </div>
      <div className="hero-visual">
        <Surface />
        <span className="figure-label">
          <i />
          FIG. 01 <b>/</b> PROBABILITY LANDSCAPE
        </span>
      </div>
    </section>
  );
}
