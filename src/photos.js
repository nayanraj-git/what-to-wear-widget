// ---- the photos: packed into this file, so that nothing has to be downloaded.
// Each piece is an outline and a small photo (8x8 cosine blocks, range coded). tools/pack.py makes them.
const zig = Array.from({ length: 64 }, (_, i) => [i >> 3, i & 7]).sort((a, b) => a[0] + a[1] - b[0] - b[1] || ((a[0] + a[1]) % 2 ? a[0] - b[0] : a[1] - b[1]));
const COS = Array.from({ length: 64 }, (_, i) => Math.sqrt(((i >> 3) ? 2 : 1) / 8) * Math.cos((2 * (i & 7) + 1) * (i >> 3) * Math.PI / 16));
const opened = {};
function open(k) {
  if (opened[k]) return opened[k];
  const [q, qc, text] = PACK[k], B = [], p = {}; let at = 0, code = 0, rng = 0xFFFFFFFF;
  for (let i = 0; i < text.length; i += 5) { let v = 0; for (let j = 0; j < 5; j++) { const n = text.charCodeAt(i + j); v = v * 85 + (n === 126 ? 57 : n === 125 ? 1 : n - 35); } B.push(v / 16777216 & 255, v >> 16 & 255, v >> 8 & 255, v & 255); }
  const byte = () => B[at++] ?? 0; for (let i = 0; i < 4; i++) code = (code * 256 + byte()) >>> 0;
  const bit = c => {
    const s = p[c] ??= [2048, 0], n = s[1]++, m = (rng >>> 12) * s[0], r = n > 14 ? 5 : n > 4 ? 4 : n < 2 ? 2 : 3; let b = 0;
    if (code >= m) { b = 1; code -= m; rng -= m; s[0] -= s[0] >> r; } else { rng = m; s[0] += (4096 - s[0]) >> r; }
    s[0] = s[0] < 40 ? 40 : s[0] > 4056 ? 4056 : s[0]; while (rng < 16777216) { rng = rng * 256; code = code * 256 + byte(); } return b;
  };
  const num = c => { let n = 0, v = 1; while (n < 24 && bit(c + Math.min(n, 11))) n++; for (let i = n - 1; i >= 0; i--) v = v * 2 + bit(c + (i === n - 1 ? 12 + Math.min(n, 8) : 30)); return v - 1; }, sgn = c => { const v = num(c); return v & 1 ? (v + 1) / 2 : -v / 2; };
  const w = num(300), h = num(300), shapes = Array.from({ length: num(320) }, () => { let x = 0, y = 0; return Array.from({ length: num(340) }, () => [x += sgn(400), y += sgn(440)]); });
  const plane = (w, h, q, c, slope) => {
    const W = Math.ceil(w / 8), H = Math.ceil(h / 8), S = W * 8, out = new Float32Array(S * H * 8), dc = new Int32Array((W + 1) * (H + 1)), nz = new Int32Array((W + 1) * (H + 1)), f = new Float32Array(64), t = new Float32Array(64);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y + 1) * (W + 1) + x + 1, l = o - 1, u = o - W - 1, pred = x && y ? Math.floor((dc[l] + dc[u]) / 2) : x ? dc[l] : dc[u];
      if (!bit(c + (x && nz[l] >= 0 ? 1 : 0))) { dc[o] = pred; nz[o] = -1; continue; }
      f.fill(0); dc[o] = pred + sgn(c + 10); f[0] = dc[o] * q; let i = 1, z = 0, prev = 0; const near = Math.min(2, Math.floor((Math.max(nz[l], 0) + Math.max(nz[u], 0)) / 7));
      while (i < 64) { const b = i < 7 ? i : i < 12 ? 7 : i < 20 ? 8 : i < 34 ? 9 : 10; if (!z && bit(c + 60 + b * 3 + near)) break;
        if (bit(c + 100 + b * 3 + Math.min(prev, 2))) { const a = num(c + 150 + 40 * Math.min(prev, 1)) + 1, [r, s] = zig[i]; f[r * 8 + s] = (bit(5000) ? -a : a) * q * (1 + slope * (r + s)); prev = Math.min(2, a); z = 0; nz[o]++; } else { prev = 0; z = 1; } i++; }
      t.fill(0); for (let r = 0; r < 8; r++) for (let s = 0; s < 8; s++) { const v = f[r * 8 + s]; if (v) for (let n = 0; n < 8; n++) t[r * 8 + n] += v * COS[s * 8 + n]; }
      for (let r = 0; r < 8; r++) for (let n = 0; n < 8; n++) { const v = t[r * 8 + n]; if (v) for (let m = 0; m < 8; m++) out[(y * 8 + m) * S + x * 8 + n] += v * COS[r * 8 + m]; }
    } return { out, S, w, h }; };
  const Y = plane(w, h, q, 1000, .16), cw = (w + 3) >> 2, ch = (h + 3) >> 2, U = plane(cw, ch, qc, 2000, .2), V = plane(cw, ch, qc, 2000, .2);
  return opened[k] = { w, h, shapes, Y, U, V };
}
const HEX = Array.from({ length: 256 }, (_, n) => (n + 256).toString(16).slice(1));
// Paints one piece into the box x, y, w, h. The navy trench and the dark aviator are the photo of the other color, recolored:
// g is 0 on the leather and 1 on the pale collar.
function paint(c, k, x, y, w, h, shadow = true) {
  const navy = k === "trenchnavy", dark = k === "aviator", P = open(navy ? "trench" : dark ? "aviator2" : k), { Y, U, V } = P, fine = Math.max(w, h) < 62 ? 1.9 : 1.3, nw = Math.min(P.w, Math.ceil(w * fine)), nh = Math.min(P.h, Math.ceil(h * fine)), sx = w / nw, sy = h / nh, line = new Path2D(), byte = v => HEX[v < 0 ? 0 : v > 255 ? 255 : v + .5 | 0];
  let X = 0, Z = 0; for (const s of P.shapes) for (const [a, b] of s) { X = Math.max(X, a); Z = Math.max(Z, b); }
  for (const s of P.shapes) { s.forEach(([a, b], i) => { const [m, n] = s[(i + 1) % s.length], ax = x + a / X * w, ay = y + b / Z * h, bx = x + m / X * w, by = y + n / Z * h; if (!i) line.moveTo((ax + bx) / 2, (ay + by) / 2); else line.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); }); const [a, b] = s[0], [m, n] = s[1]; line.quadraticCurveTo(x + a / X * w, y + b / Z * h, x + (a + m) / 2 / X * w, y + (b + n) / 2 / Z * h); line.closePath(); }
  // The colors are stored at a quarter of the size: one row of them is blended for each strip, not one point at a time.
  const row = (M, j, to) => { const v = Math.max(0, Math.min(M.h - 1, (j - 1.5) / 4)), b = v | 0, q = v - b, o = b * M.S, p = Math.min(b + 1, M.h - 1) * M.S, m = M.out; for (let i = 0; i < M.w; i++) to[i] = m[o + i] * (1 - q) + m[p + i] * q; to[M.w] = to[M.w - 1]; };
  const RU = new Float32Array(U.w + 1), RV = new Float32Array(V.w + 1), small = Math.max(w, h) < 62, at = [], left = [], part_ = [];
  for (let i = 0; i < nw; i++) { at[i] = Math.floor((i + .5) * P.w / nw); const u = Math.max(0, Math.min(U.w - 1, (at[i] - 1.5) / 4)); left[i] = u | 0; part_[i] = u - left[i]; }
  if (shadow && !small) { c.save(); c.shadowColor = "rgba(0,0,0,.55)"; c.shadowBlur = Math.max(w, h) * .07; c.shadowOffsetY = Math.max(w, h) * .03; c.fillStyle = "#15161a"; c.fill(line, "evenodd"); c.restore(); }
  c.save(); c.clip(line, "evenodd"); const m = c.getTransform();
  const strips = () => {
    for (let n = 0; n < nh; n++) { const j = Math.floor((n + .5) * P.h / nh), top = y + n * sy - (n ? 0 : 2), tall = sy * 1.6 + (n ? 0 : 2), dots = [], line = j * Y.S; let last = null, held = null; if (!navy) { row(U, j, RU); row(V, j, RV); }
      for (let i = 0; i < nw; i++) { const f = left[i], z = part_[i], L = Y.out[line + at[i]] + 128, g = dark ? Math.max(0, Math.min(1, (L - 125) / 35)) : 1, l = navy ? L * .42 - 3 : L * (.64 + .36 * g), u = navy ? L * .095 + 2 : (RU[f] + (RU[f + 1] - RU[f]) * z) * g - 4 * (1 - g), v = navy ? L * -.057 : (RV[f] + (RV[f + 1] - RV[f]) * z) * g + 5.5 * (1 - g), r = l + v / .713, b = l + u / .564, C = [r, (l - .299 * r - .114 * b) / .587, b];
        // a point between two others is left out where the straight line says the same
        if (last && held && i < nw - 1) { const q = (held.i - last.i) / (i - last.i); if (held.i - last.i < 6 && Math.abs(last.C[0] + (C[0] - last.C[0]) * q - held.C[0]) < 2.2 && Math.abs(last.C[1] + (C[1] - last.C[1]) * q - held.C[1]) < 2.2 && Math.abs(last.C[2] + (C[2] - last.C[2]) * q - held.C[2]) < 2.2) { held = { i, C }; continue; } }
        if (held) { dots.push(held); last = held; } held = { i, C }; }
      dots.push(held);
      // iOS takes few color stops in one gradient, so a long row is painted in parts
      for (let a = 0; a < dots.length - 1; a += 40) { const part = dots.slice(a, a + 41), X = q => x + (q.i + .5) * sx, A = X(part[0]), B = X(part[part.length - 1]), g = c.createLinearGradient(A, 0, B, 0); part.forEach(q => g.addColorStop((X(q) - A) / (B - A), "#" + q.C.map(byte).join(""))); c.fillStyle = g; const l = a ? A : x - 2, r = a + 41 >= dots.length ? x + w + 2 : B + .3; c.fillRect(l, top, r - l, tall); }
    }
  };
  // a small piece needs no softening: its strips are finer than the eye
  if (small) strips(); else c.layer({ filter: "blur(" + (sy * .42 * Math.hypot(m.c, m.d)).toFixed(2) + "px)" }, strips); c.restore();
}
// The car on the grid of its photo, 1092 x 510: the body, then its snow or its lights.
function car(c, left, k, pic) {
  const at = (x, y, r, color, a, sy = 1) => { c.save(); c.globalCompositeOperation = "screen"; c.translate(left + x * k, y * k); c.scale(r * k, r * k * sy); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); [1, .55, .2, .05, 0].forEach((v, i) => g.addColorStop(i / 4, fade(color, a * v))); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }, on = pic === "car-lights";
  if (on) { // the beam, soft at its edges, and its light on the road
    c.layer({ filter: "blur(" + (5 * k * Math.hypot(c.getTransform().c, c.getTransform().d)).toFixed(2) + "px)" }, () => { for (const [s, a] of [[1, .16], [.62, .2], [.3, .22]]) { const g = c.createLinearGradient(left + 262 * k, 0, left - 20 * k, 0); g.addColorStop(0, fade("#EAF0FF", a * 1.7)); g.addColorStop(.35, fade("#D5E0FF", a * .8)); g.addColorStop(1, fade("#C8D6FF", 0)); c.fillStyle = g; c.beginPath(); c.moveTo(left + 266 * k, 372 * k); c.lineTo(left - 20 * k, (382 - 62 * s) * k); c.lineTo(left - 20 * k, (390 + 48 * s) * k); c.lineTo(left + 266 * k, 390 * k); c.closePath(); c.fill(); } });
    at(110, 476, 170, "#C9D6FF", .4, .09);
  }
  paint(c, "car", left + 224 * k, 188 * k, 794 * k, 316 * k, false);
  if (pic === "car-snow") paint(c, "snow", left + 243 * k, 165 * k, 764 * k, 165 * k, false);
  if (on) { at(260, 380, 62, "#FFFFFF", 1); at(262, 380, 24, "#FFFFFF", 1); at(268, 346, 46, "#EEF3FF", .8, .3); at(978, 290, 58, "#FF3420", .95, .55); at(966, 286, 30, "#FF6A50", .8, .3); at(735, 246, 92, "#FFC27A", .42, .7); }
}
