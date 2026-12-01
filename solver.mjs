import { BASIC, Cube, moveName } from './cube.mjs';


const Cnk = (n, k) => { if (n < k || k < 0) return 0; if (k > n / 2) k = n - k; let s = 1; for (let i = n, j = 1; i !== n - k; i--, j++) { s *= i; s /= j; } return s; };
const factorial = (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; };
const rotateLeft = (a, l, r) => { const t = a[l]; for (let i = l; i < r; i++) a[i] = a[i + 1]; a[r] = t; };
const rotateRight = (a, l, r) => { const t = a[r]; for (let i = r; i > l; i--) a[i] = a[i - 1]; a[l] = t; };
function permutationIndex(corners, start, end, fromEnd = false) {
  const maxOur = end - start, maxB = factorial(maxOur + 1), maxAll = corners ? 7 : 11, name = corners ? 'cp' : 'ep';
  const our = new Array(maxOur + 1).fill(0);
  return {
    set(cube, index) {
      for (let i = 0; i <= maxOur; i++) our[i] = i + start;
      let b = index % maxB, a = (index / maxB) | 0; const perm = cube[name];
      for (let i = 0; i <= maxAll; i++) perm[i] = -1;
      for (let j = 1; j <= maxOur; j++) { let k = b % (j + 1); b = (b / (j + 1)) | 0; while (k-- > 0) rotateRight(our, 0, j); }
      let x = maxOur;
      if (fromEnd) { for (let j = 0; j <= maxAll && x >= 0; j++) { const c = Cnk(maxAll - j, x + 1); if (a >= c) { perm[j] = our[maxOur - x]; a -= c; x--; } } }
      else { for (let j = maxAll; j >= 0 && x >= 0; j--) { const c = Cnk(j, x + 1); if (a >= c) { perm[j] = our[x]; a -= c; x--; } } }
      return cube;
    },
    get(cube) {
      const perm = cube[name]; let a = 0, b = 0, x = 0;
      if (fromEnd) { for (let j = maxAll; j >= 0; j--) if (start <= perm[j] && perm[j] <= end) { a += Cnk(maxAll - j, x + 1); our[maxOur - x] = perm[j]; x++; } }
      else { for (let j = 0; j <= maxAll; j++) if (start <= perm[j] && perm[j] <= end) { a += Cnk(j, x + 1); our[x] = perm[j]; x++; } }
      for (let j = maxOur; j >= 0; j--) { let k = 0; while (our[j] !== start + j) { rotateLeft(our, 0, j); k++; } b = (j + 1) * b + k; }
      return a * maxB + b;
    },
  };
}

const getTwist = (c) => { let v = 0; for (let i = 0; i < 7; i++) v = v * 3 + c.co[i]; return v; };
const setTwist = (c, v) => { let p = 0; for (let i = 6; i >= 0; i--) { c.co[i] = v % 3; p += c.co[i]; v = (v / 3) | 0; } c.co[7] = (3 - (p % 3)) % 3; };
const getFlip = (c) => { let v = 0; for (let i = 0; i < 11; i++) v = (v << 1) | c.eo[i]; return v; };
const setFlip = (c, v) => { let p = 0; for (let i = 10; i >= 0; i--) { c.eo[i] = v & 1; p ^= c.eo[i]; v >>= 1; } c.eo[11] = p; };
const getSlice = (c) => { let a = 0, x = 0; for (let j = 11; j >= 0; j--) if (c.ep[j] >= 8) { a += Cnk(11 - j, x + 1); x++; } return a; };
const setSlice = (c, idx) => { for (let i = 0; i < 12; i++) c.ep[i] = 0; let x = 4, e = 8; for (let j = 0; j < 12; j++) { const comb = Cnk(11 - j, x); if (idx >= comb) { c.ep[j] = e++; idx -= comb; x--; } } let f = 0; for (let j = 0; j < 12; j++) if (c.ep[j] === 0) c.ep[j] = f++; };
const cornerParity = (c) => { let s = 0; for (let i = 7; i >= 1; i--) for (let j = i - 1; j >= 0; j--) if (c.cp[j] > c.cp[i]) s++; return s & 1; };

