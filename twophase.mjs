// Fast deterministic multi-axis two-phase Rubik's Cube solver.
import { BASIC, Cube, FACES } from './cube.mjs';

const Cnk = (n, k) => {
  if (n < k) return 0;
  if (k > n / 2) k = n - k;
  let s = 1;
  for (let i = n, j = 1; i !== n - k; i--, j++) {
    s *= i;
    s /= j;
  }
  return s;
};
const factorial = (n) => {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
};
const rotateLeft = (a, l, r) => {
  const t = a[l];
  for (let i = l; i < r; i++) a[i] = a[i + 1];
  a[r] = t;
};
const rotateRight = (a, l, r) => {
  const t = a[r];
  for (let i = r; i > l; i--) a[i] = a[i - 1];
  a[l] = t;
};

function permutationIndex(corners, start, end, fromEnd = false) {
  const maxOur = end - start;
  const maxB = factorial(maxOur + 1);
  const maxAll = corners ? 7 : 11;
  const name = corners ? 'cp' : 'ep';
  const our = new Array(maxOur + 1).fill(0);
  return {
    set(cube, index) {
      for (let i = 0; i <= maxOur; i++) our[i] = i + start;
      let b = index % maxB;
      let a = (index / maxB) | 0;
      const perm = cube[name];
      for (let i = 0; i <= maxAll; i++) perm[i] = -1;
      for (let j = 1; j <= maxOur; j++) {
        let k = b % (j + 1);
        b = (b / (j + 1)) | 0;
        while (k > 0) {
          rotateRight(our, 0, j);
          k--;
        }
      }
      let x = maxOur;
      if (fromEnd) {
        for (let j = 0; j <= maxAll; j++) {
          const c = Cnk(maxAll - j, x + 1);
          if (a - c >= 0) {
            perm[j] = our[maxOur - x];
            a -= c;
            x--;
          }
        }
      } else {
        for (let j = maxAll; j >= 0; j--) {
          const c = Cnk(j, x + 1);
          if (a - c >= 0) {
            perm[j] = our[x];
            a -= c;
            x--;
          }
        }
      }
      return cube;
    },
    get(cube) {
      const perm = cube[name];
      for (let i = 0; i <= maxOur; i++) our[i] = -1;
      let a = 0;
      let b = 0;
      let x = 0;
      if (fromEnd) {
        for (let j = maxAll; j >= 0; j--) {
          if (start <= perm[j] && perm[j] <= end) {
            a += Cnk(maxAll - j, x + 1);
            our[maxOur - x] = perm[j];
            x++;
          }
        }
      } else {
        for (let j = 0; j <= maxAll; j++) {
          if (start <= perm[j] && perm[j] <= end) {
            a += Cnk(j, x + 1);
            our[x] = perm[j];
            x++;
          }
        }
      }
      for (let j = maxOur; j >= 0; j--) {
        let k = 0;
        while (our[j] !== start + j) {
          rotateLeft(our, 0, j);
          k++;
        }
        b = (j + 1) * b + k;
      }
      return a * maxB + b;
    },
  };
}

const COORD = {
  twist: {
    set(cube, twist) {
      let parity = 0;
      for (let i = 6; i >= 0; i--) {
        const ori = twist % 3;
        twist = (twist / 3) | 0;
        cube.co[i] = ori;
        parity += ori;
      }
      cube.co[7] = (3 - (parity % 3)) % 3;
      return cube;
    },
    get(cube) {
      let v = 0;
      for (let i = 0; i <= 6; i++) v = 3 * v + cube.co[i];
      return v;
    },
  },
  flip: {
    set(cube, flip) {
      let parity = 0;
      for (let i = 10; i >= 0; i--) {
        const ori = flip % 2;
        flip = (flip / 2) | 0;
        cube.eo[i] = ori;
        parity += ori;
      }
      cube.eo[11] = (2 - (parity % 2)) % 2;
      return cube;
    },
    get(cube) {
      let v = 0;
      for (let i = 0; i <= 10; i++) v = 2 * v + cube.eo[i];
      return v;
    },
  },
  URFtoDLF: permutationIndex(true, 0, 5),
  URtoUL: permutationIndex(false, 0, 2),
  UBtoDF: permutationIndex(false, 3, 5),
  URtoDF: permutationIndex(false, 0, 5),
  FRtoBR: permutationIndex(false, 8, 11, true),
};

