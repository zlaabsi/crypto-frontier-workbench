import { describe, expect, it } from "vitest";
import {
  buildLatticeGeometry,
  fineLatticePoint,
  FINE_RADIUS,
  hexagonVertices,
  hexDistance,
  LATTICE_SPACING,
  type LatticeDirection,
  type LatticePoint,
} from "@/components/home/LatticeHero";

function close(a: LatticePoint, b: LatticePoint) {
  return Math.hypot(a.x - b.x, a.y - b.y) < 1e-6;
}

function nearestDirection(a: LatticePoint, b: LatticePoint): LatticeDirection {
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

describe("lattice emblem geometry", () => {
  it("builds exactly 19 fine cells, 7 coarse cells, and unique shared edges", () => {
    const geometry = buildLatticeGeometry();
    expect(geometry.finePoints).toHaveLength(19);
    expect(geometry.coarseCells).toHaveLength(7);
    expect(geometry.fineEdges).toHaveLength(72);
    expect(geometry.coarseEdges).toHaveLength(30);
    expect(new Set(geometry.fineEdges.map((edge) => edge.key)).size).toBe(72);
    expect(new Set(geometry.coarseEdges.map((edge) => edge.key)).size).toBe(30);
    expect(geometry.finePoints.every((point) => hexDistance(point.i, point.j) <= 2)).toBe(true);
  });

  it("places every coarse cell vertex exactly on a fine lattice point", () => {
    const { coarseCells } = buildLatticeGeometry();
    for (const cell of coarseCells) {
      for (const vertex of cell.vertices) {
        const exactI = vertex.x / (LATTICE_SPACING * Math.cos(Math.PI / 6));
        const i = Math.round(exactI);
        const j = Math.round((vertex.y - exactI * LATTICE_SPACING * Math.sin(Math.PI / 6)) / LATTICE_SPACING);
        expect(close(vertex, fineLatticePoint(i, j))).toBe(true);
      }
    }
  });

  it("uses flat-top regular hexagons at the specified radii", () => {
    const center = fineLatticePoint(0, 0);
    const vertices = hexagonVertices(center, FINE_RADIUS);
    expect(vertices).toHaveLength(6);
    expect(vertices.every((point) => Math.abs(Math.hypot(point.x, point.y) - FINE_RADIUS) < 1e-9)).toBe(true);
    expect(vertices[0]).toEqual({ x: FINE_RADIUS, y: 0 });
  });

  it("assigns every coarse edge the colour class matching its direction", () => {
    const { coarseEdges } = buildLatticeGeometry();
    for (const edge of coarseEdges) {
      const direction = nearestDirection(edge.a, edge.b);
      expect(edge.direction).toBe(direction);
      expect(edge.colorClass).toBe(`lattice-direction-${direction}`);
    }
    expect(new Set(coarseEdges.map((edge) => edge.colorClass))).toEqual(new Set([
      "lattice-direction-0",
      "lattice-direction-60",
      "lattice-direction-120",
    ]));
  });
});
