// Walking directions over a cemetery's internal paths. Paths that cross share an exact vertex (as in OpenStreetMap).
import { distanceMeters } from './geo.js';

const key = ([lat, lng]) => `${lat.toFixed(7)},${lng.toFixed(7)}`;

function buildGraph(paths) {
  const nodes = new Map();
  const node = (point) => {
    const id = key(point);
    if (!nodes.has(id)) nodes.set(id, { id, point, edges: [] });
    return nodes.get(id);
  };
  for (const { name, line } of paths) {
    for (let i = 1; i < line.length; i++) {
      const a = node(line[i - 1]);
      const b = node(line[i]);
      const meters = distanceMeters(a.point[0], a.point[1], b.point[0], b.point[1]);
      a.edges.push({ to: b, meters, name });
      b.edges.push({ to: a, meters, name });
    }
  }
  return [...nodes.values()];
}

function nearest(nodes, [lat, lng]) {
  let best = null;
  let bestMeters = Infinity;
  for (const n of nodes) {
    const meters = distanceMeters(lat, lng, n.point[0], n.point[1]);
    if (meters < bestMeters) [best, bestMeters] = [n, meters];
  }
  return best;
}

// Dijkstra without a heap: cemetery networks have a few hundred vertices.
function shortestPath(nodes, start, goal) {
  const dist = new Map([[start, 0]]);
  const prev = new Map();
  const open = new Set([start]);
  while (open.size) {
    let current = null;
    for (const n of open) if (current === null || dist.get(n) < dist.get(current)) current = n;
    if (current === goal) break;
    open.delete(current);
    for (const edge of current.edges) {
      const candidate = dist.get(current) + edge.meters;
      if (candidate < (dist.get(edge.to) ?? Infinity)) {
        dist.set(edge.to, candidate);
        prev.set(edge.to, { from: current, edge });
        open.add(edge.to);
      }
    }
  }
  if (!dist.has(goal)) return null;
  const edges = [];
  for (let n = goal; n !== start; n = prev.get(n).from) edges.unshift({ ...prev.get(n).edge, from: prev.get(n).from });
  return edges;
}

// Flat-earth heading in degrees, good enough inside a cemetery.
function heading(a, b) {
  const dx = (b[1] - a[1]) * Math.cos((a[0] * Math.PI) / 180);
  return (Math.atan2(dx, b[0] - a[0]) * 180) / Math.PI;
}

function turn(fromHeading, toHeading) {
  const delta = ((toHeading - fromHeading + 540) % 360) - 180;
  if (Math.abs(delta) < 30) return 'siga em frente';
  return delta > 0 ? 'vire à direita' : 'vire à esquerda';
}

const pathName = (name) => (name ? `na ${name}` : 'na alameda');
const meters = (m) => `${Math.max(5, Math.round(m / 5) * 5)} m`;

export function walkRoute(paths, from, to) {
  const nodes = buildGraph(paths ?? []);
  if (!nodes.length) return null;
  const start = nearest(nodes, from);
  const goal = nearest(nodes, to);
  const edges = start === goal ? [] : shortestPath(nodes, start, goal);
  if (!edges) return null;

  const legs = [];
  for (const edge of edges) {
    const last = legs.at(-1);
    const h = heading(edge.from.point, edge.to.point);
    // A real corner starts a new step even on the same path (unnamed paths all share the name '').
    if (last && last.name === edge.name && turn(last.endHeading, h) === 'siga em frente') {
      last.meters += edge.meters;
      last.endHeading = h;
    } else {
      legs.push({ name: edge.name, meters: edge.meters, startHeading: h, endHeading: h });
    }
  }

  const steps = legs.map((leg, i) => (i === 0
    ? `Entre pelo portão e siga ${leg.name ? `pela ${leg.name}` : 'pela alameda'} por ${meters(leg.meters)}.`
    : `${capitalize(turn(legs[i - 1].endHeading, leg.startHeading))} ${pathName(leg.name)} e ande ${meters(leg.meters)}.`));

  const end = goal.point;
  const last = legs.at(-1);
  const offset = distanceMeters(end[0], end[1], to[0], to[1]);
  if (last && offset >= 2) {
    const side = turn(last.endHeading, heading(end, to)).replace('vire à ', '');
    steps.push(side === 'siga em frente'
      ? `O túmulo fica logo à frente, a uns ${meters(offset)}.`
      : `O túmulo fica à ${side}, a uns ${meters(offset)} do caminho.`);
  } else if (offset >= 2) {
    steps.push(`O túmulo fica a uns ${meters(offset)} do portão.`);
  } else {
    steps.push('O túmulo fica aqui, na beira do caminho.');
  }

  const line = [start.point, ...edges.map((e) => e.to.point), to];
  const total = edges.reduce((sum, e) => sum + e.meters, 0) + offset;
  return { line, steps, meters: total, start: start.point };
}

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