const cornerParity = (cube) => {
  let s = 0;
  for (let i = 7; i >= 1; i--) for (let j = i - 1; j >= 0; j--) if (cube.cp[j] > cube.cp[i]) s++;
  return s % 2;
};

const N_TWIST = 2187;
const N_FLIP = 2048;
const N_FRtoBR = 11880;
const N_SLICE1 = 495;
const N_SLICE2 = 24;
const N_URFtoDLF = 20160;
const N_URtoDF = 20160;
const N_URtoUL = 1320;
const N_UBtoDF = 1320;
const N_PARITY = 2;

const PARITY_MOVE = [
  new Int8Array([1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1]),
  new Int8Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
];

const MOVES2 = [0, 1, 2, 4, 7, 9, 10, 11, 13, 16];
const IN_MOVES2 = new Uint8Array(18);
for (const m of MOVES2) IN_MOVES2[m] = 1;

const MOVE_FACE = new Int8Array(18);
for (let m = 0; m < 18; m++) MOVE_FACE[m] = (m / 3) | 0;

const NEXT1 = Array.from({ length: 7 }, (_, last) => {
  const out = [];
  for (let face = 0; face < 6; face++) {
    if (last === 6 || (face !== last && face !== last - 3)) {
      for (let p = 0; p < 3; p++) out.push(face * 3 + p);
    }
  }
  return Int8Array.from(out);
});
const NEXT2 = Array.from({ length: 7 }, (_, last) =>
  Int8Array.from(MOVES2.filter((m) => last === 6 || (MOVE_FACE[m] !== last && MOVE_FACE[m] !== last - 3)))
);

// URF3: 120-degree rotation around URF-DLB diagonal (U->R->F->U, D->L->B->D).
// Derived from the facelet cycle: URF->RFU(co+1), UFL->RUF? No, U->R, R->F, F->U, D->L, L->B, B->D:
// Corners: URF(0)->RFU(0), UFL(1)->RUF(0)? Wait:
// Let's build URF3 directly from corner/edge color mapping so it is exact.
const URF3_FACE_MAP = { U: 'R', R: 'F', F: 'U', D: 'L', L: 'B', B: 'D' };
const CORNER_COLOR = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_COLOR = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

function buildURF3() {
  const c = new Cube();
  for (let i = 0; i < 8; i++) {
    // What corner originally at `from` moves to `to=i`?
    // Wait: in Cube.multiply(m), `cp[to] = this.cp[m.cp[to]]`.
    // Here we define `URF3` as the cubie permutation for the 120-deg rotation:
    // A piece with colors S_to at position `i` came from the piece whose rotated colors match S_to.
    const target = CORNER_COLOR[i];
    // Find which original corner `j` maps to `target` under URF3_FACE_MAP
    for (let j = 0; j < 8; j++) {
      const mapped = CORNER_COLOR[j].split('').map((ch) => URF3_FACE_MAP[ch]).join('');
      for (let ori = 0; ori < 3; ori++) {
        const rot = mapped[ori] + mapped[(ori + 1) % 3] + mapped[(ori + 2) % 3];
        if (rot === target) {
          c.cp[i] = j;
          c.co[i] = (3 - ori) % 3;
          break;
        }
      }
    }
  }
  for (let i = 0; i < 12; i++) {
    const target = EDGE_COLOR[i];
    for (let j = 0; j < 12; j++) {
      const mapped = EDGE_COLOR[j].split('').map((ch) => URF3_FACE_MAP[ch]).join('');
      if (mapped === target) {
        c.ep[i] = j;
        c.eo[i] = 0;
        break;
      }
      if (mapped[1] + mapped[0] === target) {
        c.ep[i] = j;
        c.eo[i] = 1;
        break;
      }
    }
  }
  return c;
}

