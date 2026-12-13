import styles from "./project-art.module.css";

const MAP_NODES: [number, number, number][] = [
  [64, 70, 4],
  [128, 48, 3],
  [196, 92, 7],
  [150, 150, 3],
  [86, 186, 4],
  [236, 200, 3],
  [300, 132, 7],
  [352, 70, 3],
  [404, 160, 4],
  [460, 96, 3],
  [382, 218, 7],
  [180, 226, 3],
  [262, 40, 3],
  [470, 210, 4],
];
const MAP_EDGES: [number, number][] = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [2, 6],
  [6, 7],
  [7, 9],
  [6, 8],
  [8, 9],
  [8, 10],
  [10, 13],
  [5, 10],
  [3, 5],
  [5, 11],
  [4, 11],
  [12, 6],
  [12, 1],
  [9, 13],
];

export function ProjectArt({ kind }: { kind: string }) {
  if (kind === "suit")
    return (
      <div className={[styles.plate, styles["suit-art"]].join(" ")}>
        <div className={styles.window}>
          <div className={styles["window-bar"]}>
            <i />
            <i />
            <i />
            <span>SUITBID / TENDER ANALYSIS</span>
          </div>
          <div className={styles.doc}>
            <small>ILLUSTRATIVE TENDER</small>
            <b>Framework agreement</b>
            <i />
            <i />
            <i />
            <div className={styles.match}>
              <span>REVIEW STATUS</span>
              <strong>Open</strong>
            </div>
            <div className={styles.bar}>
              <i />
            </div>
          </div>
          <div className={styles.side}>
            <small>AI ANALYSIS</small>
            <b>01</b>
            <span>Read requirement</span>
            <b>02</b>
            <span>Check evidence</span>
            <em>REVIEW REQUIRED</em>
          </div>
        </div>
      </div>
    );
  if (kind === "route")
    return (
      <div className={[styles.plate, styles["route-art"]].join(" ")}>
        <svg viewBox="0 0 520 260" aria-hidden="true">
          <g className={styles["grid-lines"]}>
            {Array.from({ length: 8 }, (_, i) => (
              <path key={i} d={`M0 ${i * 37 + 8}H520`} />
            ))}
          </g>
          <path
            className={[styles["route-line"], styles["muted-line"]].join(" ")}
            d="M58 198L135 88L220 156L310 54L455 125"
          />
          <path
            className={styles["route-line"]}
            pathLength={1}
            d="M58 198L135 88L220 156L310 54L455 125"
          />
          {[
            [58, 198],
            [135, 88],
            [220, 156],
            [310, 54],
            [455, 125],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={i === 0 || i === 4 ? 8 : 5} />
          ))}
        </svg>
        <small>OPTIMIZATION / ROUTE 004</small>
      </div>
    );
  if (kind === "map")
    return (
      <div className={[styles.plate, styles["route-art"], styles.map].join(" ")}>
        <svg viewBox="0 0 520 260" aria-hidden="true">
          <path className={styles.river} d="M232 -10C252 40 214 92 246 140S286 210 262 270" />
          <g className={styles["map-edges"]}>
            {MAP_EDGES.map(([a, b], i) => (
              <path
                key={i}
                pathLength={1}
                d={`M${MAP_NODES[a][0]} ${MAP_NODES[a][1]}L${MAP_NODES[b][0]} ${MAP_NODES[b][1]}`}
              />
            ))}
          </g>
          {MAP_NODES.map(([x, y, r], i) => (
            <circle key={i} className={r > 5 ? styles.hub : undefined} cx={x} cy={y} r={r} />
          ))}
        </svg>
        <small>NETWORK / MAASTRICHT</small>
      </div>
    );
  if (kind === "market")
    return (
      <div className={[styles.plate, styles["market-art"]].join(" ")}>
        <div>
          <small>ILLUSTRATIVE SIGNAL</small>
          <b>ANOMALY DETECTED</b>
        </div>
        <svg viewBox="0 0 520 240" preserveAspectRatio="none" aria-hidden="true">
          <path
            className={styles["market-area"]}
            d="M0 165L32 151L65 158L96 132L128 142L160 115L193 128L224 104L256 115L288 80L320 96L352 40L384 88L416 105L448 65L480 79L520 48V240H0Z"
          />
          <path
            className={styles["market-line"]}
            pathLength={1}
            d="M0 165L32 151L65 158L96 132L128 142L160 115L193 128L224 104L256 115L288 80L320 96L352 40L384 88L416 105L448 65L480 79L520 48"
          />
        </svg>
        <span className={styles["market-dot"]} />
      </div>
    );
  if (kind === "research")
    return (
      <div className={[styles.plate, styles["research-art"]].join(" ")}>
        <div>∂² f / ∂xᵢ ∂xⱼ</div>
        <section>
          {Array.from({ length: 25 }, (_, i) => (
            <i key={i} style={{ opacity: 0.15 + ((i * 13) % 9) / 12 }} />
          ))}
        </section>
        <small>FEATURE INTERACTION MATRIX</small>
      </div>
    );
  return (
    <div className={[styles.plate, styles["engine-art"]].join(" ")}>
      <div className={styles.tree}>
        <b>MAX</b>
        <i />
        <section>
          <span>MIN</span>
          <span>MIN</span>
          <span>MIN</span>
        </section>
      </div>
      <small>SEARCH TREE / DEPTH 06</small>
    </div>
  );
}
