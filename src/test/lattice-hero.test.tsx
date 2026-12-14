import { describe, expect, it } from "vitest";
import {
  buildLatticeGeometry,
  coarseLatticeCell,
  fineEdgeKey,
  fineLatticePoint,
  FINE_RADIUS,
  hexagonVertices,
  nearestCoarseCell,
  NOISY_POINT,
  type LatticePoint,
} from "@/components/home/LatticeHero";

function close(a: LatticePoint, b: LatticePoint) {
  return Math.hypot(a.x - b.x, a.y - b.y) < 1e-6;
}

function strictlyInsideConvexPolygon(point: LatticePoint, vertices: LatticePoint[]) {
  let sign = 0;
  for (let k = 0; k < vertices.length; k += 1) {
    const a = vertices[k];
    const b = vertices[(k + 1) % vertices.length];
    if (!a || !b) continue;
    const cross = (b.x - a.x) * (point.y - a.y) - (b.y - a.y) * (point.x - a.x);
    if (Math.abs(cross) < 1e-7) return false;
    const nextSign = Math.sign(cross);
    if (sign !== 0 && nextSign !== sign) return false;
    sign = nextSign;
  }
  return true;
}

describe("lattice hero geometry", () => {
  it("places every coarse cell vertex exactly on a fine lattice point", () => {
    const { coarseCells } = buildLatticeGeometry();
    expect(coarseCells.length).toBeGreaterThan(0);
    for (const cell of coarseCells) {
      for (const vertex of cell.vertices) {
        const relative = { x: vertex.x - 480, y: vertex.y - 170 };
        const exactI = relative.x / (28 * Math.cos(Math.PI / 6));
        const i = Math.round(exactI);
        const j = Math.round((relative.y - exactI * 28 * Math.sin(Math.PI / 6)) / 28);
        expect(close(vertex, fineLatticePoint(i, j))).toBe(true);
      }
    }
  });

  it("gives each coarse cell seven strictly interior fine points and six vertex points", () => {
    for (const cell of buildLatticeGeometry().coarseCells) {
      let inside = 0;
      let onVertices = 0;
      for (let i = 3 * cell.i - 3; i <= 3 * cell.i + 3; i += 1) {
        for (let j = 3 * cell.j - 3; j <= 3 * cell.j + 3; j += 1) {
          const point = fineLatticePoint(i, j);
          if (cell.vertices.some((vertex) => close(point, vertex))) onVertices += 1;
          else if (strictlyInsideConvexPolygon(point, cell.vertices)) inside += 1;
        }
      }
      expect(inside).toBe(7);
      expect(onVertices).toBe(6);
    }
  });

  it("draws no duplicated fine edge", () => {
    const { finePoints, fineEdges } = buildLatticeGeometry();
    const rawKeys: string[] = [];
    for (const point of finePoints) {
      const vertices = hexagonVertices(point, FINE_RADIUS);
      for (let k = 0; k < 6; k += 1) {
        const a = vertices[k];
        const b = vertices[(k + 1) % 6];
        if (!a || !b) continue;
        rawKeys.push(fineEdgeKey({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }));
      }
    }
    expect(fineEdges).toHaveLength(new Set(rawKeys).size);
    expect(new Set(fineEdges.map((edge) => edge.key)).size).toBe(fineEdges.length);
    expect(rawKeys.length).toBeGreaterThan(fineEdges.length);
  });

  it("finds the closest coarse point after rounding and checking six neighbours", () => {
    const cells = Array.from({ length: 7 }, (_, i) => Array.from({ length: 7 }, (_, j) => coarseLatticeCell(i - 3, j - 3))).flat();
    const nearest = nearestCoarseCell(NOISY_POINT, cells);
    const nearestDistance = Math.hypot(nearest.center.x - NOISY_POINT.x, nearest.center.y - NOISY_POINT.y);
    for (const cell of cells) {
      expect(nearestDistance).toBeLessThanOrEqual(Math.hypot(cell.center.x - NOISY_POINT.x, cell.center.y - NOISY_POINT.y) + 1e-9);
    }
  });
});