const URF3 = buildURF3();
const URF3_INV = URF3.inverse();
// Face mapping for un-conjugating moves:
// If c' = URF3_INV * c * URF3, and moves M solve c', then M applied to URF3_INV * c * URF3 = I
// => URF3_INV * (c * (URF3 * M * URF3_INV)) * URF3 = I
// Under URF3: U->R, R->F, F->U, D->L, L->B, B->D.
// So URF3 * move(f) * URF3_INV = move(URF3_FACE_MAP[f])? Wait:
// Let's verify: (U->R->F->U): if we apply U on rotated cube, on original cube that's F or R?
// We'll use explicit face index maps and verify with cube.apply() at startup/tests.
const ROT1_FACE = [1, 2, 0, 4, 5, 3]; // U->R, R->F, F->U, D->L, L->B, B->D
const ROT2_FACE = [2, 0, 1, 5, 3, 4]; // inverse of ROT1_FACE

const T = {};

function moveTable(corners, coord, size) {
  const table = new Int32Array(size * 18);
  const cube = new Cube();
  const apply = corners ? 'cornerMultiply' : 'edgeMultiply';
  for (let i = 0; i < size; i++) {
    COORD[coord].set(cube, i);
    for (let j = 0; j < 6; j++) {
      for (let k = 0; k < 3; k++) {
        cube[apply](BASIC[j]);
        table[i * 18 + j * 3 + k] = COORD[coord].get(cube);
      }
      cube[apply](BASIC[j]);
    }
  }
  return table;
}

function pruningTable(size, moves, next) {
  const table = new Uint8Array(size).fill(255);
  table[0] = 0;
  let done = 1;
  for (let depth = 0; done < size; depth++) {
    for (let i = 0; i < size; i++) {
      if (table[i] !== depth) continue;
      for (const m of moves) {
        const j = next(i, m);
        if (table[j] === 255) {
          table[j] = depth + 1;
          done++;
        }
      }
    }
  }
  return table;
}

export function initTables() {
  if (T.ready) return;
  T.twist = moveTable(true, 'twist', N_TWIST);
  T.flip = moveTable(false, 'flip', N_FLIP);
  T.FRtoBR = moveTable(false, 'FRtoBR', N_FRtoBR);
  T.sliceMove = new Int16Array(N_SLICE1 * 18);
  for (let s = 0; s < N_SLICE1; s++) {
    for (let m = 0; m < 18; m++) {
      T.sliceMove[s * 18 + m] = (T.FRtoBR[s * 24 * 18 + m] / 24) | 0;
    }
  }
  T.URFtoDLF = moveTable(true, 'URFtoDLF', N_URFtoDLF);
  T.URtoDF = moveTable(false, 'URtoDF', N_URtoDF);
  T.URtoUL = moveTable(false, 'URtoUL', N_URtoUL);
  T.UBtoDF = moveTable(false, 'UBtoDF', N_UBtoDF);
  T.merge = new Int32Array(336 * 336);
  const a = new Cube();
  const b = new Cube();
  for (let x = 0; x < 336; x++) {
    for (let y = 0; y < 336; y++) {
      COORD.URtoUL.set(a, x);
      COORD.UBtoDF.set(b, y);
      let v = 0;
      for (let i = 0; i < 8; i++) {
        if (a.ep[i] !== -1) {
          if (b.ep[i] !== -1) {
            v = -1;
            break;
          }
          b.ep[i] = a.ep[i];
        }
      }
      T.merge[x * 336 + y] = v === -1 ? -1 : COORD.URtoDF.get(b);
    }
  }
  const all = Array.from({ length: 18 }, (_, m) => m);
  T.sliceTwist = pruningTable(N_SLICE1 * N_TWIST, all, (i, m) => {
    const slice = i % N_SLICE1;
    const twist = (i / N_SLICE1) | 0;
    return T.twist[twist * 18 + m] * N_SLICE1 + T.sliceMove[slice * 18 + m];
  });
  T.sliceFlip = pruningTable(N_SLICE1 * N_FLIP, all, (i, m) => {
    const slice = i % N_SLICE1;
    const flip = (i / N_SLICE1) | 0;
    return T.flip[flip * 18 + m] * N_SLICE1 + T.sliceMove[slice * 18 + m];
  });
  T.twistFlip = pruningTable(N_TWIST * N_FLIP, all, (i, m) => {
    const flip = i % N_FLIP;
    const twist = (i / N_FLIP) | 0;
    return T.twist[twist * 18 + m] * N_FLIP + T.flip[flip * 18 + m];
  });
  T.sliceURFtoDLFParity = pruningTable(N_SLICE2 * N_URFtoDLF * N_PARITY, MOVES2, (i, m) => {
    const parity = i % 2;
    const slice = ((i / 2) | 0) % N_SLICE2;
    const c = ((i / 2 / N_SLICE2) | 0);
    return (T.URFtoDLF[c * 18 + m] * N_SLICE2 + T.FRtoBR[slice * 18 + m]) * 2 + PARITY_MOVE[parity][m];
  });
  T.sliceURtoDFParity = pruningTable(N_SLICE2 * N_URtoDF * N_PARITY, MOVES2, (i, m) => {
    const parity = i % 2;
    const slice = ((i / 2) | 0) % N_SLICE2;
    const c = ((i / 2 / N_SLICE2) | 0);
    return (T.URtoDF[c * 18 + m] * N_SLICE2 + T.FRtoBR[slice * 18 + m]) * 2 + PARITY_MOVE[parity][m];
  });
  T.ready = true;
}

