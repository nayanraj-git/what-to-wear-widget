// What to Wear. One light, the person's own photos, one bar. Forecast: Open-Meteo.
// Width over height of each photo.
const { min, max, floor, round, ceil } = Math;
const RATIO = { parka: .631, puffer: .968, overcoat: .756, trench: .587, trenchnavy: .587, aviator: .887, aviator2: .88, rainshell: .689, sweater: .882, hoodie: .757, baselayer: 1.06, tee: .97, jeans: .397, shorts: 1.056, boots: 1.111, leatherboots: 1.298, rainboots: 1.25, sneakers: 1.667, umbrella: 1.158, toque: 1.068, beanie: 1.088, gloves: .93, scarf: 1.042, sunglasses: 2.381, cap: 1.31, car: 2.51 };
const NAME = { parka: "Parka", puffer: "Puffer", overcoat: "Overcoat", trench: "Trench coat", trenchnavy: "Trench coat", aviator: "Aviator", aviator2: "Aviator", rainshell: "Rain shell", sweater: "Sweater", hoodie: "Hoodie", baselayer: "Base layer", tee: "T-shirt", jeans: "Jeans", shorts: "Shorts", boots: "Snow boots", leatherboots: "Leather boots", rainboots: "Rain boots", sneakers: "Sneakers", umbrella: "Umbrella", toque: "Toque", beanie: "Beanie", gloves: "Gloves", scarf: "Scarf", sunglasses: "Sunglasses", cap: "Cap", car: "Drive" };
const COATS = ["parka", "puffer", "overcoat", "trench", "trenchnavy", "aviator", "aviator2", "rainshell"];
const ORDER = [...COATS, "sweater", "hoodie", "baselayer", "tee", "jeans", "shorts", "boots", "leatherboots", "rainboots", "sneakers", "umbrella", "toque", "beanie", "gloves", "scarf", "sunglasses", "cap"];
const low = k => (k === "tee" ? "T-shirt" : NAME[k].toLowerCase()), isCoat = k => COATS.includes(k), isInner = k => ["sweater", "hoodie", "baselayer", "tee", "jeans", "shorts"].includes(k), isShoe = k => /boots|sneakers/.test(k);

// Each kind of day has a ladder of outfits, light to warm. One tap is one rung, and one rung changes one piece.
// at: the starting rung when driving, when walking. Below a wind chill of -10 no rung drops the toque, gloves or scarf.
// The base layer comes by itself at a wind chill of -20, on foot at -15, and else with the last tap on Too cold.
// Shoes are not on the ladder. They follow the ground: snow boots need snow, freezing rain or a wind chill of -10,
// rain boots need real rain, leather boots are for drizzle, flurries and dry cold.
// A toque becomes a light beanie above -8. A trench becomes the rain shell in warm or heavy rain, and on foot.
const LADDER = {
  cold: { at: [1, 1], keep: "jeans toque gloves scarf", r: ["parka sweater", "parka sweater baselayer", "parka sweater baselayer tee"] },
  snow: { at: [1, 1], keep: "jeans toque gloves scarf", r: ["puffer sweater", "parka sweater", "parka sweater baselayer"] },
  ice: { at: [1, 1], keep: "jeans toque gloves", r: ["puffer tee", "puffer sweater", "puffer sweater scarf", "parka sweater scarf", "parka sweater scarf baselayer"] },
  bright: { at: [1, 3], keep: "jeans toque gloves", r: ["aviator tee", "aviator sweater", "aviator sweater scarf", "puffer sweater scarf", "parka sweater scarf", "parka sweater scarf baselayer"] },
  rain: { at: [1, 1], keep: "jeans umbrella", r: ["trench tee", "trench sweater", "trench sweater scarf", "trench sweater scarf toque", "trench sweater scarf toque gloves"] },
  warmrain: { at: [1, 1], keep: "umbrella", r: ["tee shorts", "tee jeans", "trench tee jeans", "trench hoodie jeans"] },
  cool: { at: [1, 2], keep: "jeans", r: ["sweater", "aviator sweater", "overcoat sweater", "overcoat sweater scarf", "overcoat sweater scarf toque", "overcoat sweater scarf toque gloves"] },
  fall: { at: [2, 3], keep: "jeans", r: ["tee", "sweater", "trench sweater", "trench sweater scarf", "overcoat sweater scarf", "overcoat sweater scarf toque", "overcoat sweater scarf toque gloves"] },
  sun: { at: [2, 3], keep: "", r: ["tee shorts", "tee jeans", "hoodie jeans", "aviator hoodie jeans", "aviator sweater jeans", "overcoat sweater jeans scarf"] },
  heat: { at: [0, 0], keep: "", r: ["tee shorts", "tee jeans", "hoodie jeans"] },
};

const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([key, s]) => [key, s.default]));
const kindOf = c => ([56, 57, 66, 67].includes(c) ? "ice" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "snow" : (c >= 51 && c <= 65) || (c >= 80 && c <= 82) || c >= 95 ? "rain" : c === 45 || c === 48 ? "fog" : "");
const hourName = (ctx, h) => (ctx.units.hours === 24 ? String(h % 24).padStart(2, "0") + ":00" : (h % 12 || 12) + (h % 24 < 12 ? " AM" : " PM"));
// Environment Canada's wind chill (0 °C or below) and humidex. Both are written without a degree sign.
const feelOf = (t, wind, dew) => {
  if (t <= 0) return [wind >= 5 ? 13.12 + .6215 * t - 11.37 * wind ** .16 + .3965 * t * wind ** .16 : t + (-1.59 + .1345 * t) / 5 * wind, 1];
  if (t >= 20 && dew > 10) { const h = t + .5555 * (6.11 * Math.exp(5417.753 * (1 / 273.16 - 1 / (273.15 + dew))) - 10); if (h > t + 1) return [h, 1]; }
  return [t, 0];
};
const show = (ctx, v, bare) => { const x = round(ctx.units.temperature === "fahrenheit" ? v * 1.8 + 32 : v); return String(x).replace("-", "−") + (bare && ctx.units.temperature !== "fahrenheit" ? "" : "°"); };