const COORD_URFtoDLF = permutationIndex(true, 0, 5);
const COORD_URtoDF = permutationIndex(false, 0, 5);
const COORD_URtoUL = permutationIndex(false, 0, 2);
const COORD_UBtoDF = permutationIndex(false, 3, 5);
const COORD_FRtoBR = permutationIndex(false, 8, 11, true);

const N_TWIST = 2187, N_FLIP = 2048, N_SLICE = 495, N_URFtoDLF = 20160, N_URtoDF = 20160, N_URtoUL = 1320, N_UBtoDF = 1320, N_FRtoBR = 11880, N_SLICE2 = 24;
const MOVES2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const IN_MOVES2 = new Uint8Array(18); for (const m of MOVES2) IN_MOVES2[m] = 1;
const MOVE_FACE = new Int8Array(18), INV_MOVE = new Int8Array(18);
for (let m = 0; m < 18; m++) { MOVE_FACE[m] = (m / 3) | 0; INV_MOVE[m] = MOVE_FACE[m] * 3 + (2 - (m % 3)); }
const PARITY_MOVE = [new Int8Array([1,0,1,1,0,1,1,0,1,1,0,1,1,0,1,1,0,1]), new Int8Array([0,1,0,0,1,0,0,1,0,0,1,0,0,1,0,0,1,0])];

function buildMoveTable(size, setFn, getFn, corners) {
  const tbl = new Int32Array(size * 18); const c = new Cube(); const fn = corners ? 'cornerMultiply' : 'edgeMultiply';
  for (let i = 0; i < size; i++) { setFn(c, i); for (let f = 0; f < 6; f++) { for (let p = 0; p < 3; p++) { c[fn](BASIC[f]); tbl[i * 18 + f * 3 + p] = getFn(c); } c[fn](BASIC[f]); } }
  return tbl;
}
const twistMove = buildMoveTable(N_TWIST, setTwist, getTwist, true);
const flipMove = buildMoveTable(N_FLIP, setFlip, getFlip, false);
const sliceMove = buildMoveTable(N_SLICE, setSlice, getSlice, false);
const urftodlfMove = buildMoveTable(N_URFtoDLF, (c, i) => COORD_URFtoDLF.set(c, i), (c) => COORD_URFtoDLF.get(c), true);
const urtodfMove = buildMoveTable(N_URtoDF, (c, i) => COORD_URtoDF.set(c, i), (c) => COORD_URtoDF.get(c), false);
const urtoulMove = buildMoveTable(N_URtoUL, (c, i) => COORD_URtoUL.set(c, i), (c) => COORD_URtoUL.get(c), false);
const ubtodfMove = buildMoveTable(N_UBtoDF, (c, i) => COORD_UBtoDF.set(c, i), (c) => COORD_UBtoDF.get(c), false);
const frtobrMove = buildMoveTable(N_FRtoBR, (c, i) => COORD_FRtoBR.set(c, i), (c) => COORD_FRtoBR.get(c), false);

const mergeTbl = new Int32Array(336 * 336);
{
  const a = new Cube(), b = new Cube();
  for (let x = 0; x < 336; x++) for (let y = 0; y < 336; y++) {
    COORD_URtoUL.set(a, x); COORD_UBtoDF.set(b, y);
    let v = 0;
    for (let i = 0; i < 8; i++) if (a.ep[i] !== -1) { if (b.ep[i] !== -1) { v = -1; break; } b.ep[i] = a.ep[i]; }
    mergeTbl[x * 336 + y] = v === -1 ? -1 : COORD_URtoDF.get(b);
  }
}