function solveSingleView(cube, maxLength, nodes, perD1Nodes = 300000) {
  const flip0 = COORD.flip.get(cube);
  const twist0 = COORD.twist.get(cube);
  const frtobr0 = COORD.FRtoBR.get(cube);
  const slice0 = (frtobr0 / 24) | 0;
  const parity0 = cornerParity(cube);
  const urftodlf0 = COORD.URFtoDLF.get(cube);
  const urtoul0 = COORD.URtoUL.get(cube);
  const ubtodf0 = COORD.UBtoDF.get(cube);

  const sliceFlip = T.sliceFlip;
  const sliceTwist = T.sliceTwist;
  const twistFlip = T.twistFlip;
  const sliceURtoDFParity = T.sliceURtoDFParity;
  const sliceURFtoDLFParity = T.sliceURFtoDLFParity;
  const flipTbl = T.flip;
  const twistTbl = T.twist;
  const sliceMoveTbl = T.sliceMove;
  const urtodfTbl = T.URtoDF;
  const urftodlfTbl = T.URFtoDLF;
  const frtobrTbl = T.FRtoBR;
  const urtoulTbl = T.URtoUL;
  const ubtodfTbl = T.UBtoDF;
  const mergeTbl = T.merge;

  const path = new Int8Array(64);
  let best = null;
  let bestLen = maxLength + 1;
  let spent = 0;
  let stop = false;

  let d1Spent = 0;
  let d1Stop = false;

  function phase2(depth, togo, urtodf, urftodlf, frtobr, parity, last) {
    if (++spent > nodes) {
      stop = true;
      return false;
    }
    if (++d1Spent > perD1Nodes) {
      d1Stop = true;
      return false;
    }
    const h1 = sliceURtoDFParity[(N_SLICE2 * urtodf + frtobr) * 2 + parity];
    const h2 = sliceURFtoDLFParity[(N_SLICE2 * urftodlf + frtobr) * 2 + parity];
    const h = h1 > h2 ? h1 : h2;
    if (togo === 0) return h === 0;
    if (h > togo) return false;
    const next = NEXT2[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      if (
        phase2(
          depth + 1,
          togo - 1,
          urtodfTbl[urtodf * 18 + m],
          urftodlfTbl[urftodlf * 18 + m],
          frtobrTbl[frtobr * 18 + m],
          PARITY_MOVE[parity][m],
          MOVE_FACE[m]
        )
      ) {
        return true;
      }
      if (stop || d1Stop) return false;
    }
    return false;
  }

  function startPhase2(d1) {
    let urftodlf = urftodlf0;
    let frtobr = frtobr0;
    let parity = parity0;
    let urtoul = urtoul0;
    let ubtodf = ubtodf0;
    for (let i = 0; i < d1; i++) {
      const m = path[i];
      urftodlf = urftodlfTbl[urftodlf * 18 + m];
      frtobr = frtobrTbl[frtobr * 18 + m];
      parity = PARITY_MOVE[parity][m];
      urtoul = urtoulTbl[urtoul * 18 + m];
      ubtodf = ubtodfTbl[ubtodf * 18 + m];
    }
    const urtodf = mergeTbl[urtoul * 336 + ubtodf];
    const last = d1 === 0 ? 6 : MOVE_FACE[path[d1 - 1]];
    const h1 = sliceURtoDFParity[(N_SLICE2 * urtodf + frtobr) * 2 + parity];
    const h2 = sliceURFtoDLFParity[(N_SLICE2 * urftodlf + frtobr) * 2 + parity];
    const d2min = h1 > h2 ? h1 : h2;
    for (let d2 = d2min; d1 + d2 < bestLen; d2++) {
      if (phase2(d1, d2, urtodf, urftodlf, frtobr, parity, last)) {
        best = Array.from(path.subarray(0, d1 + d2));
        bestLen = d1 + d2;
        return;
      }
      if (stop || d1Stop) return;
    }
  }

  function phase1(depth, togo, flip, twist, slice, last) {
    if (++spent > nodes) {
      stop = true;
      return;
    }
    if (++d1Spent > perD1Nodes) {
      d1Stop = true;
      return;
    }
    const h1 = sliceFlip[N_SLICE1 * flip + slice];
    const h2 = sliceTwist[N_SLICE1 * twist + slice];
    const h3 = twistFlip[N_FLIP * twist + flip];
    const h = h1 > h2 ? (h1 > h3 ? h1 : h3) : (h2 > h3 ? h2 : h3);
    if (togo === 0) {
      if (h === 0 && (depth === 0 || !IN_MOVES2[path[depth - 1]])) startPhase2(depth);
      return;
    }
    if (h > togo) return;
    const next = NEXT1[last];
    for (let k = 0; k < next.length; k++) {
      const m = next[k];
      path[depth] = m;
      phase1(
        depth + 1,
        togo - 1,
        flipTbl[flip * 18 + m],
        twistTbl[twist * 18 + m],
        sliceMoveTbl[slice * 18 + m],
        MOVE_FACE[m]
      );
      if (stop || d1Stop) return;
    }
  }

  for (let d1 = 0; d1 < bestLen && !stop; d1++) {
    d1Spent = 0;
    d1Stop = false;
    phase1(0, d1, flip0, twist0, slice0, 6);
  }
  return best;
}

