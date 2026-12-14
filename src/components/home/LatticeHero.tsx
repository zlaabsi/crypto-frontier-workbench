import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Gloss } from "../Glossary";
import { useReveal } from "../Reveal";

export type LatticePoint = { x: number; y: number };
export type FineLatticePoint = LatticePoint & { i: number; j: number };
export type CoarseCell = { i: number; j: number; center: LatticePoint; vertices: LatticePoint[] };
export type FineEdge = { a: LatticePoint; b: LatticePoint; midpoint: LatticePoint; key: string };

export const LATTICE_WIDTH = 960;
export const LATTICE_HEIGHT = 340;
export const LATTICE_SPACING = 28;
export const LATTICE_CENTER = { x: 480, y: 170 };
export const FINE_RADIUS = LATTICE_SPACING / Math.sqrt(3);
export const COARSE_RADIUS = Math.sqrt(3) * LATTICE_SPACING;

const U = { x: LATTICE_SPACING * Math.cos(Math.PI / 6), y: LATTICE_SPACING * Math.sin(Math.PI / 6) };
const V = { x: 0, y: LATTICE_SPACING };
const BUCKETS = 10;
const NEIGHBOURS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, -1], [-1, 1]] as const;

export function fineLatticePoint(i: number, j: number): FineLatticePoint {
  return { i, j, x: LATTICE_CENTER.x + i * U.x + j * V.x, y: LATTICE_CENTER.y + i * U.y + j * V.y };
}

export function hexagonVertices(center: LatticePoint, radius: number): LatticePoint[] {
  return Array.from({ length: 6 }, (_, k) => {
    const angle = k * Math.PI / 3;
    return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) };
  });
}

export function coarseLatticeCell(i: number, j: number): CoarseCell {
  const center = fineLatticePoint(3 * i, 3 * j);
  return { i, j, center, vertices: hexagonVertices(center, COARSE_RADIUS) };
}

export function fineEdgeKey(midpoint: LatticePoint): string {
  return `${midpoint.x.toFixed(4)},${midpoint.y.toFixed(4)}`;
}

function latticeCoordinates(point: LatticePoint, step: number) {
  const j = (point.y - LATTICE_CENTER.y) / (LATTICE_SPACING * step);
  const i = (point.x - LATTICE_CENTER.x - j * U.x * step) / (U.x * step);
  return { i, j };
}

function coordinateRange(step: number, margin: number) {
  const corners = [
    { x: -margin, y: -margin },
    { x: LATTICE_WIDTH + margin, y: -margin },
    { x: -margin, y: LATTICE_HEIGHT + margin },
    { x: LATTICE_WIDTH + margin, y: LATTICE_HEIGHT + margin },
  ].map((point) => latticeCoordinates(point, step));
  return {
    iMin: Math.floor(Math.min(...corners.map((p) => p.i))) - 1,
    iMax: Math.ceil(Math.max(...corners.map((p) => p.i))) + 1,
    jMin: Math.floor(Math.min(...corners.map((p) => p.j))) - 1,
    jMax: Math.ceil(Math.max(...corners.map((p) => p.j))) + 1,
  };
}

export function nearestCoarseCell(point: LatticePoint, cells: CoarseCell[]): CoarseCell {
  const coordinates = latticeCoordinates(point, 3);
  const byPosition = new Map(cells.map((cell) => [`${cell.i},${cell.j}`, cell]));
  let best: CoarseCell | undefined;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const [di, dj] of NEIGHBOURS) {
    const i = Math.round(coordinates.i) + di;
    const j = Math.round(coordinates.j) + dj;
    const cell = byPosition.get(`${i},${j}`) ?? coarseLatticeCell(i, j);
    const distance = (cell.center.x - point.x) ** 2 + (cell.center.y - point.y) ** 2;
    if (distance < bestDistance) {
      best = cell;
      bestDistance = distance;
    }
  }
  if (!best) throw new Error("A coarse lattice cell is always available");
  return best;
}