function buildPruning2D(nA, moveA, nB, moveB) {
  const size = nA * nB, dist = new Uint8Array(size).fill(255), q = new Int32Array(size);
  dist[0] = 0; q[0] = 0; let head = 0, tail = 1;
  while (head < tail) {
    const cur = q[head++], d = dist[cur] + 1, b = cur % nB, a = (cur / nB) | 0, aB = a * 18, bB = b * 18;
    for (let m = 0; m < 18; m++) { const nxt = moveA[aB + m] * nB + moveB[bB + m]; if (dist[nxt] === 255) { dist[nxt] = d; q[tail++] = nxt; } }
  }
  return dist;
}
const pSliceTwist = buildPruning2D(N_TWIST, twistMove, N_SLICE, sliceMove);
const pSliceFlip = buildPruning2D(N_FLIP, flipMove, N_SLICE, sliceMove);
const pTwistFlip = buildPruning2D(N_TWIST, twistMove, N_FLIP, flipMove);

function buildPhase2Prune(nC, moveC) {
  const size = N_SLICE2 * nC * 2, dist = new Uint8Array(size).fill(255), q = new Int32Array(size);
  dist[0] = 0; q[0] = 0; let head = 0, tail = 1;
  while (head < tail) {
    const cur = q[head++], d = dist[cur] + 1, parity = cur & 1, tmp = cur >> 1, slice = tmp % N_SLICE2, c = (tmp / N_SLICE2) | 0;
    for (let k = 0; k < MOVES2.length; k++) {
      const m = MOVES2[k], nxt = (moveC[c * 18 + m] * N_SLICE2 + frtobrMove[slice * 18 + m]) * 2 + PARITY_MOVE[parity][m];
      if (dist[nxt] === 255) { dist[nxt] = d; q[tail++] = nxt; }
    }
  }
  return dist;
}
const p2Corners = buildPhase2Prune(N_URFtoDLF, urftodlfMove), p2Edges = buildPhase2Prune(N_URtoDF, urtodfMove);


const NEXT1 = Array.from({ length: 7 }, (_, last) => { const out = []; for (let f = 0; f < 6; f++) if (last === 6 || (f !== last && f !== last - 3)) for (let p = 0; p < 3; p++) out.push(f * 3 + p); return Int8Array.from(out); });
const NEXT2 = Array.from({ length: 7 }, (_, last) => Int8Array.from(MOVES2.filter((m) => last === 6 || (MOVE_FACE[m] !== last && MOVE_FACE[m] !== last - 3))));
const M_CUBE = Array.from({ length: 18 }, (_, m) => new Cube().turn(m));

// URF3 symmetry
const URF3_FACE_MAP = { U: 'R', R: 'F', F: 'U', D: 'L', L: 'B', B: 'D' };
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];
function buildURF3() {
  const c = new Cube();
  for (let i = 0; i < 8; i++) { const target = CORNER_COLOR[i]; for (let j = 0; j < 8; j++) { const mapped = CORNER_COLOR[j].split('').map(ch => URF3_FACE_MAP[ch]).join(''); for (let ori = 0; ori < 3; ori++) if (mapped[ori]+mapped[(ori+1)%3]+mapped[(ori+2)%3] === target) { c.cp[i] = j; c.co[i] = (3-ori)%3; break; } } }
  for (let i = 0; i < 12; i++) { const target = EDGE_COLOR[i]; for (let j = 0; j < 12; j++) { const mapped = EDGE_COLOR[j].split('').map(ch => URF3_FACE_MAP[ch]).join(''); if (mapped === target) { c.ep[i] = j; c.eo[i] = 0; break; } if (mapped[1]+mapped[0] === target) { c.ep[i] = j; c.eo[i] = 1; break; } } }
  return c;
}
const URF3 = buildURF3(), URF3_INV = URF3.inverse();
const ROT1_FACE = [1, 2, 0, 4, 5, 3], ROT2_FACE = [2, 0, 1, 5, 3, 4];
const invertMoves = (ms) => { const out = new Array(ms.length); for (let i = 0; i < ms.length; i++) out[i] = INV_MOVE[ms[ms.length - 1 - i]]; return out; };
const remapMoves = (ms, fm) => ms.map((m) => fm[MOVE_FACE[m]] * 3 + (m % 3));