function facts(ctx) {
  const s = ctx.state, mode = settingsOf(ctx).option, drive = !/walking/.test(mode), only = /^Wear/.test(mode) ? "wear" : /^Week/.test(mode) ? "week" : /^Today/.test(mode) ? "day" : /^Drive|My car/.test(mode) ? "car" : "", face = ctx.now - (s.touched || 0) < 9e5 ? s.face : "";
  if (!s.at || !Array.isArray(s.t) || s.t.length < 24) return { blank: true, shown: only || "wear", alone: only, part: "night", title: s.missing ? "City not found" : "What to wear", falling: "" };
  const local = ctx.now / 36e5 + s.off / 3600, t0 = round((s.t0 + s.off) / 3600), today = floor(local / 24), hour = floor(local - today * 24), eve = hour >= 20;
  const cell = h => { const i = h - t0; return i >= 0 && i < s.t.length ? { t: s.t[i], f: s.f[i], bare: s.b[i], c: s.c[i], uv: s.uv[i], p: s.p[i], sf: s.sf?.[i] ?? (kindOf(s.c[i]) === "snow" ? .5 : 0), sd: s.sd?.[i] ?? 0 } : null; };
  const day = (today + (eve ? 1 : 0)) * 24, all = Array.from({ length: 14 }, (_, i) => ({ h: 7 + i, ...(cell(day + 7 + i) ?? {}) })).filter(x => typeof x.t === "number");
  const now = eve ? cell(day + 8) : cell(today * 24 + hour), rest = all.filter(x => eve || x.h >= min(hour, 17));
  if (!now || !rest.length) return { blank: true, shown: only || "wear", alone: only, part: "night", title: "What to wear", falling: "" };
  const lo = min(...rest.map(x => x.f)), hi = max(...rest.map(x => x.f)), wetOf = x => (kindOf(x.c) && (kindOf(x.c) === "fog" || x.p >= 35 || (!eve && x.h === hour)) ? kindOf(x.c) : "");
  const kinds = rest.map(wetOf), any = k => kinds.includes(k), clear = rest.filter(x => x.c <= 2).length * 2 > rest.length, uv = max(...rest.map(x => x.uv));
  // snow that counts: 1 cm from 8 hours back to 8 PM, or 5 cm lying. Flurries that leave nothing do not.
  let cm = 0; for (let h = (eve ? 7 : hour) - 8; h < 21; h++) { const x = cell(day + h); if (x && (x.p >= 35 || (!eve && h <= hour))) cm += x.sf; }
  const snowy = cm >= 1, boots = snowy || any("ice") || lo <= -10 || max(...rest.map(x => x.sd)) >= .05;
  // the outfit
  const key = lo <= (drive ? -20 : -15) ? "cold" : lo <= -10 || (snowy && lo <= -6) ? "snow" : snowy || any("ice") || (any("rain") && lo <= 0) ? "ice" : lo <= -2 ? "bright" : any("rain") ? (lo >= 15 ? "warmrain" : "rain") : lo >= 18 && hi >= 25 ? "heat" : lo >= 10 ? "sun" : lo >= 4 && clear ? "fall" : "cool";
  const rain = c => rest.some(x => wetOf(x) === "rain" && c.includes(x.c)), shell = lo >= 15 || !drive || rain([63, 65, 81, 82, 95, 96, 99]), swap = t => t.replace("toque", lo > -8 ? "beanie" : "toque").replace("trench", shell ? "rainshell" : "trench");
  const L = { ...LADDER[key], r: LADDER[key].r.map(swap), keep: swap(LADDER[key].keep) }, at = L.at[drive ? 0 : 1] - (key !== "sun" || hi < 21 ? 0 : hi < 26 ? 1 : 2), down = min(3, at), up = min(3, L.r.length - 1 - at), n = max(-down, min(up, s.tune || 0));
  const diff = (a, b) => { const A = L.r[at + a].split(" "), B = L.r[at + b].split(" "), plus = B.filter(k => !A.includes(k)), minus = A.filter(k => !B.includes(k)); return plus.length ? [plus[0], minus.length ? "instead" : "added"] : [minus[0], "off"]; };
  let worn = (L.r[at + n] + " " + L.keep + " " + (boots ? "boots" : lo < 15 && rain([61, 63, 65, 80, 81, 82, 95, 96, 99]) ? "rainboots" : (any("rain") && lo < 15) || any("snow") || lo <= 2 ? "leatherboots" : "sneakers")).split(" ").filter(Boolean); if (any("rain") && !worn.includes("umbrella")) worn.push("umbrella"); const glare = clear && (uv >= 3 || (lo <= 0 && uv >= 1)); if (glare && !any("rain")) worn.push("sunglasses"); if (uv >= 3 && lo >= 8 && !any("rain")) worn.push("cap");
  const base = worn.find(isCoat); let coat = base;
  if (coat && (today + (eve ? 1 : 0)) % 2) coat = { trench: "trenchnavy", aviator: "aviator2" }[coat] ?? coat; // the other color every second day
  worn = worn.map(k => (k === base ? coat : k)).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const did = n > 0 ? diff(n - 1, n) : n < 0 ? diff(n + 1, n) : null; if (did && did[0] === base) did[0] = coat;
  const big = coat ?? (["sweater", "hoodie"].find(k => worn.includes(k)) ?? "tee"), shoe = worn.find(isShoe), rank = ["umbrella", "baselayer", "toque", "beanie", "cap", "gloves", "sunglasses", "scarf", "sweater", "hoodie", "tee", "jeans", "shorts"];
  let side = [shoe, ...rank.filter(k => k !== big && worn.includes(k))].slice(0, 4); if (did && did[1] !== "off" && did[0] !== big && !side.includes(did[0])) side[side.length - 1] = did[0];
  // what it is doing now, and until when
  const nowKind = eve ? "" : wetOf({ ...now, h: hour }), word = { ice: "Freezing rain", snow: "Snow", rain: "Rain", fog: "Fog" };
  let line, soon = "", untilH = 0;
  if (eve) { const k = ["ice", "snow", "rain", "fog"].find(any); line = (k ? word[k] : lo <= -20 ? "Bitter cold" : hi >= 30 ? "Hot" : clear ? "Clear" : "Dry") + " tomorrow"; }
  else if (nowKind) { untilH = hour + 1; while (untilH < 24 && kindOf(cell(today * 24 + untilH)?.c) === nowKind) untilH++; line = word[nowKind] + (untilH < 24 ? " until " + hourName(ctx, untilH) : (hour < 16 ? " all day" : " all evening")); }
  else { const x = rest.find(r => r.h > hour && wetOf(r) && wetOf(r) !== "fog"); if (x) { soon = wetOf(x); line = word[soon] + " from " + hourName(ctx, x.h); } else line = lo <= -20 ? "Bitter wind" : lo <= -10 ? "Very cold" : hi >= 30 ? "Hot and humid" : lo <= 0 ? (clear ? "Cold and sunny" : "Cold and grey") : hi >= 14 ? (clear ? "Clear and mild" : "Mild and cloudy") : clear ? "Cool and clear" : "Cool and cloudy"; }
  // the light
  const sun = s.sun.find(p => floor((p[0] + s.off) / 86400) === today) ?? [0, 0], up_ = (sun[0] + s.off) / 3600 - today * 24, dn = (sun[1] + s.off) / 3600 - today * 24, x = local - today * 24;
  const part = x < up_ - .5 || x > dn + .8 ? "night" : x < 11.5 ? "morning" : x > dn - 1.8 ? "evening" : "afternoon";
  const coldest = rest.reduce((p, r) => (r.f < p.f ? r : p)), warmest = rest.reduce((p, r) => (r.f > p.f ? r : p)), when = r => (!eve && r.h === hour ? "now" : "at " + hourName(ctx, r.h));
  const alert = eve ? "Ready for " + hourName(ctx, 8) : lo <= -28 ? "Cover all skin" : any("ice") ? "Black ice risk" : snowy ? (drive && s.cleared !== today ? "Clear the car" : "Slippery steps") : nowKind === "rain" ? "Umbrella now" : soon === "rain" ? "Umbrella later" : nowKind === "fog" ? (drive ? "Low beams on" : "Stay visible") : uv >= 3 ? "Wear sunscreen" : glare ? "Bring sunglasses" : min(...rest.map(r => r.t)) <= 3 && drive ? "Watch for ice" : "Up to " + show(ctx, warmest.f, warmest.bare);
  const wet = nowKind === "rain" || nowKind === "ice", icy = any("ice") || (min(...rest.map(r => r.t)) <= 0 && max(...all.map(r => r.t)) >= -6 && any("rain"));
  const road = eve ? ["Tomorrow's drive", snowy ? "Allow 10 minutes to clear the car" : icy ? "Black ice possible, so leave early" : any("rain") ? "Wet roads, so lights on" : lo <= -20 ? "Snow brush, flashlight, first aid kit" : "Roads look clear"]
    : snowy && s.cleared !== today ? ["Clear all the snow first", "Hood, roof, windows and lights"] : snowy ? ["All clear, take it slow", "Leave more room to stop"] : icy ? ["Black ice possible", "Clear all the glass, then go slowly"] : wet ? ["Leave more room", "Wet roads, so lights on"] : nowKind === "fog" ? ["Low beams, slow down", "Fog until " + hourName(ctx, untilH)] : soon === "rain" ? ["Dry roads for now", line] : lo <= -20 ? ["Winter kit in the car", "Snow brush, flashlight, first aid kit"] : now.t <= 3 ? ["Watch for ice", "Bridges and shade freeze first"] : hi >= 28 ? ["The car heats up fast", "Never leave kids or pets inside"] : glare ? ["Good driving day", "Keep your sunglasses within reach"] : ["Good driving day", "Roads look clear"];
  // The drive comes forward by itself on a morning with snow or ice, and at the hours when it is often unfolded. Tapped away, it stays away for the day.
  const weekend = n => (n + 4) % 7 % 6 === 0, usual = new Set((s.drives ?? []).filter(([a, b]) => today - a < 29 && weekend(a) === weekend(today) && (b === hour || b === hour + 1)).map(p => p[0])).size > 1;
  const lead = !eve && s.quiet !== today && (usual || (hour > 4 && hour < 10 && (icy || (snowy && s.cleared !== today)))), view = only || (ctx.family === "small" && face === "week" ? "" : face) || (lead ? "car" : "wear"), car = view === "car";
  const dark = part === "night" || part === "evening" || nowKind !== "";
  const old = ctx.now - s.at > 3 * 36e5;
  const kind = ["snow", "ice", "rain", "fog"].find(any);
  // the whole day, midnight to midnight, and how likely it is to be wet
  const full = s.t.slice(max(0, day - t0), day - t0 + 24), pop = kind && kind !== "fog" ? round(max(...rest.filter(x => wetOf(x)).map(x => x.p)) / 5) * 5 : 0;
  return { atHour: h => { const x = cell(day + h); return x && { ...x, rain: wetOf({ ...x, h }) === "rain", kind: wetOf({ ...x, h }), night: h < up_ || h > dn }; }, full, pop, now: now.t, high: max(...full), low: min(...full), sky: kind ? [word[kind], "cloud-" + (kind === "ice" ? "rain" : kind)] : clear ? (rest.filter(x => x.c === 2).length * 2 > rest.length ? ["Partly cloudy", "cloud-sun"] : ["Clear", "sun"]) : ["Cloudy", "cloud"], car, shown: view, alone: only, unfolded: s.more === view && ctx.now - (s.touched || 0) < 9e5, lead, face, drive, eve, hour, part, falling: nowKind, line: old ? "As of " + hourName(ctx, floor((s.at / 36e5 + s.off / 3600) % 24)) : line, two: lo <= -28 ? "Cover all skin" : NAME[big] + " and " + low(worn.includes("umbrella") ? "umbrella" : worn.includes("baselayer") ? "baselayer" : coat ? shoe : worn.find(k => k === "jeans" || k === "shorts")), big, side, coat, worn, did, n, up, down, next: { up: n < up && diff(n, n + 1), down: n > -down && diff(n, n - 1) }, lo,
    temp: show(ctx, now.t), feel: show(ctx, now.f, now.bare), at: (max(7, min(20.9, x)) - 7) / 14, hours: all.map(r => ({ h: r.h, f: r.f })), alert, road, snowy, canClear: !eve && snowy && s.cleared !== today, pic: !eve && snowy && s.cleared !== today ? "car-snow" : dark ? "car-lights" : "car-day",
    cold: "Coldest " + show(ctx, coldest.f, coldest.bare) + " " + when(coldest), warm: "Warmest " + show(ctx, warmest.f, warmest.bare) + " " + when(warmest), range: (now.f - min(...all.map(r => r.f))) / (max(...all.map(r => r.f)) - min(...all.map(r => r.f)) || 1), today };
}

