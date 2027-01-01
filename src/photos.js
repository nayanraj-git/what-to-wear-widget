// ---- the photos: packed into this file, so that nothing has to be downloaded.
// Each piece is an outline and a small photo (8x8 cosine blocks, range coded). tools/pack.py makes them.
const zig = Array.from({ length: 64 }, (_, i) => i).sort((a, b) => (a >> 3) + (a & 7) - (b >> 3) - (b & 7) || (((a >> 3) + (a & 7)) % 2 ? a - b : (a & 7) - (b & 7)));
const cosines = n => Float32Array.from({ length: 8 * n }, (_, i) => Math.sqrt((i >= n ? 2 : 1) / 8) * Math.cos((2 * (i % n) + 1) * floor(i / n) * Math.PI / 2 / n));
const opened = {};
// Opens one photo. A tap may start cold on a phone, so this is made to be quick: flat arrays, no work on zeros,
// and with `n` = 4 only half the size is worked out, which is all that a small piece can show.
function open(k, n) {
  if (opened[k + n]) return opened[k + n];
  const [q, qc, text] = PACK[k], B = new Uint8Array(text.length * .8125 | 0), odds = new Uint16Array(5001).fill(2048), seen = new Uint8Array(5001), COS = cosines(n); let at = 4, code = 0, rng = 0xFFFFFFFF;
  // two letters hold 13 bits
  const letter = i => { const c = text.charCodeAt(i); return c - (c > 92 ? 36 : 35); };
  for (let i = 0, o = 0, v = 0, n = 0; i < text.length; i += 2) { v = (v << 13 | letter(i) * 91 + letter(i + 1)) & 0xFFFFF; n += 13; while (n > 7) B[o++] = v >> (n -= 8); }
  for (let i = 0; i < 4; i++) code = code * 256 + B[i];
  const bit = c => {
    let s = odds[c], b = 0; const m = (rng >>> 12) * s, u = seen[c], r = u > 14 ? 5 : u > 4 ? 4 : u < 2 ? 2 : 3; if (u < 15) seen[c] = u + 1;
    if (code >= m) { b = 1; code -= m; rng -= m; s -= s >> r; if (s < 40) s = 40; } else { rng = m; s += (4096 - s) >> r; if (s > 4056) s = 4056; }
    odds[c] = s; while (rng < 16777216) { rng *= 256; code = code * 256 + (B[at++] || 0); } return b;
  };
  const num = c => { let n = 0, v = 1; while (n < 24 && bit(c + (n < 11 ? n : 11))) n++; for (let i = n - 1; i >= 0; i--) v = v * 2 + bit(c + (i === n - 1 ? 12 + (n < 8 ? n : 8) : 30)); return v - 1; }, sgn = c => { const v = num(c); return v & 1 ? (v + 1) / 2 : -v / 2; };
  const w = num(300), h = num(300), shapes = Array.from({ length: num(320) }, () => { let x = 0, y = 0; return Array.from({ length: num(340) }, () => [x += sgn(400), y += sgn(440)]); });
  const plane = (w, h, q, c, slope, n, COS) => {
    const W = ceil(w / 8), H = ceil(h / 8), S = W * n, out = new Float32Array(S * H * n), dc = new Int32Array((W + 1) * (H + 1)), nz = new Int32Array((W + 1) * (H + 1)), f = new Float32Array(64), t = new Float32Array(8);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = (y + 1) * (W + 1) + x + 1, l = o - 1, u = o - W - 1, pred = x && y ? floor((dc[l] + dc[u]) / 2) : x ? dc[l] : dc[u], to = y * n * S + x * n;
      if (!bit(c + (x && nz[l] >= 0 ? 1 : 0))) { dc[o] = pred; nz[o] = -1; continue; }
      dc[o] = pred + sgn(c + 10); let i = 1, z = 0, prev = 0, rows = 1; const sum = (nz[l] > 0 ? nz[l] : 0) + (nz[u] > 0 ? nz[u] : 0), near = sum < 7 ? 0 : sum < 14 ? 1 : 2;
      while (i < 64) { const b = i < 7 ? i : i < 12 ? 7 : i < 20 ? 8 : i < 34 ? 9 : 10; if (!z && bit(c + 60 + b * 3 + near)) break;
        if (bit(c + 100 + b * 3 + prev)) { const a = num(prev ? c + 190 : c + 150) + 1, g = zig[i], r = g >> 3; f[g] = (bit(5000) ? -a : a) * q * (1 + slope * (r + (g & 7))); rows |= 1 << r; prev = a > 1 ? 2 : 1; z = 0; nz[o]++; } else { prev = 0; z = 1; } i++; }
      const flat = dc[o] * q / 8; if (!nz[o]) { for (let a = 0; a < n; a++) out.fill(flat, to + a * S, to + a * S + n); continue; }
      f[0] = 0; for (let a = 0; a < n; a++) out.fill(flat, to + a * S, to + a * S + n);
      for (let r = 0; r < n; r++) { if (!(rows >> r & 1)) continue; t.fill(0); for (let s = 0; s < n; s++) { const v = f[r * 8 + s]; if (v) for (let m = 0; m < n; m++) t[m] += v * COS[s * n + m]; }
        for (let a = 0; a < n; a++) { const v = COS[r * n + a], p = to + a * S; for (let m = 0; m < n; m++) out[p + m] += v * t[m]; } }
      f.fill(0);
    } return { out, S, w: ceil(w * n / 8), h: ceil(h * n / 8) }; };
  const cw = (w + 3) >> 2, ch = (h + 3) >> 2, C8 = n < 8 ? cosines(8) : COS;
  return opened[k + n] = { w, h, shapes, Y: plane(w, h, q, 1000, .16, n, COS), U: plane(cw, ch, qc, 2000, .2, 8, C8), V: plane(cw, ch, qc, 2000, .2, 8, C8) };
}
const HEX = Array.from({ length: 256 }, (_, n) => (n + 256).toString(16).slice(1));
// Paints one piece into the box x, y, w, h. The navy trench and the dark aviator are the photo of the other color, recolored:
// g is 0 on the leather and 1 on the pale collar.
function paint(c, k, x, y, w, h, shadow = true) {
  const navy = k === "trenchnavy", dark = k === "aviator", big = max(w, h), small = big < 62, half = (small && (isCoat(k) || ["sweater", "hoodie", "tee"].includes(k))) || (k === "car" && w < 130), P = open(navy ? "trench" : dark ? "aviator2" : k, half ? 4 : 8), { Y, U, V } = P, soft = big > 92, fine = soft ? 1.12 : 1.34, near = small ? 5 : soft ? 3.6 : 2.8,  nw = min(Y.w, ceil(w * fine)), nh = min(Y.h, ceil(h * fine)), sx = w / nw, sy = h / nh, line = new Path2D();
  let X = 0, Z = 0; for (const s of P.shapes) for (const [a, b] of s) { X = max(X, a); Z = max(Z, b); }
  for (const s of P.shapes) { s.forEach(([a, b], i) => { const [m, n] = s[(i + 1) % s.length], ax = x + a / X * w, ay = y + b / Z * h, bx = x + m / X * w, by = y + n / Z * h; if (!i) line.moveTo((ax + bx) / 2, (ay + by) / 2); else line.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2); }); const [a, b] = s[0], [m, n] = s[1]; line.quadraticCurveTo(x + a / X * w, y + b / Z * h, x + (a + m) / 2 / X * w, y + (b + n) / 2 / Z * h); line.closePath(); }
  // The colors are stored at a quarter of the size: one row of them is blended for each strip, not one point at a time.
  const row = (M, j, to) => { const v = max(0, min(M.h - 1, (j - 1.5) / 4)), b = v | 0, q = v - b, o = b * M.S, p = min(b + 1, M.h - 1) * M.S, m = M.out; for (let i = 0; i < M.w; i++) to[i] = m[o + i] * (1 - q) + m[p + i] * q; to[M.w] = to[M.w - 1]; };
  const F = () => new Float32Array(nw), RU = new Float32Array(U.w + 1), RV = new Float32Array(V.w + 1), at = new Uint16Array(nw), left = new Uint16Array(nw), part = F(), L = F(), scale = half ? 2 : 1, dots = new Uint16Array(nw);
  for (let i = 0; i < nw; i++) { at[i] = (i + .5) * Y.w / nw; const u = max(0, min(U.w - 1, (at[i] * scale - 1.5) / 4)); left[i] = u; part[i] = u - left[i]; }
  // its shadow is the outline laid down five times, each a little lower. A real blur would be worked out again in every frame of a fade or a swipe.
  if (shadow && !small) { c.save(); c.fillStyle = "rgba(0,0,0,.055)"; for (let i = 0; i < 5; i++) { c.translate(0, big * .008); c.fill(line, "evenodd"); } c.restore(); }
  c.save(); c.clip(line, "evenodd"); const m = c.getTransform(), hex = v => HEX[v < 0 ? 0 : v > 255 ? 255 : v + .5 | 0];
  const strips = () => {
    for (let n = 0, e = 1; n < nh; n = e, e++) { const j = (n + .5) * Y.h / nh | 0, o = j * Y.S;
      // rows that look alike are painted as one strip: iOS keeps every strip, and draws it again in each frame that moves
      for (; e < nh && e - n < 5; e++) { const p = ((e + .5) * Y.h / nh | 0) * Y.S; let same = true; for (let i = 0; i < nw && same; i += 2) { const v = Y.out[p + at[i]] - Y.out[o + at[i]]; same = v < near && v > -near; } if (!same) break; }
      const top = y + n * sy - (n ? 0 : 2), tall = sy * (e - n + .6) + (n ? 0 : 2); if (!navy) { row(U, j * scale, RU); row(V, j * scale, RV); }
      // Only light decides which points are needed: one between two others goes where the straight line says the same. Color is worked out for the rest.
      for (let i = 0; i < nw; i++) L[i] = Y.out[o + at[i]];
      let d = 0, last = 0; dots[d++] = 0; for (let i = 2; i < nw; i++) { const v = L[last] + (L[i] - L[last]) * (i - 1 - last) / (i - last) - L[i - 1]; if (i - last > 15 || v > near || v < -near) dots[d++] = last = i - 1; } dots[d++] = nw - 1;
      // iOS takes few color stops in one gradient, so a long row is painted in parts
      for (let a = 0; a < d - 1; a += 40) { const e = min(a + 40, d - 1), A = x + (dots[a] + .5) * sx, W = (dots[e] - dots[a]) * sx, g = c.createLinearGradient(A, 0, A + W, 0); for (let q = a; q <= e; q++) { const i = dots[q]; let l = L[i] + 128, u, v; if (navy) { u = l * .095 + 2; v = l * -.057; l = l * .42 - 3; } else { const f = left[i], z = part[i]; u = RU[f] + (RU[f + 1] - RU[f]) * z; v = RV[f] + (RV[f + 1] - RV[f]) * z; if (dark && l < 160) { const g = l < 125 ? 0 : (l - 125) / 35; l *= .64 + .36 * g; u = u * g - 4 * (1 - g); v = v * g + 5.5 * (1 - g); } }
          const r = l + v / .713, b = l + u / .564; g.addColorStop(min(1, (i - dots[a]) * sx / W), "#" + hex(r) + hex((l - .299 * r - .114 * b) / .587) + hex(b)); } c.fillStyle = g; const l = a ? A : x - 2; c.fillRect(l, top, (e === d - 1 ? x + w + 2 : A + W + .3) - l, tall); }
    }
  };
  // a small piece needs no softening: its strips are finer than the eye
  if (!soft) strips(); else c.layer({ filter: "blur(" + (sy * .42 * Math.hypot(m.c, m.d)).toFixed(2) + "px)" }, strips); c.restore();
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