const invertMoves = (moves) => {
  const out = new Array(moves.length);
  for (let i = 0; i < moves.length; i++) {
    const m = moves[moves.length - 1 - i];
    out[i] = MOVE_FACE[m] * 3 + (2 - (m % 3));
  }
  return out;
};

const remapMoves = (moves, faceMap) => moves.map((m) => faceMap[MOVE_FACE[m]] * 3 + (m % 3));

export function solveMultiAxis(cube, { maxLength = 22, targetLen = 14, budgets = [40000, 300000] } = {}) {
  initTables();
  if (cube.isSolved()) return [];

  // 3 axes: 0 (identity), 1 (URF3), 2 (URF3^2)
  const c0 = cube.clone();
  const c1 = URF3_INV.clone().multiply(c0).multiply(URF3);
  const c2 = URF3_INV.clone().multiply(c1).multiply(URF3);

  const views = [
    { c: c0, inv: false, map: null },
    { c: c0.inverse(), inv: true, map: null },
    { c: c1, inv: false, map: ROT2_FACE },
    { c: c1.inverse(), inv: true, map: ROT2_FACE },
    { c: c2, inv: false, map: ROT1_FACE },
    { c: c2.inverse(), inv: true, map: ROT1_FACE },
  ];

  let bestMoves = null;
  let bestLen = maxLength + 1;

  for (const budget of budgets) {
    for (const v of views) {
      if (bestLen <= targetLen) return bestMoves;
      const res = solveSingleView(v.c, bestLen - 1, budget, Math.max(100000, (budget / 2) | 0));
      if (res !== null && res.length < bestLen) {
        let mapped = v.inv ? invertMoves(res) : res;
        if (v.map !== null) mapped = remapMoves(mapped, v.map);
        bestMoves = mapped;
        bestLen = mapped.length;
      }
    }
  }
  return bestMoves;
}