export function buildLatticeGeometry() {
  const fineRange = coordinateRange(1, LATTICE_SPACING);
  const finePoints: FineLatticePoint[] = [];
  for (let i = fineRange.iMin; i <= fineRange.iMax; i += 1) {
    for (let j = fineRange.jMin; j <= fineRange.jMax; j += 1) {
      const point = fineLatticePoint(i, j);
      if (point.x >= -LATTICE_SPACING && point.x <= LATTICE_WIDTH + LATTICE_SPACING
        && point.y >= -LATTICE_SPACING && point.y <= LATTICE_HEIGHT + LATTICE_SPACING) finePoints.push(point);
    }
  }

  const edgeMap = new Map<string, FineEdge>();
  for (const point of finePoints) {
    const vertices = hexagonVertices(point, FINE_RADIUS);
    for (let k = 0; k < 6; k += 1) {
      const a = vertices[k];
      const b = vertices[(k + 1) % 6];
      if (!a || !b) continue;
      const midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const key = fineEdgeKey(midpoint);
      if (!edgeMap.has(key)) edgeMap.set(key, { a, b, midpoint, key });
    }
  }
  const fineEdges = Array.from(edgeMap.values());

  const coarseRange = coordinateRange(3, COARSE_RADIUS);
  const coarseCells: CoarseCell[] = [];
  for (let i = coarseRange.iMin; i <= coarseRange.iMax; i += 1) {
    for (let j = coarseRange.jMin; j <= coarseRange.jMax; j += 1) {
      const cell = coarseLatticeCell(i, j);
      if (cell.center.x >= -COARSE_RADIUS && cell.center.x <= LATTICE_WIDTH + COARSE_RADIUS
        && cell.center.y >= -COARSE_RADIUS && cell.center.y <= LATTICE_HEIGHT + COARSE_RADIUS) coarseCells.push(cell);
    }
  }
  return { finePoints, fineEdges, coarseCells };
}

export const LATTICE_GEOMETRY = buildLatticeGeometry();
export const NOISY_ORIGIN = fineLatticePoint(4, -2);
export const NOISY_POINT = { x: NOISY_ORIGIN.x + 9, y: NOISY_ORIGIN.y - 7 };
const NOISY_CELL = nearestCoarseCell(NOISY_POINT, LATTICE_GEOMETRY.coarseCells);

function n(value: number) {
  return Number(value.toFixed(3));
}

function polygonPath(vertices: LatticePoint[]) {
  return vertices.map((point, index) => `${index === 0 ? "M" : "L"}${n(point.x)} ${n(point.y)}`).join(" ") + " Z";
}

function circlePath(point: LatticePoint, radius: number) {
  return `M${n(point.x - radius)} ${n(point.y)}a${radius} ${radius} 0 1 0 ${2 * radius} 0a${radius} ${radius} 0 1 0 ${-2 * radius} 0`;
}

function ringDistance(cell: CoarseCell) {
  return Math.max(Math.abs(cell.i), Math.abs(cell.j), Math.abs(cell.i - cell.j));
}

function radialBucket(point: LatticePoint, maxDistance: number) {
  const distance = Math.hypot(point.x - LATTICE_CENTER.x, point.y - LATTICE_CENTER.y);
  return Math.min(BUCKETS - 1, Math.floor((distance / maxDistance) * BUCKETS));
}

function delayStyle(milliseconds: number): CSSProperties {
  return { "--hero-delay": `${milliseconds}ms` } as CSSProperties;
}

const maxPointDistance = Math.max(...LATTICE_GEOMETRY.finePoints.map((point) => Math.hypot(point.x - LATTICE_CENTER.x, point.y - LATTICE_CENTER.y)));
const maxEdgeDistance = Math.max(...LATTICE_GEOMETRY.fineEdges.map((edge) => Math.hypot(edge.midpoint.x - LATTICE_CENTER.x, edge.midpoint.y - LATTICE_CENTER.y)));
const pointBuckets = Array.from({ length: BUCKETS }, () => [] as FineLatticePoint[]);
const edgeBuckets = Array.from({ length: BUCKETS }, () => [] as FineEdge[]);
LATTICE_GEOMETRY.finePoints.forEach((point) => pointBuckets[radialBucket(point, maxPointDistance)]?.push(point));
LATTICE_GEOMETRY.fineEdges.forEach((edge) => edgeBuckets[radialBucket(edge.midpoint, maxEdgeDistance)]?.push(edge));

const CAPTION = "A lattice nested in a finer one. Finding the lattice point nearest to a displaced point is the hard problem behind ML-KEM, the scheme most tasks here are about.";
const LABEL = "Two nested hexagonal lattices: a fine one and a coarse one whose cells each hold nine points of the fine one, with one point displaced off the lattice.";

type PointerState = { point: LatticePoint; cell: CoarseCell };