// ---- the sky: a soft mesh of six colors, left and right, from top to bottom, by the time of day and by what the day brings.
// It is the widget's own background, so iOS can take it away on a clear or tinted Home Screen.
const SKY = { night: "0A1028 101A3C 15214A 1E2C60 263A70 33437E", morning: "234A8C 2F5596 4F5C98 6E6296 8A6484 9C6A70", afternoon: "15468F 1A519B 1F589F 2662A4 2B659F 32699B", evening: "222C62 33346E 533F74 6E4870 8C5060 9E5A4C", dull: "37465B 43536A 48586E 526379 526276 5B6B80", dark: "10151F 181F2D 1E2737 273144 2E394D 3A465C", rain: "243145 2E3D53 34445B 3E4F67 465870 50637B", snow: "3E5270 4A5F7E 4F6482 596D89 54677F 5A6C83" };
const skyOf = d => { const clear = d.blank || (!d.falling && /sun/.test(d.sky[1])); return d.part === "night" ? (clear ? "night" : "dark") : d.falling === "snow" ? "snow" : d.falling === "rain" || d.falling === "ice" ? "rain" : clear ? d.part : "dull"; };
// What is in it, very quiet: stars on a clear night, a little sun at the corner by day, and else a few long soft clouds.
function scene(c, w, h, sky) {
  const glow = (x, y, rx, ry, color, a) => { c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); [1, .72, .36, .1, 0].forEach((v, i) => g.addColorStop(i / 4, "rgba(" + color + "," + (a * v).toFixed(3) + ")")); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); };
  if (sky === "night") for (let i = 0; i < w * h / 1500; i++) { const q = (i * .618034) % 1, r = (i * .754878) % 1; c.fillStyle = "rgba(255,255,255," + (.12 + .5 * ((i * .37) % 1) * (1 - r)).toFixed(2) + ")"; c.beginPath(); c.arc(q * w, r * h * .8, .45 + (i * .29) % .6, 0, 7); c.fill(); }
  else if (sky === "morning" || sky === "evening") glow(sky === "morning" ? w * .1 : w * .9, h * 1.05, w * .7, h * .6, "255,176,120", .26);
  else if (sky === "afternoon") glow(w, 0, w * .55, w * .4, "255,244,214", .17);
  else for (const [x, y, s, a] of [[.1, .05, .5, .1], [.62, .2, .6, .12], [.95, .02, .4, .1], [.3, .62, .6, .07], [.9, .7, .5, .07]]) glow(x * w, y * h, s * w, s * w * .24, sky === "dark" ? "150,170,205" : "235,242,252", a);
}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, p) => { const A = rgb(a), B = rgb(b); return "#" + A.map((v, i) => round(v * p + B[i] * (1 - p)).toString(16).padStart(2, "0")).join(""); }, fade = (h, a) => "rgba(" + rgb(h).join(",") + "," + max(0, min(1, a)).toFixed(3) + ")";
// ---- parts
const WHITE = "#FFFFFF", SOFT = "#FFFFFFDB";
const HEAT = [[-35, "#8E8BFF"], [-15, "#6BA2FF"], [0, "#5FD0F5"], [10, "#66DDA8"], [20, "#FFD35C"], [30, "#FF9440"], [42, "#FF4B3A"]];
const heat = v => { const x = max(-35, min(42, v)), i = max(1, HEAT.findIndex(p => p[0] >= x)), [a, A] = HEAT[i - 1], [b, B] = HEAT[i]; return mix(B, A, (x - a) / (b - a)); };
const T = (text, x, y, width, font, o = {}) => Text(String(text), { font, color: WHITE, lineLimit: 1, minScale: .75, width, frameAlign: "leading", offset: { x, y }, ...o });
const QUIET = { weight: "medium", color: SOFT };
const right = { frameAlign: "trailing", textAlign: "trailing" };
// A photo stands with its middle at x, y, in a frame with room for its shadow.
const PAD = 12;
// Motion: one curve for everything that a tap changes, so that all of it starts and lands together. It is the spring of iOS itself
// with no bounce. Nothing flies or changes its size: what is new fades in where it belongs, and only the light in the tabs glides.
const EASE = { curve: "smooth", duration: .24 }, FADE = { transition: "opacity", animation: EASE };
const photo = (k, x, y, w, h, tag = "") => { const H = min(h, w / RATIO[k]), W = H * RATIO[k], pad = min(PAD, ceil(max(W, H) * .09) + 1), fw = ceil(W) + pad * 2, fh = ceil(H) + pad * 2;
  return Canvas({ key: "p-" + k + fw + "x" + fh, id: "p-" + k + tag, label: NAME[k], width: fw, height: fh, margin: -pad, offset: { x: x - fw / 2 + pad, y: y - fh / 2 + pad }, ...FADE }, c => paint(c, k, pad, pad, W, H)); };

