import type { CSSProperties } from "react";
import { useReveal } from "../Reveal";

export type LatticePoint = { x: number; y: number };
export type FineLatticePoint = LatticePoint & { i: number; j: number };
export type LatticeDirection = 0 | 60 | 120;
export type LatticeEdge = {
  a: LatticePoint;
  b: LatticePoint;
  midpoint: LatticePoint;
  key: string;
  direction: LatticeDirection;
  colorClass: string;
};
export type CoarseCell = { i: number; j: number; center: LatticePoint; vertices: LatticePoint[] };

export const LATTICE_SPACING = 46;
export const FINE_RADIUS = LATTICE_SPACING / Math.sqrt(3);
export const COARSE_RADIUS = Math.sqrt(3) * LATTICE_SPACING;
export const LATTICE_VIEWBOX = {
  x: -(4.33 * LATTICE_SPACING + 20),
  y: -(4.5 * LATTICE_SPACING + 20),
  width: 2 * 4.33 * LATTICE_SPACING + 40,
  height: 2 * 4.5 * LATTICE_SPACING + 40,
};

const COARSE_CENTRES = [
  [0, 0],
  [1, 0],
  [0, 1],
  [1, -1],
  [-1, 0],
  [0, -1],
  [-1, 1],
] as const;
const LABEL = "Two nested hexagonal lattices: seven large cells, and nineteen small cells at the centre.";

export function hexDistance(i: number, j: number) {
  return Math.max(Math.abs(i), Math.abs(j), Math.abs(i + j));
}

export function fineLatticePoint(i: number, j: number): FineLatticePoint {
  return {
    i,
    j,
    x: LATTICE_SPACING * Math.cos(Math.PI / 6) * i,
    y: LATTICE_SPACING * (Math.sin(Math.PI / 6) * i + j),
  };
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
  const x = Number(midpoint.x.toFixed(4));
  const y = Number(midpoint.y.toFixed(4));
  return `${x},${y}`;
}

export function latticeEdgeDirection(a: LatticePoint, b: LatticePoint): LatticeDirection {
  const angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 180) % 180;
  const directions: LatticeDirection[] = [0, 60, 120];
  return directions.reduce((nearest, direction) => {
    const distance = (candidate: number) => {
      const difference = Math.abs(angle - candidate);
      return Math.min(difference, 180 - difference);
    };
    return distance(direction) < distance(nearest) ? direction : nearest;
  }, 0 as LatticeDirection);
}

function cellEdges(cells: CoarseCell[]): LatticeEdge[] {
  const edges = new Map<string, LatticeEdge>();
  for (const cell of cells) {
    for (let k = 0; k < 6; k += 1) {
      const a = cell.vertices[k];
      const b = cell.vertices[(k + 1) % 6];
      if (!a || !b) continue;
      const midpoint = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const key = fineEdgeKey(midpoint);
      if (edges.has(key)) continue;
      const direction = latticeEdgeDirection(a, b);
      edges.set(key, { a, b, midpoint, key, direction, colorClass: `lattice-direction-${direction}` });
    }
  }
  return Array.from(edges.values());
}

export function buildLatticeGeometry() {
  const finePoints: FineLatticePoint[] = [];
  for (let i = -2; i <= 2; i += 1) {
    for (let j = -2; j <= 2; j += 1) {
      if (hexDistance(i, j) <= 2) finePoints.push(fineLatticePoint(i, j));
    }
  }
  const fineCells = finePoints.map((point) => ({ center: point, vertices: hexagonVertices(point, FINE_RADIUS) }));
  const coarseCells = COARSE_CENTRES.map(([i, j]) => coarseLatticeCell(i, j));
  return {
    finePoints,
    fineEdges: cellEdges(fineCells.map((cell, index) => ({ i: finePoints[index]?.i ?? 0, j: finePoints[index]?.j ?? 0, ...cell }))),
    coarseCells,
    coarseEdges: cellEdges(coarseCells),
  };
}

export const LATTICE_GEOMETRY = buildLatticeGeometry();

const distanceFromCentre = (point: LatticePoint) => Math.hypot(point.x, point.y);
const maxFineEdgeDistance = Math.max(...LATTICE_GEOMETRY.fineEdges.map((edge) => distanceFromCentre(edge.midpoint)));
const maxCoarseEdgeDistance = Math.max(...LATTICE_GEOMETRY.coarseEdges.map((edge) => distanceFromCentre(edge.midpoint)));
const centralVertices = new Set(coarseLatticeCell(0, 0).vertices.map(fineEdgeKey));
const fineNodePoints = LATTICE_GEOMETRY.finePoints.filter((point) => (
  (point.i !== 0 || point.j !== 0) || centralVertices.has(fineEdgeKey(point))
));

function n(value: number) {
  return Number(value.toFixed(3));
}

function linePath(edge: LatticeEdge) {
  return `M${n(edge.a.x)} ${n(edge.a.y)}L${n(edge.b.x)} ${n(edge.b.y)}`;
}

function delayStyle(milliseconds: number): CSSProperties {
  return { "--hero-delay": `${milliseconds}ms` } as CSSProperties;
}

export function LatticeHero() {
  const { ref, isIn, isSettled } = useReveal<HTMLDivElement>();
  const viewBox = LATTICE_VIEWBOX;

  return (
    <div
      ref={ref}
      data-reveal=""
      data-reveal-duration="1900"
      className={`lattice-hero${isIn ? " is-in" : ""}${isSettled ? " is-settled" : ""}`}
    >
      <svg
        className="lattice-emblem"
        viewBox={`${viewBox.x} ${viewBox.y} ${viewBox.width} ${viewBox.height}`}
        role="img"
        aria-label={LABEL}
      >
        {LATTICE_GEOMETRY.fineEdges.map((edge) => (
          <path
            key={edge.key}
            className="lattice-fine-edge"
            data-reveal-line=""
            pathLength="1"
            style={delayStyle(150 + 550 * distanceFromCentre(edge.midpoint) / maxFineEdgeDistance)}
            d={linePath(edge)}
          />
        ))}
        {LATTICE_GEOMETRY.coarseEdges.map((edge) => (
          <path
            key={edge.key}
            className={`lattice-coarse-edge ${edge.colorClass}`}
            data-reveal-line=""
            pathLength="1"
            style={delayStyle(700 + 700 * distanceFromCentre(edge.midpoint) / maxCoarseEdgeDistance)}
            d={linePath(edge)}
          />
        ))}
        {fineNodePoints.map((point) => (
          <circle
            key={`fine-${point.i}-${point.j}`}
            className="lattice-fine-point"
            data-reveal-dot=""
            style={delayStyle(100 + 250 * hexDistance(point.i, point.j))}
            cx={point.x}
            cy={point.y}
            r="5.2"
          />
        ))}
        {LATTICE_GEOMETRY.coarseCells.map((cell) => (
          <circle
            key={`coarse-${cell.i}-${cell.j}`}
            className="lattice-coarse-point"
            data-reveal-dot=""
            style={delayStyle(cell.i === 0 && cell.j === 0 ? 1300 : 1480)}
            cx={cell.center.x}
            cy={cell.center.y}
            r="8"
          />
        ))}
      </svg>
    </div>
  );
}