export function LatticeHero() {
  const { ref, isIn, isSettled } = useReveal<HTMLElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const bounds = useRef<DOMRect | null>(null);
  const frame = useRef(0);
  const pending = useRef<LatticePoint | null>(null);
  const [pointer, setPointer] = useState<PointerState | null>(null);
  const [pointerActive, setPointerActive] = useState(false);
  const maskId = `lattice-fade-${useId().replace(/:/g, "")}`;

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const queuePointer = (event: PointerEvent<SVGSVGElement>) => {
    pending.current = { x: event.clientX, y: event.clientY };
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const client = pending.current;
      const rect = bounds.current;
      if (!client || !rect || rect.width <= 0 || rect.height <= 0) return;
      const point = {
        x: ((client.x - rect.left) / rect.width) * LATTICE_WIDTH,
        y: ((client.y - rect.top) / rect.height) * LATTICE_HEIGHT,
      };
      setPointer({ point, cell: nearestCoarseCell(point, LATTICE_GEOMETRY.coarseCells) });
    });
  };

  const noisyDx = 4 * 9 / Math.sqrt(130);
  const noisyDy = 4 * -7 / Math.sqrt(130);
  const noiseStyle = { "--noise-x": `${noisyDx}px`, "--noise-y": `${noisyDy}px` } as CSSProperties;

  return (
    <figure
      ref={ref}
      data-reveal=""
      data-reveal-duration="1800"
      className={`lattice-hero${isIn ? " is-in" : ""}${isSettled ? " is-settled" : ""}`}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${LATTICE_WIDTH} ${LATTICE_HEIGHT}`}
        preserveAspectRatio="xMidYMid slice"
        width="100%"
        className="block h-auto w-full"
        role="img"
        aria-label={LABEL}
        onPointerEnter={(event) => {
          bounds.current = event.currentTarget.getBoundingClientRect();
          setPointerActive(true);
          queuePointer(event);
        }}
        onPointerMove={queuePointer}
        onPointerLeave={() => {
          setPointerActive(false);
          pending.current = null;
          cancelAnimationFrame(frame.current);
          frame.current = 0;
        }}
      >
        <defs>
          <linearGradient id={maskId} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="white" stopOpacity="0" />
            <stop offset="0.12" stopColor="white" stopOpacity="1" />
            <stop offset="0.88" stopColor="white" stopOpacity="1" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <mask id={`${maskId}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width={LATTICE_WIDTH} height={LATTICE_HEIGHT}>
            <rect width={LATTICE_WIDTH} height={LATTICE_HEIGHT} fill={`url(#${maskId})`} />
          </mask>
        </defs>
        <g mask={`url(#${maskId}-mask)`}>
          {edgeBuckets.map((edges, bucket) => (
            <path
              key={`fine-edges-${bucket}`}
              className="lattice-fine-edge"
              data-reveal-cell=""
              style={delayStyle(250 + bucket * 50)}
              d={edges.map((edge) => `M${n(edge.a.x)} ${n(edge.a.y)}L${n(edge.b.x)} ${n(edge.b.y)}`).join(" ")}
            />
          ))}
          <path
            className="lattice-accent-cell"
            data-reveal-cell=""
            style={delayStyle(1400)}
            d={polygonPath(NOISY_CELL.vertices)}
          />
          {pointBuckets.map((points, bucket) => (
            <path
              key={`fine-points-${bucket}`}
              className="lattice-fine-point"
              data-reveal-cell=""
              style={delayStyle(bucket * 50)}
              d={points.map((point) => circlePath(point, 1.6)).join(" ")}
            />
          ))}
          {LATTICE_GEOMETRY.coarseCells.map((cell) => (
            <path
              key={`coarse-edge-${cell.i}-${cell.j}`}
              className="lattice-coarse-edge"
              data-reveal-line=""
              pathLength="1"
              style={delayStyle(600 + Math.min(500, ringDistance(cell) * 70))}
              d={polygonPath(cell.vertices)}
            />
          ))}
          {LATTICE_GEOMETRY.coarseCells.map((cell) => (
            <circle
              key={`coarse-point-${cell.i}-${cell.j}`}
              className="lattice-coarse-point"
              data-reveal-dot=""
              style={delayStyle(1100)}
              cx={cell.center.x}
              cy={cell.center.y}
              r="3.2"
            />
          ))}
          <path
            className="lattice-error-line"
            data-reveal-line=""
            pathLength="1"
            style={delayStyle(1550)}
            d={`M${n(NOISY_POINT.x)} ${n(NOISY_POINT.y)}L${n(NOISY_ORIGIN.x)} ${n(NOISY_ORIGIN.y)}`}
          />
          <g data-reveal-dot="" style={delayStyle(1420)}>
            <circle
              className="lattice-noisy-point lattice-noisy-loop"
              style={noiseStyle}
              cx={NOISY_POINT.x}
              cy={NOISY_POINT.y}
              r="3.2"
            />
          </g>
          <g className="lattice-pointer" data-active={pointerActive} aria-hidden="true">
            {pointer ? (
              <>
                <path className="lattice-pointer-cell" d={polygonPath(pointer.cell.vertices)} />
                <path className="lattice-pointer-line" d={`M${n(pointer.point.x)} ${n(pointer.point.y)}L${n(pointer.cell.center.x)} ${n(pointer.cell.center.y)}`} />
              </>
            ) : null}
          </g>
        </g>
        <rect width={LATTICE_WIDTH} height={LATTICE_HEIGHT} fill="transparent" />
      </svg>
      <figcaption className="fig-caption"><Gloss>{CAPTION}</Gloss></figcaption>
    </figure>
  );
}