// Too cold and Too warm: a ring with one part for each tap that is left.
function dial(d, which, x, y, size) {
  const cold = which === "cold", n = cold ? d.n : -d.n, max = cold ? d.up : d.down, can = cold ? d.next.up : d.next.down, lit = n > 0, ink = WHITE, o = { width: size - 4, height: size - 4, rotation: -90 }, at = { x: x + 2, y: y + 2 };
  return [
    Array.from({ length: max }, (_, i) => [Circle({ ...o, trim: [(i + .06) / max, (i + .94) / max], lineWidth: 2.5, color: "#FFFFFF47", offset: at }), Circle({ ...o, id: which + i, trim: [(i + .06) / max, (i + .94) / max], lineWidth: 2.8, color: ink, opacity: i < n ? 1 : 0, offset: at, animation: EASE })]),
    ZStack({ width: size - 13, height: size - 13, offset: { x: x + 6.5, y: y + 6.5 }, opacity: can || lit ? 1 : .45, animation: EASE }, Icon(cold ? "snowflake" : "sun", { font: size * .46, weight: "semibold", color: WHITE })),
  ];
}
// One material for every button: clear glass with the light on its upper edge. `lit` is its color, `v` how much of it shows.
// A touch glows. At rest it cannot be seen, clear color one time and no opacity the next. On the way both are half there.
const flash = (width, height, on) => RoundedRectangle({ radius: 20, width, height, fill: on ? WHITE : "#FFFFFF00", opacity: on ? 0 : 1, animation: FLOW });
const glass = (width, height, radius, lit, v = 0, id) => [RoundedRectangle({ radius, width, height, fill: "#00000038" }), lit ? RoundedRectangle({ id, radius, width, height, fill: lit, opacity: v, animation: EASE }) : null];
// Two real buttons. What a finger lands on is inside the button, so iOS dims it at once.
function bar(ctx, d, x, y, w, h, large) {
  const gap = 8, kw = (w - gap) / 2, wide = kw > 120, low = !wide && h < 50;
  return ["cold", "warm"].map((which, i) => { const cold = !i, can = cold ? d.next.up : d.next.down, v = max(0, cold ? d.n / (d.up || 1) : -d.n / (d.down || 1)), kx = x + i * (kw + gap), s = wide ? 32 : 28, word = cold ? "Too cold" : "Too warm", o = { weight: "semibold", color: can || v ? WHITE : "#FFFFFFB3" }, mid = { frameAlign: "center", textAlign: "center" };
    return press(kx, y, kw, h, word, cold ? "warmer" : "lighter", [
      glass(kw, h, 20, cold ? "#2F7BF0" : "#E07A1F", v ? .45 + .45 * v : 0, "wash" + i), flash(kw, h, ctx.state.spark >> i & 1),
      low && !large ? T(word, 4, 0, kw - 8, 13, { ...o, ...mid, height: h }) : dial(d, which, wide ? 7 : (kw - s) / 2, wide || large || low ? (h - s) / 2 : 5, s),
      wide ? T(word, 47, 0, kw - 51, large ? 22 : 15, { ...o, height: h, minScale: .7 }) : low || large ? null : T(word, 2, 34, kw - 4, kw < 80 ? 11 : 12, { ...o, ...mid })], true); });
}
// Wear, Week and Drive, always in the same place. The chosen sign grows a little, and nothing else in the bar moves.
const TABS = [["wear", "coat-hanger", "Wear", "Wear, selected"], ["week", "calendar-dots", "Week", "Week, selected"], ["car", "car-profile", "Drive", "Drive, selected"]];
// The light behind the chosen tab runs over like a drop of water. An iPhone plays every part of a widget with one timing, so the
// stretch is in the shape itself. Under one full pill lie eight more, each drawn at one end of a long empty frame. With each tap the
// frame gets up to 3 times smaller and its scale as much larger, or back. That looks the same at rest, but on the way the two together are
// a third larger, which moves the pills at the right ends ahead and those at the left ends back: one long drop.
const FLOW = { curve: "smooth", duration: .5 };
const DROPS = [4, 3, 2, 1, 0, -1, -2, -3, -4].map(i => { const k = i < 0 ? -51 : 51, r = 3 ** (max(i, -i) / 4), more = 4 * r / (1 + r) ** 2, w = 42 * more, h = 38 * more, W = 102 + w, a = k > 0 ? 1 - w / W : 0, q = h / 2 / W; return { k, r, W, h, d: [["M", a + q, 0], ["A", a + w / W - q, .5, .5, -90, 90], ["A", a + q, .5, .5, 90, 270], ["Z"]] }; });
const tabs = (d, x, y, flip, color = mix(WHITE, mix("#000000", "#" + SKY[skyOf(d)].split(" ")[4], .22), .24), at = 24 + 45 * TABS.findIndex(a => a[0] === d.shown)) => [ZStack({ align: "topLeading", width: 138, height: 44, offset: { x, y } }, glass(138, 44, 22), DROPS.map(({ k, r, W, h, d: path }, i) => { const s = flip ? r : 1; return Path({ id: "drop" + i, d: path, width: W / s, height: h / s, scale: s, fill: color, offset: { x: at - k - W / s / 2, y: 22 - h / s / 2 }, animation: FLOW }); })),
  TABS.map(([k, icon, name, chosen], i) => press(x + 1.5 + i * 45, y, 45, 44, k === d.shown ? chosen : name, k === "car" ? "drive" : k, Icon(icon, { font: 22, style: k === d.shown ? "fill" : "regular", color: WHITE, width: 45, height: 44, scale: k === d.shown ? 1.06 : .94, opacity: k === d.shown ? 1 : .82, animation: FLOW }), true, "capsule"))];
// The hours still to come, with a dot for now, then the pieces that have their own hours.
function dayLine(d, x, y, w) {
  const n = d.hours.length, dot = d.eve ? null : d.at * w;
  return [T(d.cold, x, y, w / 2 - 2, 13, { weight: "medium" }), T(d.warm, x + w / 2 + 2, y, w / 2 - 2, 13, { weight: "medium", ...right }),
    Capsule({ width: w, height: 4, offset: { x, y: y + 20 }, fill: { linear: d.hours.map(r => heat(r.f)), from: "leading", to: "trailing" } }),
    dot ? [Capsule({ width: max(4, dot), height: 4, offset: { x, y: y + 20 }, fill: "#07080CB8" }), Circle({ fill: "#0A0C12", width: 14, height: 14, offset: { x: x + dot - 7, y: y + 15 } }), Circle({ id: "dot", fill: WHITE, width: 10, height: 10, offset: { x: x + dot - 5, y: y + 17 } })] : null];
}
// Snow or rain falls for a moment after each tap, and then hangs still.
function falling(d, w, h, tick, x0 = 0, y0 = 0) {
  if (d.falling !== "snow" && d.falling !== "rain" && d.falling !== "ice") return null; const snow = d.falling === "snow";
  return Array.from({ length: w > 200 ? 13 : 7 }, (_, i) => { const r = (i * .618) % 1, q = (i * .377) % 1, go = (snow ? 46 : 120) + q * 50, y = (r * h + tick * go), lap = floor(y / h), s = 1.6 + q * 2.4;
    return (snow ? Circle : Capsule)({ id: "f" + i + "-" + lap, fill: snow ? "#FFFFFF" : "#BFDCFF", opacity: snow ? .28 + q * .5 : .3, width: snow ? s : 1, height: snow ? s : 9 + q * 9, rotation: snow ? 0 : 8, offset: { x: ((q * 7.3 + i * .137) % 1) * (w - 14) + (snow ? Math.sin(i + tick) * 4 : 0) + 7 + x0, y: y0 + y % h }, transition: "opacity", animation: { curve: snow ? "smooth" : "easeOut", duration: snow ? 1.9 : .9 } }); });
}