function cancelMoves(seq) {
  const st = [];
  for (let i = 0; i < seq.length; i++) {
    const m = seq[i], f = MOVE_FACE[m], p = (m % 3) + 1;
    if (st.length > 0 && st[st.length - 1].f === f) {
      st[st.length - 1].p = (st[st.length - 1].p + p) & 3;
      if (st[st.length - 1].p === 0) st.pop();
    } else if (st.length >= 2 && (st[st.length - 1].f % 3) === (f % 3) && st[st.length - 2].f === f) {
      st[st.length - 2].p = (st[st.length - 2].p + p) & 3;
      if (st[st.length - 2].p === 0) { const top = st.pop(); st.pop(); st.push(top); }
    } else st.push({ f, p });
  }
  return st.map(({ f, p }) => f * 3 + (p - 1));
}

function leftMul(out, mCube, src) {
  const mcp = mCube.cp, mco = mCube.co, mep = mCube.ep, meo = mCube.eo, scp = src.cp, sco = src.co, sep = src.ep, seo = src.eo, ocp = out.cp, oco = out.co, oep = out.ep, oeo = out.eo;
  for (let i = 0; i < 8; i++) { const f = scp[i]; ocp[i] = mcp[f]; oco[i] = (mco[f] + sco[i]) % 3; }
  for (let i = 0; i < 12; i++) { const f = sep[i]; oep[i] = mep[f]; oeo[i] = meo[f] ^ seo[i]; }
}

const searchPath = new Int8Array(32);
let budget = 0;
export let nodesUsed = 0;

// Fast two-phase solver on `cube` where we ONLY search Phase-1 depths <= maxD1 and total length <= maxTotal!
// Note: compute Phase-2 initial coordinates LAZILY only when Phase 1 hits h === 0!!
// That makes rejected pre-moves cost literally 3 array lookups (getFlip, getTwist, getSlice) = ~50 nanoseconds!!
function solveBoundedTwoPhase(cube, maxTotal, maxD1) {
  if (maxTotal < 0 || --budget < 0) return null;
  const flip0 = getFlip(cube), twist0 = getTwist(cube), slice0 = getSlice(cube);
  const h1_0 = pSliceFlip[flip0 * N_SLICE + slice0], h2_0 = pSliceTwist[twist0 * N_SLICE + slice0], h3_0 = pTwistFlip[twist0 * N_FLIP + flip0];
  const h0 = h1_0 > h2_0 ? (h1_0 > h3_0 ? h1_0 : h3_0) : (h2_0 > h3_0 ? h2_0 : h3_0);
  const limitD1 = maxD1 < maxTotal ? maxD1 : maxTotal;
  if (h0 > limitD1) return null; // <-- INSTANT 50ns REJECT FOR 99% OF PRE-MOVES!!

  let lazyReady = false;
  let frtobr0 = 0, parity0 = 0, urftodlf0 = 0, urtoul0 = 0, ubtodf0 = 0;
  let best = null, bestLen = maxTotal + 1;

  function p2(depth, togo, urtodf, urftodlf, frtobr, parity, last) {
    if (--budget < 0) return false;
    const h1 = p2Edges[(urtodf * N_SLICE2 + frtobr) * 2 + parity], h2 = p2Corners[(urftodlf * N_SLICE2 + frtobr) * 2 + parity];
    const h = h1 > h2 ? h1 : h2;
    if (togo === 0) return h === 0;
    if (h > togo) return false;
    const next = NEXT2[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k]; searchPath[depth] = m;
      if (p2(depth + 1, togo - 1, urtodfMove[urtodf * 18 + m], urftodlfMove[urftodlf * 18 + m], frtobrMove[frtobr * 18 + m], PARITY_MOVE[parity][m], MOVE_FACE[m])) return true;
    }
    return false;
  }

  function startP2(d1) {
    if (!lazyReady) {
      frtobr0 = COORD_FRtoBR.get(cube); parity0 = cornerParity(cube);
      urftodlf0 = COORD_URFtoDLF.get(cube); urtoul0 = COORD_URtoUL.get(cube); ubtodf0 = COORD_UBtoDF.get(cube);
      lazyReady = true;
    }
    let urftodlf = urftodlf0, frtobr = frtobr0, parity = parity0, urtoul = urtoul0, ubtodf = ubtodf0;
    for (let i = 0; i < d1; i++) {
      const m = searchPath[i];
      urftodlf = urftodlfMove[urftodlf * 18 + m]; frtobr = frtobrMove[frtobr * 18 + m];
      parity = PARITY_MOVE[parity][m]; urtoul = urtoulMove[urtoul * 18 + m]; ubtodf = ubtodfMove[ubtodf * 18 + m];
    }
    const urtodf = mergeTbl[urtoul * 336 + ubtodf];
    // Note: DO NOT restrict first move of P2 against last move of P1 if we want boundary merge (e.g. R + R2 -> R'), OR wait:
    // R + R2 = R' was ALREADY visited as R' in Phase 1 at the same depth d1!!
    // WAIT A SECOND! R and R' are BOTH in Phase 1 (`d1`), so `A * G` NEVER needs boundary merge at `A|G`!
    // What about `G|B` (`p2[last]` + `B[0]`)?! `B[0]` is R/R'/F/F'/L/L'/B/B', and `p2[last]` can be `R2/F2/L2/B2`!
    // `R2 + R = R'` merges 2 moves into 1 move (`-1` move)!
    const last = d1 === 0 ? 6 : MOVE_FACE[searchPath[d1 - 1]];
    const h1 = p2Edges[(urtodf * N_SLICE2 + frtobr) * 2 + parity], h2 = p2Corners[(urftodlf * N_SLICE2 + frtobr) * 2 + parity];
    for (let d2 = (h1 > h2 ? h1 : h2); d1 + d2 < bestLen; d2++) {
      if (p2(d1, d2, urtodf, urftodlf, frtobr, parity, last)) {
        best = Array.from(searchPath.subarray(0, d1 + d2));
        bestLen = d1 + d2;
        return;
      }
    }
  }

  function p1(depth, togo, flip, twist, slice, last) {
    if (--budget < 0) return;
    const h1 = pSliceFlip[flip * N_SLICE + slice], h2 = pSliceTwist[twist * N_SLICE + slice], h3 = pTwistFlip[twist * N_FLIP + flip];
    const h = h1 > h2 ? (h1 > h3 ? h1 : h3) : (h2 > h3 ? h2 : h3);
    if (togo === 0) { if (h === 0) startP2(depth); return; }
    if (h > togo) return;
    const next = NEXT1[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k]; searchPath[depth] = m;
      p1(depth + 1, togo - 1, flipMove[flip * 18 + m], twistMove[twist * 18 + m], sliceMove[slice * 18 + m], MOVE_FACE[m]);
    }
  }

  for (let d1 = h0; d1 <= limitD1 && d1 < bestLen; d1++) p1(0, d1, flip0, twist0, slice0, 6);
  return best;
}

