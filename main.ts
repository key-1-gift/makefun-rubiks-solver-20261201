import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { solvePreMoveSixView, nodesUsed } from './solver.mjs';
import { initTables, solveMultiAxis } from './twophase.mjs';

// Work is budgeted by counted search nodes, never by the clock, so both executions write identical bytes.
const CAP = 100_000_000; // most any one cube may use
const TOTAL = 380_000_000; // whole set
const RESERVE = 12_000_000; // kept back for every cube still to come
const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const ids = readdirSync(I).sort();
let used = 0;
for (let k = 0; k < ids.length; k++) {
  const id = ids[k];
  const cube = Cube.fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
  if (cube === null) throw new Error(`${id}/cube.txt names no cube`);
  const allowance = Math.max(RESERVE, Math.min(CAP, TOTAL - used - RESERVE * (ids.length - 1 - k)));
  let moves = solvePreMoveSixView(cube.clone(), allowance);
  used += nodesUsed;
  if (moves === null || !cube.clone().apply(moves).isSolved()) {
    initTables();
    moves = solveMultiAxis(cube.clone(), { targetLen: 14, budgets: [50000, 500000] });
    if (moves === null || !cube.clone().apply(moves).isSolved()) throw new Error(`${id}: no valid solution`);
  }
  mkdirSync(join(O, id), { recursive: true });
  writeFileSync(join(O, id, 'solution.txt'), moves.map(moveName).join(' ') + '\n');
}