function clothes(d, x, y, w, h) { // the whole outfit: the coat at the left, all the rest on a grid beside it. Never more than 8 pieces.
  const all = ORDER.filter(k => d.worn.includes(k)), rest = all.filter(k => k !== d.big && !["jeans", "tee"].slice(0, max(0, all.length - 8)).includes(k)), n = rest.length, tall = h > 140, cols = tall ? (n > 4 ? 3 : 2) : n > 6 ? 4 : n > 4 ? 3 : 2, rows = ceil(n / cols), a = w * (tall ? .48 : .4), cw = (w - a - 4) / cols, rh = h / rows;
  return [photo(d.big, x + a / 2, y + h / 2, a - 4, h * .97), rest.map((k, i) => { const row = floor(i / cols), left = row === rows - 1 ? cols * rows - n : 0; return photo(k, x + a + 4 + cw * (i % cols + .5 + left / 2), y + rh * (row + .5), cw - 5, min(rh - 7, 96), "-" + n); })];
}
// One level, no back and no X. H is the height of the content: in a tab it ends over the bar, in a stack it is the whole widget.
// A tap on the content shows more of the same: the names of the clothes, or the weather for the drive. It never opens an app.
const more = (d, W, h, kids) => press(8, 8, W - 16, h - 8, d.unfolded ? "Show less" : "Show more", "more", kids);
function wearView(ctx, d, W, H) {
  const small = W < 200, tall = H > 250, note = d.msg ? d.msg : d.fresh && d.did ? NAME[d.did[0]].replace(/ (coat|boots)$/, "") + " " + d.did[1].replace(/added|instead/, "on") : "";
  // what the last tap did stands for a moment where the outfit is named
  const say = (x, y, w, size) => { const t = ORDER.filter(k => d.worn.includes(k)).map((k, i) => (i ? low(k) : NAME[k])).join(", ");
    return d.unfolded && !note ? Text(t, { font: 13, weight: "semibold", color: WHITE, lineLimit: small ? 5 : tall ? 4 : 3, minScale: .7, width: small ? W - 30 : tall ? W - 136 : w, frameAlign: "leading", offset: { x, y: small ? y : tall ? 14 : y - 18 } })
      : T(note || (small ? NAME[d.big] : d.two), x, y, w, size, { id: "say", weight: "bold", color: note ? (ctx.state.way > 0 ? "#B9DCFF" : "#FFD9AE") : WHITE, animation: EASE }); };
  const temp = (x, y, w, o) => T(d.temp, x, y, w, 34, { weight: "light", contentTransition: "numericText", ...o }), feels = (d.eve ? "Tomorrow " : "Feels like ") + d.feel;
  if (small) return more(d, W, H, [d.unfolded && !note ? null : photo(d.big, W - 35, 50, 46, 76), d.unfolded && !note ? say(15, 13, 80, 13) : [temp(14, 11, 74), T(feels, 15, 51, 80, 13, QUIET), say(15, 69, 80, 13)]]);
  if (!tall) { const x = 180; return more(d, W, H, [temp(17, 11, 80), d.eve ? null : T("H:" + show(ctx, d.high) + "  L:" + show(ctx, d.low), 28 + d.temp.length * 19, 30, 150 - d.temp.length * 19, 13, QUIET), d.unfolded && !note ? null : T(feels, 18, 51, x - 26, 13, QUIET), say(18, 70, x - 26, 15), clothes(d, x, 9, W - x - 9, H - 12)]); }
  const xl = H > 420, line = H - 36, stage = xl ? line - 112 : line - 8, top = 76;
  return more(d, W, H, [d.unfolded && !note ? null : T(d.line, 18, 17, W - 122, 17, QUIET), say(18, 39, W - 122, 17), T(d.temp, W - 112, 10, 94, 44, { weight: "light", ...right, contentTransition: "numericText" }), d.unfolded && !note ? null : T(feels, W - 122, 61, 104, 13, { ...QUIET, ...right }),
    clothes(d, 14, top, W - 28, stage - top), xl ? curve(d.hours.filter((_, i) => i % 3 === 0).map(r => r.f), 18, stage + 16, W - 36, 72) : null, dayLine(d, 18, line, W - 36)]);
}
// The day as one soft line, in the colors of its temperatures
function curve(v, x, y, w, h) {
  const lo = min(...v), span = max(4, max(...v) - lo), X = i => (i + .5) / v.length, at = i => 1 - (v[i] - lo) / span;
  return [Path({ d: v.map((_, i) => i ? ["C", X(i - .5), at(i - 1), X(i - .5), at(i), X(i), at(i)] : ["M", X(0), at(0)]), width: w, height: h, offset: { x, y }, stroke: { linear: v.map(heat), from: "leading", to: "trailing" }, lineWidth: 3, lineCap: "round", label: "Temperature through the day" }),
    v.length < 9 ? v.map((_, i) => Circle({ id: "point" + i, width: 7, height: 7, fill: WHITE, offset: { x: x + X(i) * w - 3.5, y: y + at(i) * h - 3.5 }, animation: EASE })) : null];
}
// A button with its picture and words inside. They keep the widget's own coordinates, or with `own` those of the button.
// The press highlight of iOS follows the button's frame, so the button and its label are both cut to a round shape:
// 20 is the widget's corner of 28 less the 8 points to its edge. `cut` is a radius or "capsule".
const press = (x, y, width, height, label, action, kids, own, cut = 20) => { const shape = cut === "capsule" ? { clip: "capsule" } : { cornerRadius: cut };
  return Button({ action, label, width, height, ...shape, offset: { x, y } }, ZStack({ align: "topLeading", frameAlign: "topLeading", width, height, ...shape }, Rectangle({ fill: "clear", width, height }), ZStack({ align: "topLeading", frameAlign: "topLeading", width, height, offset: own ? { x: 0, y: 0 } : { x: -x, y: -y } }, kids))); };