// Pre-move DFS on `v.c`: grow B = b_0 b_1 ... b_{k-1} (with b_0 not in G1!), maintaining `cB = B * v.c`!
// Wait: if B = b_0 b_1 ... b_{k-1}, then B * v.c = b_0 * (b_1 * ... * (b_{k-1} * v.c))!
// If we grow B from RIGHT to LEFT (`b_{k-1}` first, down to `b_0` last, requiring the LAST added move `b_0` not in G1!),
// then each step is JUST `leftMul(nxt, M_CUBE[m], cur)`!!
// Check that!!
// Step 1: pick m_1 -> c_1 = m_1 * c
// Step 2: pick m_2 -> c_2 = m_2 * m_1 * c -> here B = m_2 m_1 (`b_0 = m_2`!!)!
// And `(B * c) * sub = I => c * (sub * m_2 * m_1) = I`!!
// Let's verify! (m_2 * m_1 * c) * sub = I => m_1 * c * sub * m_2 = I => c * sub * m_2 * m_1 = I!! YES!!
export function solvePreMoveSixView(cube, maxNodes) {
  budget = maxNodes;
  const c0 = cube.clone();
  const c1 = URF3_INV.clone().multiply(c0).multiply(URF3);
  const c2 = URF3_INV.clone().multiply(c1).multiply(URF3);
  const views = [
    { c: c0, inv: false, map: null }, { c: c0.inverse(), inv: true, map: null },
    { c: c1, inv: false, map: ROT2_FACE }, { c: c1.inverse(), inv: true, map: ROT2_FACE },
    { c: c2, inv: false, map: ROT1_FACE }, { c: c2.inverse(), inv: true, map: ROT1_FACE },
  ];

  let globalBest = null, globalBestLen = 23;
  const accept = (rawMoves, v) => {
    const clean = cancelMoves(rawMoves);
    if (clean.length >= globalBestLen) return;
    let mapped = v.inv ? invertMoves(clean) : clean;
    if (v.map !== null) mapped = remapMoves(mapped, v.map);
    if (!cube.clone().apply(mapped).isSolved()) throw new Error('Verify failed!');
    globalBest = mapped;
    globalBestLen = mapped.length;
  };

  // Pass 0: k = 0 (standard 6-view two-phase up to d1 = 11)
  for (const v of views) {
    const sub = solveBoundedTwoPhase(v.c, globalBestLen - 1, 11);
    if (sub) accept(sub, v);
  }

  const stackC = Array.from({ length: 8 }, () => new Cube());
  const pmRev = new Int8Array(8);

  function dfsPre(v, depth, maxK, maxD1, lastFace) {
    if (globalBestLen <= 15 || budget < 0) return;
    if (depth === maxK) {
      const b0 = pmRev[maxK - 1];
      if (IN_MOVES2[b0]) return; // b_0 must not be in G1 (except R2/F2/L2/B2 are in G1; note R2+R=R' is allowed via +1 slack!)
      // Allow +1 slack in maxTotal because p2[last] (e.g. R2) can merge with b_0 (e.g. R) into R'!
      const maxSub = globalBestLen - 1 - maxK + 1;
      const sub = solveBoundedTwoPhase(stackC[depth], maxSub, maxD1);
      if (sub !== null) {
        const bMoves = new Array(maxK);
        for (let i = 0; i < maxK; i++) bMoves[i] = pmRev[maxK - 1 - i];
        accept(sub.concat(bMoves), v);
      }
      return;
    }
    const next = NEXT1[lastFace];
    const cur = stackC[depth], nxt = stackC[depth + 1];
    for (let i = 0; i < next.length; i++) {
      const m = next[i];
      pmRev[depth] = m;
      leftMul(nxt, M_CUBE[m], cur);
      dfsPre(v, depth + 1, maxK, maxD1, MOVE_FACE[m]);
      if (globalBestLen <= 15) return;
    }
  }

  // Schedule of (k, maxD1):
  // k=1 (8 pre-moves): maxD1 = 9
  // k=2 (120 pre-moves): maxD1 = 8
  // k=3 (1,602 pre-moves): maxD1 = 7
  // k=4 (21,380 pre-moves): maxD1 = 6
  const schedule = [[1, 10], [2, 9], [3, 8], [4, 7], [5, 6]];
  for (const [k, maxD1] of schedule) {
    for (const v of views) {
      if (globalBestLen <= 15) break;
      stackC[0] = v.c;
      dfsPre(v, 0, k, maxD1, 6);
    }
  }

  // Deep pass (k + maxD1 = 12) for cubes still >= 17 moves!
  if (globalBestLen >= 18) {
    for (const v of views) {
      if (globalBestLen <= 15) break;
      const sub = solveBoundedTwoPhase(v.c, globalBestLen - 1, 12);
      if (sub) accept(sub, v);
    }
    const schedule12 = [[1, 11], [2, 10], [3, 9], [4, 8], [5, 7], [6, 6]];
    for (const [k, maxD1] of schedule12) {
      for (const v of views) {
        if (globalBestLen <= 16) break;
        stackC[0] = v.c;
        dfsPre(v, 0, k, maxD1, 6);
      }
    }
    if (globalBestLen >= 18) {
      for (const [k, maxD1] of [[6, 7], [5, 8], [4, 9], [3, 10]]) {
        for (const v of views) {
          if (globalBestLen <= 17) break;
          stackC[0] = v.c;
          dfsPre(v, 0, k, maxD1, 6);
        }
      }
    }
  }

  nodesUsed = maxNodes - budget;
  return globalBest;
}