function weekDays(ctx, d, count) { // the days to come, each with its main piece. Each day is worked out like today, from the evening before.
  const s = ctx.state, zero = d.today + (d.eve ? 1 : 0);
  return Array.from({ length: count }, (_, k) => { const f = k ? facts({ ...ctx, now: (zero + k) * 864e5 - s.off * 1e3 - 72e5 }) : d;
    return { f, lo: f.low, hi: f.high, name: k || d.eve ? "SunMonTueWedThuFriSat".substr((zero + k + 4) % 7 * 3, 3) : "Today" }; }).filter(x => !x.f.blank && x.f.full.length > 20);
}
function weekView(ctx, d, W, H) {
  const tall = H > 250, days = weekDays(ctx, d, W < 200 ? 3 : tall ? 7 : 5), lo = min(...days.map(x => x.lo)), hi = max(...days.map(x => x.hi)), n = days.length, mids = { frameAlign: "center", textAlign: "center" }, cw = (W - 20) / n, rh = min(64, (H - 22) / n), full = H > 140;
  const icon = (f, x, y, w, h, font = 18) => Icon(f.sky[1], { font, style: "fill", color: f.sky[1] === "sun" ? "#FFD35C" : WHITE, width: w, height: h, offset: { x, y }, label: f.sky[0] }), wet = (f, x, y, w) => f.pop ? T(f.pop + "%", x, y, w, 12, { weight: "semibold", color: "#C4E7FF", ...mids }) : null;
  return more(d, W, H, ctx.largeText ? days.slice(0, tall ? 7 : full ? 3 : 2).map((x, i) => T(x.name + "  " + show(ctx, x.hi) + "  " + NAME[x.f.big], 18, 14 + i * 40, W - 36, 22, { weight: "bold" }))
    : days.map((x, i) => { const y = 14 + i * rh, X = 10 + i * cw, span = hi - lo || 1, name = (x, y, w, o) => T(NAME[days[i].f.big], x, y, w, tall ? 13 : 11, { ...QUIET, ...o }); return tall
      ? [T(x.name, 18, y, 44, 15, { weight: "semibold", height: rh }), i ? Rectangle({ width: W - 36, height: .5, fill: "#FFFFFF2E", offset: { x: 18, y } }) : null, icon(x.f, 65, y, 26, x.f.pop ? rh - 12 : rh), wet(x.f, 60, y + rh - 17, 36), photo(x.f.big, 117, y + rh / 2, 36, rh - 8, i), name(141, y, 64, { height: rh }), T(show(ctx, x.lo), 204, y, 32, 15, { ...QUIET, height: rh, ...right }),
        Capsule({ width: W - 296, height: 4, fill: "#00000038", offset: { x: 242, y: y + rh / 2 - 2 } }), Capsule({ width: max(6, (x.hi - x.lo) / span * (W - 296)), height: 4, fill: { linear: [heat(x.lo), heat(x.hi)], from: "leading", to: "trailing" }, offset: { x: 242 + (x.lo - lo) / span * (W - 296), y: y + rh / 2 - 2 } }), !i && !d.eve ? [["#10131A", 10], [WHITE, 7]].map(([fill, z]) => Circle({ width: z, height: z, fill, offset: { x: 242 + (d.now - lo) / span * (W - 296) - z / 2, y: y + (rh - z) / 2 } })) : null, T(show(ctx, x.hi), W - 48, y, 32, 15, { weight: "semibold", height: rh })]
      : [T(x.name, X, full ? 14 : 13, cw, 13, { weight: "semibold", ...mids }), icon(x.f, X, full ? 34 : 31, cw, full ? 20 : 18), full ? wet(x.f, X, 53, cw) : null, photo(x.f.big, X + cw / 2, W < 200 ? 92.5 : full ? 97 : 66, cw - 10, W < 200 ? 40 : full ? 48 : 25, i),
        d.unfolded ? name(X + 1, full ? 130 : 84, cw - 2, { ...mids, minScale: .6, lineLimit: 1 }) : W < 200 ? [T(show(ctx, x.hi), X, 118, cw, 13, { weight: "bold", ...mids }), T(show(ctx, x.lo), X, 134, cw, 13, { color: SOFT, ...mids })] : [T(show(ctx, x.hi), X, full ? 130 : 84, cw / 2 - 1, 13, { weight: "bold", ...right }), T(show(ctx, x.lo), X + cw / 2 + 3, full ? 130 : 84, cw / 2 - 4, 13, { color: SOFT })]]; }));
}
// Today: five points from now on, and under each the pieces that are needed only for a part of the day. Nothing is shown here that
// the outfit does not have, but for an umbrella late in the evening. Worked out hour by hour: a piece goes on at its own "feels like"
// value and comes off only 3 degrees over it, so that one mild hour changes nothing.
function plan(d, count) {
  const from = d.eve ? 8 : d.hour < 6 ? 7 : d.hour, step = max(1, round((20 - from) / (count - 1))), hours = [], warm = 3 * max(0, d.n);
  for (let h = from; h < from + count * step; h++) { const x = d.atHour(h); if (!x) break; hours.push({ ...x, h }); }
  const parts = ["umbrella", d.coat, "toque", "beanie", "gloves", "scarf", "sunglasses", "cap"].filter(k => k && (d.worn.includes(k) || k === "umbrella")).map(k => { let on = false;
    return { k, on: hours.map((x, i) => { const top = (k === "scarf" ? -10 : k === d.coat ? 10 : -2) + warm;
      return on = k === "umbrella" ? x.rain || (on && hours.slice(i, i + 3).some(y => y.rain)) : k === "cap" || k === "sunglasses" ? x.uv >= (k === "cap" || d.lo > 0 ? 3 : 1) : x.f <= top || (on && x.f <= top + 3) || (k === d.coat && !!x.kind); }) }; }).filter(p => p.on.includes(true) && p.on.includes(false));
  const turns = []; hours.forEach((x, i) => { if (i) for (const way of [true, false]) { const k = parts.filter(p => !["cap", "sunglasses"].includes(p.k) && p.on[i] === way && p.on[i - 1] !== way).map(p => p.k); if (k.length) turns.push({ h: x.h, way, k }); } });
  // at a point a thing counts if it is there at that hour, or comes and goes before the next point
  const many = ceil(hours.length / step), here = (list, a) => list[a] || (!list[a + step] && list.slice(a, a + step).some(Boolean)), rails = [];
  for (const { k, on } of parts) for (let i = 0, a = -1; i <= many; i++) { const yes = i < many && here(on, i * step); if (yes && a < 0) a = i; if (!yes && a >= 0) { const same = rails.find(g => g.a === a && g.b === i && g.k.length < 2); if (same) same.k.push(k); else rails.push({ k: [k], a, b: i }); a = -1; } }
  return { turns, rails, points: Array.from({ length: many }, (_, i) => { const a = i * step, span = hours.slice(a, a + step), wet = here(hours.map(x => x.kind), a) && ["ice", "snow", "rain", "fog"].map(k => span.find(x => x.kind === k)).find(Boolean);
    return { ...hours[a], wet, p: wet && wet.kind !== "fog" ? round(max(...span.filter(x => x.kind).map(x => x.p)) / 5) * 5 : 0 }; }) };
}
function dayView(ctx, d, W, H) {
  const small = W < 200, tall = H > 250, { turns, points, rails } = plan(d, small ? 3 : 5), cw = (W - 20) / points.length, mids = { frameAlign: "center", textAlign: "center" };
  const say = e => NAME[e.k[0]] + (e.k[1] && (e.k[0] + e.k[1]).length < 14 ? " and " + low(e.k[1]) : "") + (e.way ? " from " : " until ") + hourName(ctx, e.h), title = turns[0] ? say(turns[0]) : d.eve ? "Same outfit tomorrow" : d.hour > 16 ? "Same outfit tonight" : "Same outfit all day", value = x => show(ctx, d.unfolded ? x.t : x.f), o = { weight: "semibold", color: WHITE, frameAlign: "leading" };
  const note = d.unfolded ? "Actual" : d.pop && !tall ? d.pop + "% " + d.sky[0].split(" ").pop().toLowerCase() : d.eve && turns[0] ? "Tomorrow" : "Feels like";
  if (ctx.largeText) return more(d, W, H, [Text(title, { ...o, font: small ? 20 : 24, lineLimit: 2, minScale: .7, width: W - 32, offset: { x: 16, y: 14 } }), T((d.unfolded ? "Actual " : "Feels like ") + value(points[0]), 16, small ? 92 : 84, W - 32, small ? 20 : 24, { minScale: .6 })]);
  const y = tall ? 74 : small ? 52 : 44, top = tall ? 170 : small ? 117 : 111, h = tall ? 44 : small ? 32 : 36, rows = [];
  // a soft rail under the hours in which a piece is needed. Two that overlap need two rows, and only the large size has them.
  for (const g of rails) { const i = rows.findIndex(r => r.every(o => o.b <= g.a || o.a >= g.b)); if (i >= 0) rows[i].push(g); else if (rows.length < (tall ? 2 : 1)) rows.push([g]); }
  const all = ORDER.filter(k => d.worn.includes(k)).slice(0, small ? 4 : 8), rail = (x, y, w, list, tag, c = min(h + 4, (w - 8) / list.length), x0 = x + (w - c * list.length) / 2) => [Capsule({ id: "rail" + tag, width: w, height: h, fill: "#FFFFFF26", offset: { x, y }, animation: EASE }), list.map((k, i) => photo(k, x0 + c * (i + .5), y + h / 2, c - 5, h - 8, tag))], rest = top + rows.length * (h + 8);
  return more(d, W, H, [small ? Text(title, { ...o, font: 14, lineLimit: 2, width: W - 30, offset: { x: 15, y: 14 } }) : [T(title, 18, 15, W - 122, 17, { weight: "semibold" }), T(note, W - 102, 18, 84, 13, { weight: "medium", color: SOFT, ...right })], tall ? T(d.line, 18, 38, W - 36, 13, QUIET) : null,
    points.map((x, i) => { const at = 10 + i * cw, sky = x.wet ? "cloud-" + (x.wet.kind === "ice" ? "rain" : x.wet.kind) : x.c > 2 ? "cloud" : x.night ? "moon" : x.c === 2 ? "cloud-sun" : "sun";
      return [T(!i && !d.eve && d.hour > 5 ? "Now" : hourName(ctx, x.h), at, y, cw, 13, { ...QUIET, ...mids }), Icon(sky, { font: 20, style: "fill", color: sky === "sun" ? "#FFD35C" : WHITE, width: cw, height: 22, offset: { x: at, y: y + (tall ? 20 : 17) }, label: "Sky" }), tall && x.p ? T(x.p + "%", at, y + 43, cw, 12, { weight: "semibold", color: "#C4E7FF", ...mids }) : null, T(value(x), at, y + (tall ? points.some(x => x.p) ? 62 : 50 : 42), cw, tall ? 17 : 15, { weight: "semibold", ...mids, contentTransition: "numericText", animation: EASE })]; }),
    rows.map((row, j) => row.map(g => rail(13 + g.a * cw, top + j * (h + 8), (g.b - g.a) * cw - 6, g.k, g.k[0] + g.a))),
    tall ? clothes(d, 14, rest, W - 28, H - rest - 8) : rows.length ? null : rail(13, top, W - 26, all, "all")]);
}
function resting(ctx, W, H) { // before the first forecast: the clothes are there, with no advice yet
  const f = ctx.family; if (f === "small") return photo("parka", W - 42, H - 60, 76, 92);
  if (f === "medium") return [photo("parka", W - 122, H / 2, 92, H - 24), photo("toque", W - 38, H * .28, 56, 54), photo("boots", W - 40, H * .74, 62, 54)];
  const y = 76, h = H - y - 20, p = min(h / 3 / 1.25, 100); return [photo("parka", W * .32, y + h / 2, W * .54, min(h * .84, 300)), ["toque", "boots", "gloves"].map((k, i) => photo(k, W * .78, y + h * (i + .5) / 3, 116, p))];
}
function carView(ctx, d, W, H) { // H as above. The car stands at the right, with the advice over its hood.
  const small = W < 200, tall = H > 250, full = H > 140, h = small ? (full && !d.canClear ? 100 : 72) : tall ? 160 : full ? (d.canClear ? 132 : 150) : 107, k = h / 510, y = tall ? H * .55 - h * .86 : H - h - (small ? (d.canClear && full ? 60 : 34) : full ? 6 : 0), left = small || tall ? (W - h * 1092 / 510) / 2 : W - 10 - 1018 * k;
  const pic = Canvas({ key: d.pic + W + "x" + h, id: d.pic, label: d.pic === "car-snow" ? "Your car under snow" : d.pic === "car-lights" ? "Your car with its lights on" : "Your car", width: W, height: h, offset: { x: 0, y }, ...FADE }, c => car(c, left, k, d.pic));
  const feels = d.temp + ", feels like " + d.feel, clear = d.alone || small, wide = W - 36 - (d.canClear && clear && !small ? 98 : 0);
  const head = small ? Text(d.road[0], { font: 14, weight: "bold", color: WHITE, lineLimit: 2, width: W - 30, frameAlign: "leading", offset: { x: 15, y: 11 } }) : [T(d.road[0], 18, 14, full ? wide : 178, 17, { weight: "bold" }), T(d.unfolded && !tall ? feels : d.lead && !d.face && !d.alone ? d.two : d.road[1], 18, 37, full ? wide : 128, 13, { ...QUIET, lineLimit: full ? 1 : 2 })];
  const foot = small ? T(feels, 15, H - 30, W - 30, 13, QUIET) : tall ? [T(d.temp, 18, H - 104, 110, 44, { weight: "light" }), T("Feels like " + d.feel, W - 170, H - 78, 152, 13, { ...QUIET, ...right }), dayLine(d, 18, H - 42, W - 36)] : null;
  // a small widget has no tabs: where the car came forward by itself, a tap goes back to the clothes
  const at = (x, y, w, h, kids) => press(x, y, w, h, d.alone || !small ? (d.unfolded ? "Show less" : "Show more") : "Show the outfit", d.alone || !small ? "more" : "wear", kids);
  return [pic, small ? falling(d, W, 42, d.hour, 0, 48) : falling(d, tall || full ? W : W - 160, tall ? H - 190 : H - 60, d.hour, tall || full ? 0 : 160, tall ? 70 : 50), !d.canClear || !clear ? at(8, 8, W - 16, H - 8, [head, foot]) : small ? [at(8, 8, W - 16, H - 70, head), clearButton(10, H - 58, W - 20, 48, 15)] : [at(8, 8, W - 124, 50, head), at(8, 62, W - 16, H - 70, foot), clearButton(W - 112, 8, 102, 48, 13)]];
}
const clearButton = (x, y, w, h, font) => press(x, y, w, h, "Clear snow", "clear", [glass(w, h, h / 2), T("Clear snow", 4, 0, w - 8, font, { weight: "semibold", height: h, frameAlign: "center" })], true, "capsule");
// What stands beside the tabs: the one thing to do or to know on this screen.
function aside(ctx, d, x, y, w) {
  if (d.shown === "wear") return bar(ctx, d, x, y, w, 44, ctx.largeText);
  if (d.shown === "car" && d.canClear) return clearButton(x, y, w, 44, 15);
  const wet = d.shown === "week" && weekDays(ctx, d, 7).find(v => v.f.pop);
  // it takes a tap like the screen over it: a finger beside the tabs never opens the app
  return press(x, y, w, 44, d.unfolded ? "Show less" : "Show more", "more", ctx.largeText ? [] : [T(d.shown === "car" ? d.line : wet ? wet.f.pop + "% " + wet.f.sky[0].split(" ").pop().toLowerCase() + (wet.name === "Today" ? " today" : " on " + wet.name) : "No rain or snow ahead", 0, 0, w - 10, 13, { ...QUIET, height: 44, ...right })], true);
}
// At the largest text sizes: the same facts in large letters, with no small pieces.
function largeView(ctx, d, W, H) {
  const small = W < 200, tall = H > 250, out = d.car, o = { weight: "bold", minScale: .7 };
  return press(8, 8, W - 16, H - 8, small && out && !d.alone ? "Show the outfit" : "Show more", small && out && !d.alone ? "wear" : "more", small ? [T(d.temp, 15, 12, W - 30, 34, { weight: "medium" }), T(out ? d.road[0] : NAME[d.unfolded ? d.side[0] : d.big], 15, 56, W - 30, 22, o)]
    : [T(out ? d.road[0] : d.unfolded ? d.side.slice(0, 2).map(k => NAME[k]).join(", ") : d.two, 18, 14, W - 36, 24, o), T(out && d.unfolded ? d.road[1] : "Feels " + d.feel, 18, 48, W - 36, 24, { weight: "medium", minScale: .6 }), tall ? [T(out ? d.road[1] : d.line, 18, 82, W - 36, 24, { weight: "medium", minScale: .6 }), out ? null : photo(d.big, W / 2, 112 + (H - 116) / 2, W * .6, H - 126)] : null]);
}

//@@PHOTOS
async function getJSON(url, name) { const r = await fetch(url); if (!r.ok) throw new Error("HTTP " + r.status + " for " + name + ": " + (await r.text()).slice(0, 200)); return r.json(); }
async function findCity(typed) {
  const ask = async q => (await getJSON("https://geocoding-api.open-meteo.com/v1/search?language=en&format=json&name=" + encodeURIComponent(q), "the city lookup")).results?.[0] ?? null;
  const q = typed.trim(), hit = await ask(q), w = q.split(/\s+/); if (hit || q.includes(",") || w.length < 2) return hit;
  return (await Promise.all([1, 2].filter(n => w.length > n).map(n => ask(w.slice(0, -n).join(" ") + ", " + w.slice(-n).join(" "))))).find(Boolean) ?? null;
}

widget = {
  layout: 2,
  largeText: true,
  settings: {
    location: { title: "Location", type: "text", default: "", reload: true },
    // "All" has the three tabs. The others are one screen each, to be put in a stack and swiped
    option: { title: "Screen", type: "list", choices: ["All", "Wear", "Today", "Week", "Drive", "All, walking", "Wear, walking", "Today, walking", "Week, walking"], default: "All" },
  },
  perSettings: ["place", "missing", "t0", "off", "t", "f", "b", "c", "uv", "p", "sun", "at", "sf", "sd"],
  initialState: { tune: 0, flip: false, tap: 0, spark: 0, face: "", more: "", drives: [], quiet: 0, way: 1, touched: 0, noted: 0, msg: 0, cleared: 0, place: "", missing: false, t0: 0, off: 0, t: [], f: [], b: [], c: [], uv: [], p: [], sun: [], at: 0 },
  refreshMinutes: 30,
  async load(ctx) {
    const s = ctx.state, typed = String(settingsOf(ctx).location || "").trim(); let lat, lon, place = "";
    if (typed) {
      const hit = await findCity(typed); if (!hit) { s.missing = true; s.at = 0; s.t = []; s.place = ""; return; }
      lat = hit.latitude; lon = hit.longitude; const region = ["US", "CA", "AU"].includes(hit.country_code) ? hit.admin1 : hit.country; place = hit.name + (region && region !== hit.name ? ", " + region : "");
    } else {
      let p; try { p = await location.current({ maxAge: 900, place: true }); } catch (e) { if (!s.at) throw e; s.at = 0; s.t = []; s.place = ""; return; }
      lat = p.latitude; lon = p.longitude; place = p.place?.city || p.place?.name || "";
    }
    const j = await getJSON("https://api.open-meteo.com/v1/forecast?latitude=" + lat.toFixed(2) + "&longitude=" + lon.toFixed(2) + "&hourly=temperature_2m,dew_point_2m,wind_speed_10m,weather_code,uv_index,precipitation_probability,snowfall,snow_depth&daily=sunrise,sunset&forecast_days=8&timezone=auto&timeformat=unixtime", "the forecast"), h = j.hourly;
    if (!Array.isArray(h?.time) || !Array.isArray(h.temperature_2m)) throw new Error("The forecast had no hours");
    const end = h.temperature_2m.indexOf(null); if (end > 0) h.temperature_2m.length = end; // no guess where the forecast ends
    const v = (key, i, or) => (typeof h[key]?.[i] === "number" ? h[key][i] : or), one = x => round(x * 10) / 10;
    const feel = h.temperature_2m.map((t, i) => feelOf(t ?? 0, v("wind_speed_10m", i, 0), v("dew_point_2m", i, 0)));
    Object.assign(s, { t0: h.time[0], off: j.utc_offset_seconds || 0, place, missing: false, t: h.temperature_2m.map(t => one(t ?? 0)), f: feel.map(x => one(x[0])), b: feel.map(x => x[1]), c: h.time.map((_, i) => v("weather_code", i, 0)), uv: h.time.map((_, i) => round(v("uv_index", i, 0))), p: h.time.map((_, i) => v("precipitation_probability", i, 100)), sf: h.time.map((_, i) => v("snowfall", i, null)), sd: h.time.map((_, i) => v("snow_depth", i, null)), sun: (j.daily?.sunrise ?? []).map((r, i) => [r, j.daily.sunset[i]]), at: ctx.now });
  },
  render(ctx) {
    EASE.value = FLOW.value = ctx.state.tap || 0; // what tells iOS that something is to be animated
    const d = facts(ctx), W = ctx.width, H = ctx.height, m = ctx.state.msg; d.fresh = ctx.now - (ctx.state.noted || 0) < 3e5; if (m && d.fresh && !d.blank) d.msg = m > 0 ? "Warmest" : d.lo <= -10 ? "Keep it on" : "Lightest";
    const small = W < 200, tall = H > 250, inner = d.shown === "wear" ? H - (small ? 66 : 60) : small || d.alone ? H - 8 : H - 60;
    const sky = skyOf(d), page = (id, ...kids) => ZStack({ id: "page-" + id, align: "topLeading", frameAlign: "topLeading", width: W, height: H, ...FADE }, kids);
    return ZStack({ align: "topLeading", fullBleed: true, containerBackground: { mesh: SKY[sky].split(" ").map(x => "#" + x) }, color: WHITE },
      Canvas({ key: sky + W + "x" + H, id: "sky-" + sky, label: "The sky", ...FADE }, (c, w, h) => scene(c, w, h, sky)),
      d.blank ? [T(d.title, 18, 16, W - 36, ctx.largeText ? 24 : 17, { weight: "bold" }), T(ctx.state.missing ? "Check the spelling" : "No forecast yet", 18, ctx.largeText ? 50 : 40, W - 36, ctx.largeText ? 22 : 13, QUIET), ctx.largeText ? null : resting(ctx, W, H)]
        : [page(d.shown, d.shown === "wear" && !ctx.largeText ? falling(d, W * (tall ? 1 : .42), tall ? 120 : 84, d.hour, tall ? 0 : W * .57, tall ? 84 : 8) : null, d.shown === "day" ? dayView(ctx, d, W, inner) : ctx.largeText && d.shown !== "week" ? largeView(ctx, d, W, inner) : d.shown === "week" ? weekView(ctx, d, W, inner) : d.car ? carView(ctx, d, W, inner) : wearView(ctx, d, W, inner)),
          small || d.alone ? (d.shown === "wear" ? bar(ctx, d, 8, H - (small ? 62 : 52), W - 16, small ? 54 : 44, ctx.largeText) : null) : [tabs(d, 8, H - 52, ctx.state.flip), page("aside-" + d.shown, aside(ctx, d, 154, H - 52, W - 162))]]);
  },
  // Right after a tap nothing else is made ready: each version more would be drawn while the person waits. What the tap did stays
  // named for 5 minutes. The next load, within the half hour, makes the hours to come.
  timeline(ctx) { const h = floor(ctx.now / 36e5), s = ctx.state, ago = ctx.now - (s.touched || 0);
    return ago < 6e4 ? [] : [1, 2, 3, 4, 5].map(n => ({ at: (h + n) * 36e5, state: { msg: 0, face: "", more: "" } })); },
  leftOut: { small: ["week", "drive"] }, // a small widget shows the clothes. As "Week" or "Drive" it shows that alone
  actions: {
    async wear(ctx) { const d = facts(ctx); if (d.lead) ctx.state.quiet = d.today; go(ctx, "wear"); },
    async week(ctx) { go(ctx, "week"); },
    async drive(ctx) { const s = ctx.state, d = facts(ctx); go(ctx, "car"); if (!d.blank) s.drives = [...(s.drives ?? []), [d.today, d.hour]].slice(-16); },
    async more(ctx) { const s = ctx.state, d = facts(ctx); if (!d.alone && !d.blank) s.face = d.shown; s.more = d.unfolded ? "" : d.shown; s.touched = ctx.now; s.tap = -~s.tap; },
    async warmer(ctx) { step(ctx, 1); },
    async lighter(ctx) { step(ctx, -1); },
    async clear(ctx) { ctx.state.cleared = facts(ctx).today ?? 0; go(ctx, "car"); },
  },
  relevantNow: ctx => { const d = facts(ctx); return d.lead === true && (!d.alone || d.car); }, // a Smart Stack may then bring the widget to the top
  lockScreen: {
    // the coat, inside today's range from coldest to warmest, with the value for now
    circular: ctx => { const d = facts(ctx); if (d.blank) return Icon("coat-hanger", { font: 26, label: "What to wear" }); const arc = { width: 51, height: 51, rotation: 135, lineWidth: 4, offset: { x: 2.2, y: 2.2 }, lineCap: "round" };
      return ZStack({ align: "topLeading", width: 58, height: 58 }, Circle({ ...arc, trim: [0, .75], opacity: .3 }), Circle({ ...arc, trim: [0, max(.02, min(1, d.range)) * .75] }), glyph(d.big, 27, { offset: { x: 15.5, y: 9 } }), Text(d.feel, { font: 14, weight: "bold", lineLimit: 1, minScale: .6, width: 28, frameAlign: "center", offset: { x: 15, y: 38 } })); },
    rectangular: ctx => { const d = facts(ctx); if (d.blank) return HStack({ spacing: 8, maxWidth: "infinity", frameAlign: "leading" }, Icon("coat-hanger", { font: 26, label: "What to wear" }), Text(d.title, { font: 15, weight: "semibold", lineLimit: 1 }));
      const small = d.side.filter(k => !isInner(k)).concat(d.side.filter(isInner)).slice(0, 4);
      return HStack({ spacing: 7, maxWidth: "infinity", frameAlign: "leading" }, glyph(d.big, 54, { width: 44 }), VStack({ align: "leading", spacing: 2 }, Text("Feels like " + d.feel, { font: 15, weight: "semibold", lineLimit: 1, minScale: .8 }), HStack({ spacing: 4 }, small.map(k => glyph(k, 20))), Text(d.alert, { font: 13, lineLimit: 1, minScale: .8 }))); },
    inline: ctx => { const d = facts(ctx); return Text(d.blank ? d.title : d.eve ? "Tomorrow: " + low(d.big) : NAME[d.big] + ", feels " + d.feel); },
  },
};
const go = (ctx, face) => Object.assign(ctx.state, { face, more: "", msg: 0, touched: ctx.now, tap: -~ctx.state.tap, flip: !!ctx.state.flip === (face === (ctx.state.face || "wear")) });
function step(ctx, by) { const d = facts(ctx), s = ctx.state; s.way = by; s.tap = -~s.tap; s.spark ^= by > 0 ? 1 : 2; s.more = 0; s.touched = s.noted = ctx.now; if (d.blank) return; if (by > 0 ? d.next.up : d.next.down) { s.tune = d.n + by; s.msg = 0; } else s.msg = by; }

// ---- one-color icons for the Lock Screen: each is cut from its photo by tools/glyphs.py. Two letters are one point on a grid of 90.
//@@CUTS
const spots = [...Array(92).keys()].map(n => String.fromCharCode(n + 35)).filter(c => c !== "\\" && c !== "`"), cuts = {};
const outline = k => cuts[k] ??= CUTS[k].split(" ").flatMap(r => [...Array.from({ length: r.length / 2 }, (_, i) => [i ? "L" : "M", spots.indexOf(r[i * 2]) / (spots.length - 1), spots.indexOf(r[i * 2 + 1]) / (spots.length - 1)]), ["Z"]]);
const twin = k => ({ trenchnavy: "trench", aviator2: "aviator", rainshell: "parka", hoodie: "sweater", baselayer: "sweater", leatherboots: "rainboots", beanie: "toque" })[k] ?? k;
const glyph = (k, size, o = {}) => Path({ d: outline(twin(k)), width: size, height: size, label: NAME[k], ...o });
