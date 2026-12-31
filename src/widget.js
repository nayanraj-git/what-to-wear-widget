// What to Wear. One light, the person's own photos, one bar. Forecast: Open-Meteo.
// Width over height of each photo.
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
const show = (ctx, v, bare) => { const x = Math.round(ctx.units.temperature === "fahrenheit" ? v * 1.8 + 32 : v); return String(x).replace("-", "−") + (bare && ctx.units.temperature !== "fahrenheit" ? "" : "°"); };

function facts(ctx) {
  const s = ctx.state, mode = settingsOf(ctx).option, drive = mode !== "Outfit for walking", mine = mode === "My car", face = ctx.now - (s.touched || 0) < 9e5 ? s.face : "";
  if (!s.at || !Array.isArray(s.t) || s.t.length < 24) return { none: true, car: mine, part: "night", hue: "fog", title: s.missing ? "City not found" : "What to wear", falling: "" };
  const local = ctx.now / 36e5 + s.off / 3600, t0 = Math.round((s.t0 + s.off) / 3600), today = Math.floor(local / 24), hour = Math.floor(local - today * 24), eve = hour >= 20;
  const cell = h => { const i = h - t0; return i >= 0 && i < s.t.length ? { t: s.t[i], f: s.f[i], bare: s.b[i], c: s.c[i], uv: s.uv[i], p: s.p[i], sf: s.sf?.[i] ?? (kindOf(s.c[i]) === "snow" ? .5 : 0), sd: s.sd?.[i] ?? 0 } : null; };
  const day = (today + (eve ? 1 : 0)) * 24, all = Array.from({ length: 14 }, (_, i) => ({ h: 7 + i, ...(cell(day + 7 + i) ?? {}) })).filter(x => typeof x.t === "number");
  const now = eve ? cell(day + 8) : cell(today * 24 + hour), rest = all.filter(x => eve || x.h >= Math.min(hour, 17));
  if (!now || !rest.length) return { none: true, car: mine, part: "night", hue: "fog", title: "What to wear", falling: "" };
  const lo = Math.min(...rest.map(x => x.f)), hi = Math.max(...rest.map(x => x.f)), wetOf = x => (kindOf(x.c) && (kindOf(x.c) === "fog" || x.p >= 35 || (!eve && x.h === hour)) ? kindOf(x.c) : "");
  const kinds = rest.map(wetOf), any = k => kinds.includes(k), clear = rest.filter(x => x.c <= 2).length * 2 > rest.length, uv = Math.max(...rest.map(x => x.uv));
  // snow that counts: 1 cm from 8 hours back to 8 PM, or 5 cm lying. Flurries that leave nothing do not.
  let cm = 0; for (let h = (eve ? 7 : hour) - 8; h < 21; h++) { const x = cell(day + h); if (x && (x.p >= 35 || (!eve && h <= hour))) cm += x.sf; }
  const snowy = cm >= 1, boots = snowy || any("ice") || lo <= -10 || Math.max(...rest.map(x => x.sd)) >= .05;
  // the outfit
  const key = lo <= (drive ? -20 : -15) ? "cold" : lo <= -10 || (snowy && lo <= -6) ? "snow" : snowy || any("ice") || (any("rain") && lo <= 0) ? "ice" : lo <= -2 ? "bright" : any("rain") ? (lo >= 15 ? "warmrain" : "rain") : lo >= 18 && hi >= 25 ? "heat" : lo >= 10 ? "sun" : lo >= 4 && clear ? "fall" : "cool";
  const rain = c => rest.some(x => wetOf(x) === "rain" && c.includes(x.c)), shell = lo >= 15 || !drive || rain([63, 65, 81, 82, 95, 96, 99]), swap = t => t.replace("toque", lo > -8 ? "beanie" : "toque").replace("trench", shell ? "rainshell" : "trench");
  const L = { ...LADDER[key], r: LADDER[key].r.map(swap), keep: swap(LADDER[key].keep) }, at = L.at[drive ? 0 : 1] - (key !== "sun" || hi < 21 ? 0 : hi < 26 ? 1 : 2), down = Math.min(3, at), up = Math.min(3, L.r.length - 1 - at), n = Math.max(-down, Math.min(up, s.tune || 0));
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
  else if (nowKind) { untilH = hour + 1; while (untilH < 24 && kindOf(cell(today * 24 + untilH)?.c) === nowKind) untilH++; line = word[nowKind] + (untilH < 24 ? " until " + hourName(ctx, untilH) : " all evening"); }
  else { const x = rest.find(r => r.h > hour && wetOf(r) && wetOf(r) !== "fog"); if (x) { soon = wetOf(x); line = word[soon] + " from " + hourName(ctx, x.h); } else line = lo <= -20 ? "Bitter wind" : lo <= -10 ? "Very cold" : hi >= 30 ? "Hot and humid" : lo <= 0 ? (clear ? "Cold and sunny" : "Cold and grey") : hi >= 14 ? (clear ? "Clear and mild" : "Mild and cloudy") : clear ? "Cool and clear" : "Cool and cloudy"; }
  // the light
  const sun = s.sun.find(p => Math.floor((p[0] + s.off) / 86400) === today) ?? [0, 0], up_ = (sun[0] + s.off) / 3600 - today * 24, dn = (sun[1] + s.off) / 3600 - today * 24, x = local - today * 24;
  const part = x < up_ - .5 || x > dn + .8 ? "night" : x < 11.5 ? "morning" : x > dn - 1.8 ? "evening" : "afternoon";
  const hue = nowKind || (lo <= -20 ? "cold" : lo <= 0 ? (clear ? "bright" : "snow") : hi >= 28 ? "heat" : !clear ? (soon === "rain" ? "rain" : "fog") : key === "fall" ? "fall" : "sun");
  // pieces with their own hours
  const span = (k, test) => { const h = all.filter(test).map(r => r.h); return worn.includes(k) && h.length && h.length < 13 ? { k, a: h[0], b: h[h.length - 1] + 1 } : null; };
  const timed = [span("umbrella", r => wetOf(r) === "rain"), span("cap", r => r.uv >= 3), span("sunglasses", r => r.uv >= (lo <= 0 ? 1 : 3))].filter(Boolean).filter((v, i, a) => !(v.k === "sunglasses" && a.some(o => o.k === "cap")));
  const coldest = rest.reduce((p, r) => (r.f < p.f ? r : p)), warmest = rest.reduce((p, r) => (r.f > p.f ? r : p)), when = r => (!eve && r.h === hour ? "now" : "at " + hourName(ctx, r.h));
  const alert = eve ? "Ready for " + hourName(ctx, 8) : lo <= -28 ? "Cover all skin" : any("ice") ? "Black ice risk" : snowy ? (drive && s.cleared !== today ? "Clear the car" : "Slippery steps") : nowKind === "rain" ? "Umbrella now" : soon === "rain" ? "Umbrella later" : nowKind === "fog" ? (drive ? "Low beams on" : "Stay visible") : uv >= 3 ? "Wear sunscreen" : glare ? "Bring sunglasses" : Math.min(...rest.map(r => r.t)) <= 3 && drive ? "Watch for ice" : "Up to " + show(ctx, warmest.f, warmest.bare);
  const wet = nowKind === "rain" || nowKind === "ice", icy = any("ice") || (Math.min(...rest.map(r => r.t)) <= 0 && Math.max(...all.map(r => r.t)) >= -6 && any("rain"));
  const road = eve ? ["Tomorrow's drive", snowy ? "Allow 10 minutes to clear the car" : icy ? "Black ice possible, so leave early" : any("rain") ? "Wet roads, so lights on" : lo <= -20 ? "Snow brush, flashlight, first aid kit" : "Roads look clear"]
    : snowy && s.cleared !== today ? ["Clear all the snow first", "Hood, roof, windows and lights"] : snowy ? ["All clear, take it slow", "Leave more room to stop"] : icy ? ["Black ice possible", "Clear all the glass, then go slowly"] : wet ? ["Leave more room", "Wet roads, so lights on"] : nowKind === "fog" ? ["Low beams, slow down", "Fog until " + hourName(ctx, untilH)] : soon === "rain" ? ["Dry roads for now", line] : lo <= -20 ? ["Winter kit in the car", "Snow brush, flashlight, first aid kit"] : now.t <= 3 ? ["Watch for ice", "Bridges and shade freeze first"] : hi >= 28 ? ["The car heats up fast", "Never leave kids or pets inside"] : glare ? ["Good driving day", "Keep your sunglasses within reach"] : ["Good driving day", "Roads look clear"];
  // The drive comes forward by itself on a morning with snow or ice, and at the hours when it is often opened. Tapped away, it stays away for the day.
  const weekend = n => (n + 4) % 7 % 6 === 0, usual = new Set((s.drives ?? []).filter(([a, b]) => today - a < 29 && weekend(a) === weekend(today) && (b === hour || b === hour + 1)).map(p => p[0])).size > 1;
  const lead = !mine && !eve && s.quiet !== today && (usual || (hour > 4 && hour < 10 && (icy || (snowy && s.cleared !== today)))), car = face === "car" || (face !== "all" && lead) || mine;
  const dark = part === "night" || part === "evening" || nowKind !== "";
  const old = ctx.now - s.at > 3 * 36e5;
  const kind = ["snow", "ice", "rain", "fog"].find(any);
  // the whole day, midnight to midnight, and how likely it is to be wet
  const full = s.t.slice(Math.max(0, day - t0), day - t0 + 24), pop = kind && kind !== "fog" ? Math.round(Math.max(...rest.filter(x => wetOf(x)).map(x => x.p)) / 5) * 5 : 0;
  return { full, pop, now: now.t, high: Math.max(...full), low: Math.min(...full), sky: kind ? [word[kind], "cloud-" + (kind === "ice" ? "rain" : kind)] : clear ? (rest.filter(x => x.c === 2).length * 2 > rest.length ? ["Partly cloudy", "cloud-sun"] : ["Clear", "sun"]) : ["Cloudy", "cloud"], car, mine, lead, face, drive, eve, hour, part, hue, falling: nowKind, line: old ? "As of " + hourName(ctx, Math.floor((s.at / 36e5 + s.off / 3600) % 24)) : line, two: lo <= -28 ? "Cover all skin" : NAME[big] + " and " + low(worn.includes("umbrella") ? "umbrella" : worn.includes("baselayer") ? "baselayer" : coat ? shoe : worn.find(k => k === "jeans" || k === "shorts")), big, side, coat, worn, did, n, up, down, next: { up: n < up && diff(n, n + 1), down: n > -down && diff(n, n - 1) }, lo,
    temp: show(ctx, now.t), feel: show(ctx, now.f, now.bare), at: (Math.max(7, Math.min(20.9, x)) - 7) / 14, hours: all.map(r => ({ h: r.h, f: r.f })), timed, alert, road, snowy, canClear: !eve && snowy && s.cleared !== today, pic: !eve && snowy && s.cleared !== today ? "car-snow" : dark ? "car-lights" : "car-day",
    cold: "Coldest " + show(ctx, coldest.f, coldest.bare) + " " + when(coldest), warm: "Warmest " + show(ctx, warmest.f, warmest.bare) + " " + when(warmest), range: (now.f - Math.min(...all.map(r => r.f))) / (Math.max(...all.map(r => r.f)) - Math.min(...all.map(r => r.f)) || 1), today };
}

// ---- the light: morning from the left, midday behind the clothes, evening from the right, night by a small cool moon
const GROUND = "#07090E", HUE = { cold: "#4A66FF", snow: "#86ABEA", ice: "#2FB9C4", rain: "#2B74F0", fog: "#8C98A8", bright: "#4C9BFF", sun: "#3D93E8", fall: "#E0702E", heat: "#F0482F" };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, p) => { const A = rgb(a), B = rgb(b); return "#" + A.map((v, i) => Math.round(v * p + B[i] * (1 - p)).toString(16).padStart(2, "0")).join(""); }, fade = (h, a) => "rgba(" + rgb(h).join(",") + "," + Math.max(0, Math.min(1, a)).toFixed(3) + ")";
function light(d) {
  const t = d.part, soft = d.falling !== "", h = HUE[d.hue], main = t === "night" ? mix(h, "#2A3A78", .45) : t === "evening" ? mix(h, soft ? "#7A5BD0" : "#D9468C", soft ? .66 : .38) : t === "morning" ? mix(h, "#C08CD8", soft ? .86 : .66) : h;
  return { main, warm: { morning: "#FFB27A", afternoon: "#FFE9C4", evening: "#FF7A3C", night: "#8FA4D8" }[t], core: { morning: .72, afternoon: .16, evening: .86, night: .2 }[t] * (soft ? .42 : 1), amt: { morning: .56, afternoon: .66, evening: .54, night: .32 }[t] * (d.face === "week" ? .6 : 1), base: mix(h, "#06070B", t === "night" ? .05 : .09) };
}
function glow(c, x, y, rx, ry, color, a, mid) { c.save(); c.translate(x, y); c.scale(rx, ry); const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, fade(color, a)); g.addColorStop(.25, fade(color, a * (mid ? .84 : .74))); g.addColorStop(.5, fade(color, a * (mid ? .5 : .4))); g.addColorStop(.75, fade(color, a * .14)); g.addColorStop(1, fade(color, 0)); c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore(); }
function scene(c, w, h, d) {
  const g = light(d), t = d.part, tall = h > 250;
  c.fillStyle = g.base; c.fillRect(-12, -12, w + 24, h + 24);
  if (d.car) {
    const y = h > 250 ? h * .6 : h * .74, x = w * { morning: .14, afternoon: .55, evening: .92, night: .5 }[t];
    glow(c, w * .3 + x * .4, y, w * .86, h * (tall ? .3 : .5), g.main, g.amt + .14, true); glow(c, x, y, w * .36, h * (tall ? .24 : .42), g.warm, g.core * .8);
    const f = c.createLinearGradient(0, y, 0, y + 40); f.addColorStop(0, "rgba(4,5,8,0)"); f.addColorStop(.3, "rgba(4,5,8,.72)"); f.addColorStop(1, "rgba(4,5,8,.96)"); c.fillStyle = f; c.fillRect(-12, y, w + 24, h - y + 12);
  } else if (t === "afternoon") {
    const x = tall ? w * .5 : h > w * .8 ? w * .76 : w * .78, y = tall ? h * .44 : h > w * .8 ? h * .34 : h * .48;
    glow(c, x, y + 10, w * .95, h * (tall ? .6 : .9), g.main, g.amt * .42); glow(c, x, y, w * (tall ? .56 : .32), h * (tall ? .32 : .6), g.main, g.amt + .06, true);
  } else {
    const x = w * (tall ? { morning: .16, evening: .9, night: .78 }[t] : { morning: .62, evening: .92, night: .84 }[t]), y = t === "night" ? h * .04 : h * 1.02;
    glow(c, x, y + (t === "night" ? h * .08 : -h * .04), w * (tall ? 1.2 : .8), h * (tall ? .72 : 1.15), g.main, g.amt, true); glow(c, x, y, w * (tall ? .78 : .46), h * (tall ? .23 : .42), g.warm, g.core);
  }
  // a lit edge, brightest on the side of the light
  const e = c.createLinearGradient(t === "evening" ? w : 0, t === "afternoon" || t === "night" ? 0 : h, w * .5, h * .5); e.addColorStop(0, fade(mix(g.main, "#FFFFFF", .6), .5)); e.addColorStop(1, "rgba(255,255,255,.09)"); c.strokeStyle = e; c.lineWidth = 1; c.beginPath(); c.roundRect(.5, .5, w - 1, h - 1, 23); c.stroke();
}

// ---- parts
const WHITE = "#FFFFFF", SOFT = "#FFFFFFDB", DIM = "#FFFFFF8C";
const HEAT = [[-35, "#8E8BFF"], [-15, "#6BA2FF"], [0, "#5FD0F5"], [10, "#66DDA8"], [20, "#FFD35C"], [30, "#FF9440"], [42, "#FF4B3A"]];
const heat = v => { const x = Math.max(-35, Math.min(42, v)), i = Math.max(1, HEAT.findIndex(p => p[0] >= x)), [a, A] = HEAT[i - 1], [b, B] = HEAT[i]; return mix(B, A, (x - a) / (b - a)); };
const T = (text, x, y, width, font, o = {}) => Text(String(text), { font, color: WHITE, lineLimit: 1, minScale: .75, width, frameAlign: "leading", offset: { x, y }, ...o });
const right = { frameAlign: "trailing", textAlign: "trailing" };
// A photo stands with its middle at x, y, in a frame with room for its shadow.
const PAD = 12;
// Motion: one soft spring with no bounce, a little quicker for the control under the finger. Views fade as a whole page;
// inside a page a piece keeps its id, so it glides to its new place, and what is new fades in.
const QUICK = { curve: "smooth", duration: .14 }, EASE = { curve: "smooth", duration: .25 };
const photo = (k, x, y, w, h) => { const H = Math.min(h, w / RATIO[k]), W = H * RATIO[k], pad = Math.min(PAD, Math.ceil(Math.max(W, H) * .09) + 1), fw = Math.ceil(W) + pad * 2, fh = Math.ceil(H) + pad * 2;
  return Canvas({ key: "p-" + k + fw + "x" + fh, id: "p-" + k, label: NAME[k], width: fw, height: fh, margin: -pad, offset: { x: x - fw / 2 + pad, y: y - fh / 2 + pad }, transition: "opacity", animation: EASE }, c => paint(c, k, pad, pad, W, H)); };

// Too cold and Too warm: a ring with one part for each tap that is left.
function dial(d, which, x, y, size, hits) {
  const cold = which === "cold", n = cold ? d.n : -d.n, max = cold ? d.up : d.down, can = cold ? d.next.up : d.next.down, lit = n > 0, ink = WHITE, o = { width: size - 4, height: size - 4, rotation: -90 }, at = { x: x + 2, y: y + 2 };
  return [
    Array.from({ length: max }, (_, i) => [Circle({ ...o, trim: [(i + .06) / max, (i + .94) / max], lineWidth: 2.5, color: "#FFFFFF47", offset: at }), Circle({ ...o, id: which + i, trim: [(i + .06) / max, i < n ? (i + .94) / max : (i + .0601) / max], lineWidth: 2.8, color: ink, opacity: i < n ? 1 : 0, offset: at, animation: EASE })]),
    ZStack({ width: size - 13, height: size - 13, offset: { x: x + 6.5, y: y + 6.5 }, opacity: can || lit ? 1 : .45, animation: QUICK }, Icon(cold ? "snowflake" : "sun", { font: size * .46, weight: "semibold", color: WHITE, effect: { value: hits } })),
  ];
}
// One material for every button: clear glass with the light on its upper edge. `lit` is its color, `v` how much of it shows.
const glass = (width, height, radius, lit, v = 0, id) => [RoundedRectangle({ radius, width, height, fill: { linear: ["#FFFFFF33", "#FFFFFF17"], from: "top", to: "bottom" } }), lit ? RoundedRectangle({ id, radius, width, height, fill: { linear: [lit, lit + "A6"], from: "top", to: "bottom" }, opacity: v, animation: QUICK }) : null, RoundedRectangle({ radius: radius - .5, width: width - 1, height: height - 1, offset: { x: .5, y: .5 }, stroke: { linear: ["#FFFFFF73", "#FFFFFF1A"], from: "top", to: "bottom" }, lineWidth: 1 })];
// Two real buttons. What a finger lands on is inside the button, so iOS dims it at once.
function bar(ctx, d, x, y, w, h, large) {
  const hit = ctx.state.hit ?? [0, 0], wide = w > 260, gap = 6, kw = (w - gap) / 2;
  return ["cold", "warm"].map((which, i) => { const cold = !i, can = cold ? d.next.up : d.next.down, v = Math.max(0, cold ? d.n / (d.up || 1) : -d.n / (d.down || 1)), kx = x + i * (kw + gap), s = wide || large ? (wide && large ? 38 : 42) : 28, word = cold ? "Too cold" : "Too warm", quiet = can || v ? WHITE : "#FFFFFFB3";
    return press(kx, y, kw, h, word, cold ? "warmer" : "lighter", [
      glass(kw, h, 20, cold ? "#2F7BF0" : "#E07A1F", v ? .45 + .45 * v : 0, "wash" + i),
      wide ? [dial(d, which, 7, (h - s) / 2, s, hit[i]), T(word, large ? 49 : 56, 0, kw - (large ? 53 : 62), large ? 22 : 15, { weight: "semibold", height: h, minScale: large ? 1 : .7, color: quiet })]
        : [dial(d, which, (kw - s) / 2, large ? (h - s) / 2 : 5, s, hit[i]), large ? null : T(word, 2, 34, kw - 4, kw < 80 ? 11 : 12, { weight: "semibold", color: quiet, frameAlign: "center", textAlign: "center" })]], true); });
}
// The hours still to come, with a dot for now, then the pieces that have their own hours.
function dayLine(d, x, y, w) {
  const n = d.hours.length, dot = d.eve ? null : d.at * w;
  return [T(d.cold, x, y, w / 2 - 2, 13, { weight: "medium" }), T(d.warm, x + w / 2 + 2, y, w / 2 - 2, 13, { weight: "medium", ...right }),
    Capsule({ width: w, height: 4, offset: { x, y: y + 20 }, fill: { linear: d.hours.map(r => heat(r.f)), from: "leading", to: "trailing" } }),
    dot ? [Capsule({ width: Math.max(4, dot), height: 4, offset: { x, y: y + 20 }, fill: "#07080CB8" }), Circle({ fill: "#0A0C12", width: 14, height: 14, offset: { x: x + dot - 7, y: y + 15 } }), Circle({ id: "dot", fill: WHITE, width: 10, height: 10, offset: { x: x + dot - 5, y: y + 17 } })] : null];
}
const timedLine = (ctx, d, v, x, y, w) => [T(v.k === "cap" && d.worn.includes("sunglasses") ? "Cap, sunglasses" : NAME[v.k], x, y, w / 2, 13, { weight: "medium" }), T(hourName(ctx, v.a) + " to " + hourName(ctx, v.b), x + w / 2, y, w / 2, 13, { weight: "medium", ...right }), Capsule({ width: w, height: 4, offset: { x, y: y + 20 }, fill: "#FFFFFF24" }), Capsule({ width: (v.b - v.a) / 14 * w, height: 4, offset: { x: x + (v.a - 7) / 14 * w, y: y + 20 }, fill: { linear: [mix(HUE[d.hue], "#FFFFFF", .35), mix(HUE[d.hue], "#FFFFFF", .75)], from: "leading", to: "trailing" } })];
// Snow or rain falls for a moment after each tap, and then hangs still.
function falling(d, w, h, tick, x0 = 0, y0 = 0) {
  if (d.falling !== "snow" && d.falling !== "rain" && d.falling !== "ice") return null; const snow = d.falling === "snow";
  return Array.from({ length: w > 200 ? 13 : 7 }, (_, i) => { const r = (i * .618) % 1, q = (i * .377) % 1, go = (snow ? 46 : 120) + q * 50, y = (r * h + tick * go), lap = Math.floor(y / h), s = 1.6 + q * 2.4;
    return (snow ? Circle : Capsule)({ id: "f" + i + "-" + lap, fill: snow ? "#FFFFFF" : "#BFDCFF", opacity: snow ? .28 + q * .5 : .3, width: snow ? s : 1, height: snow ? s : 9 + q * 9, rotation: snow ? 0 : 8, offset: { x: ((q * 7.3 + i * .137) % 1) * (w - 14) + (snow ? Math.sin(i + tick) * 4 : 0) + 7 + x0, y: y0 + y % h }, transition: "opacity", animation: { curve: snow ? "smooth" : "easeOut", duration: snow ? 1.9 : .9 } }); });
}

function clothes(d, x, y, w, h, names) { // the coat at the left, up to 4 pieces on a grid beside it, with their names where there is room
  const gx = x + w * .53, gw = w * .47, two = d.side.length > 2, rh = two ? (h - 22 - 8) / 2 : h - 22, cw = (gw - 8) / 2, nh = names ? 20 : 0;
  return [photo(d.big, x + w * .255, y + h * .5, w * .46, h * .94), d.side.map((k, i) => { const row = two ? Math.floor(i / 2) : 0, col = d.side.length === 3 && i === 2 ? .5 : i % 2, cx = gx + cw / 2 + col * (cw + 8), cy = y + 22 + rh / 2 + row * (rh + 8), ph = Math.min(rh - nh, k === "jeans" ? 96 : 84), tall = Math.max(...d.side.slice(row * 2, row * 2 + 2).map(p => Math.min(ph, cw / RATIO[p])));
    return [photo(k, cx, cy - nh / 2, cw, ph), names ? T(NAME[k], cx - cw / 2 - 4, cy - nh / 2 + tall / 2 + 4, cw + 8, 13, { weight: "medium", color: SOFT, frameAlign: "center", textAlign: "center" }) : null]; })];
}

function outfitView(ctx, d, W, H) {
  const f = ctx.family, open = (x, y, w, h, kids) => press(x, y, w, h, SHOW, "details", kids), note = d.msg ? d.msg : d.fresh && d.did ? NAME[d.did[0]].replace(/ (coat|boots)$/, "") + " " + d.did[1].replace(/added|instead/, "on") : "";
  // what the last tap did stands for a moment where the outfit is named
  const say = (t, x, y, w, size) => T(note || t, x, y, w, size, { id: "say", weight: "bold", color: note ? (ctx.state.way > 0 ? "#8CC4FF" : "#FFC48A") : WHITE, contentTransition: "numericText", animation: EASE });
  if (f === "small") return [open(8, 8, W - 16, H - 74, [photo(d.big, W - 35, 50, 46, 76), T(d.temp, 14, 11, 74, 34, { weight: "light", contentTransition: "numericText" }), T(d.eve ? "Tomorrow " + d.feel : "Feels like " + d.feel, 15, 51, 80, 13, { weight: "medium", color: SOFT }), say(NAME[d.big], 15, 69, 80, 13)]), bar(ctx, d, 8, H - 62, W - 16, 54)];
  if (f === "medium") {
    const x = 196, w = W - x - 8, a = d.side[1] ?? d.side[0], b = d.side[0];
    return [open(8, 8, 134, 44, [T(d.temp, 17, 11, 120, 34, { weight: "light", contentTransition: "numericText" }), d.eve ? null : [["H", d.high], ["L", d.low]].map(([k, v], i) => T(k + " " + show(ctx, v), 100, 13 + i * 16, 42, 12, { weight: "medium", color: i ? SOFT : WHITE }))]), open(8, 52, 188, H - 116, [T((d.eve ? "Tomorrow " : "Feels like ") + d.feel, 18, 53, 120, 13, { weight: "medium", color: SOFT }), say(d.two, 18, 71, 172, 15)]),
      open(200, 8, W - 208, H - 16, [photo(d.big, x + w * .355, H / 2, w * .62, H - 34), photo(d.did && d.did[1] !== "off" && d.side.includes(d.did[0]) && d.did[0] !== b ? d.did[0] : a, W - 41, H * .29, 50, 54), photo(b, W - 42, H * .72, 52, 54)]), press(146, 8, 44, 44, "Show the week", "week", [glass(44, 44, 22), Icon("calendar-dots", { font: 21, color: WHITE, width: 44, height: 44 })], true, "capsule"), bar(ctx, d, 8, H - 62, 188, 54)];
  }
  const xl = f === "extraLarge", rows = Math.min(xl ? 2 : 1, d.timed.length), foot = H - 64, line = foot - 38 - rows * 31, top = 74;
  const stage = xl ? line - 118 : line - 4;
  return [open(8, 8, W - 16, foot - 12, [clothes(d, 12, top, W - 30, stage - top, xl), T(d.line, 18, 17, W - 122, 17, { weight: "medium", color: SOFT }), say(d.two, 18, 39, W - 122, 17), T(d.temp, W - 112, 10, 94, 44, { weight: "light", ...right, contentTransition: "numericText" }), T("Feels like " + d.feel, W - 122, 61, 104, 13, { weight: "medium", color: SOFT, ...right }),
    xl ? hoursBlock(ctx, d, 18, stage + 6, W - 36, 96) : null, dayLine(d, 18, line, W - 36), d.timed.slice(0, rows).map((v, i) => timedLine(ctx, d, v, 18, line + 31 * (i + 1), W - 36))]), bar(ctx, d, 8, foot, W - 16, 56)];
}
function hoursBlock(ctx, d, x, y, w, h) { // bars for the day, the taller the warmer
  const v = d.hours.map(r => r.f), lo = Math.min(...v), hi = Math.max(...v), n = v.length, s = w / n;
  return [d.hours.map((r, i) => { const b = (h - 26) * (.34 + .66 * (r.f - lo) / (hi - lo || 1)); return RoundedRectangle({ radius: 4, fill: heat(r.f), opacity: !d.eve && r.h < d.hour ? .35 : 1, width: s - 4, height: b, offset: { x: x + i * s + 2, y: y + h - 22 - b } }); }), [7, 14, 20].map((q, i) => T(hourName(ctx, q), i === 0 ? x : i === 1 ? x + w / 2 - 30 : x + w - 60, y + h - 18, 60, 13, { weight: "medium", color: SOFT, frameAlign: ["leading", "center", "trailing"][i] }))];
}
// A button with its picture and words inside. They keep the widget's own coordinates, or with `own` those of the button.
// The press highlight of iOS follows the button's frame, so the button and its label are both cut to a round shape:
// 20 is the widget's corner of 28 less the 8 points to its edge. `cut` is a radius or "capsule".
const press = (x, y, width, height, label, action, kids, own, cut = 20) => { const shape = cut === "capsule" ? { clip: "capsule" } : { cornerRadius: cut };
  return Button({ action, label, width, height, ...shape, offset: { x, y } }, ZStack({ align: "topLeading", frameAlign: "topLeading", width, height, ...shape }, Rectangle({ fill: "clear", width, height }), ZStack({ align: "topLeading", frameAlign: "topLeading", width, height, offset: own ? { x: 0, y: 0 } : { x: -x, y: -y } }, kids))); };
const SHOW = "Show the full outfit";
function details(ctx, d, W, H) { // the full outfit, and the car as its last piece
  const small = W < 200, tall = H > 250, mid = !small && !tall, all = ORDER.filter(k => d.worn.includes(k)), worn = all.filter(k => !["jeans", "tee"].slice(0, Math.max(0, all.length - 8)).includes(k)), B = mid ? [208, H - 66, W - 216, 58] : [8, H - 66, W - 16, 58];
  const box = (x, w, label, action, kids) => press(x, B[1], w, 58, label, action, [glass(w, 58, 20), kids], true);
  const word = (t, x, y, w, o) => (ctx.largeText ? null : T(t, x, y, w, 13, { weight: "semibold", ...o })), mids = { frameAlign: "center", textAlign: "center" }, wide = small ? B[2] : mid ? 60 : 236;
  const ride = [small ? null : box(B[0], mid ? 60 : 84, "Show the week", "week", [Icon("calendar-dots", { font: 24, color: WHITE, width: mid ? 60 : 84, height: ctx.largeText ? 58 : 30, offset: { x: 0, y: ctx.largeText ? 0 : 7 } }), word("Week", 2, 36, mid ? 56 : 80, mids)]),
    box(B[0] + B[2] - wide, wide, "Show the drive", "drive", [mid ? Icon("car-profile", { font: 26, color: WHITE, width: 60, height: ctx.largeText ? 58 : 30, offset: { x: 0, y: ctx.largeText ? 0 : 7 } }) : photo("car", 50, 28, small ? 82 : 80, 42), mid ? word("Drive", 2, 36, 56, mids) : small ? word("Drive", 98, 0, 46, { font: 15, weight: "bold", height: 58 }) : [word("Drive", 98, 9, 130, { font: 17, weight: "bold" }), word(d.road[0], 98, 31, 130, { weight: "medium", color: SOFT })]])];
  const back = (up, low) => [press(8, 8, W - 16, H - (mid ? 80 : 78), "Back", "away", up), d.mine || mid ? press(8, H - (mid ? 70 : 66), mid && !d.mine ? 196 : W - 16, mid ? 62 : 58, "Back", "away", low) : null, d.mine ? null : ride];
  if (ctx.largeText) return back(Text(worn.map(k => NAME[k]).join(", "), { font: 22, weight: "bold", color: WHITE, lineLimit: small ? 3 : tall ? 9 : 3, minScale: .7, width: W - 32, frameAlign: "leading", offset: { x: 16, y: 14 } }));
  const cols = mid ? 5 : 4, rows = mid ? 2 : Math.ceil(worn.length / cols), top = small ? 33 : tall ? 46 : 33, room = (small ? 90 : tall ? H - 170 : H - 11) - top, rh = Math.min(room / rows, tall ? 104 : 60), y0 = top + (room - rh * rows) / 2, cw = (W - 24) / cols, nh = small ? 0 : 17, last = Math.floor((worn.length - 1) / cols);
  const spot = i => { const row = Math.floor(i / cols), n = row === last ? worn.length - row * cols : cols; return [12 + cw * (i % cols + .5 + (mid && row ? 0 : (cols - n) / 2)), y0 + rh * row]; };
  const piece = (k, i) => { const [x, y] = spot(i); return [photo(k, x, y + (rh - nh) / 2, cw - (small ? 4 : 8), rh - nh - (small ? 4 : 9)), nh ? T(mid && /boots$/.test(k) ? "Boots" : NAME[k], x - cw / 2, y + rh - nh - 1, cw, 13, { weight: "medium", color: SOFT, frameAlign: "center", textAlign: "center" }) : null]; }, cutAt = mid ? 5 : 99;
  return back([T(small ? "Feels like " + d.feel : d.line + ", feels like " + d.feel, small ? 15 : 18, small ? 13 : 14, W - 34, small ? 13 : 17, { weight: "bold" }),
    worn.slice(0, cutAt).map(piece), tall ? hoursBlock(ctx, d, 18, H - 164, W - 36, 88) : null],
    [worn.slice(cutAt).map((k, i) => piece(k, i + cutAt)), mid && worn.length < 6 ? [T(d.cold, 18, H - 54, 180, 13, { weight: "medium" }), T(d.warm, 18, H - 34, 180, 13, { weight: "medium", color: SOFT })] : null]);
}
function weekView(ctx, d, W, H) { // the days to come, each with its main piece. Each day is worked out like today, from the evening before.
  const s = ctx.state, tall = H > 250, zero = d.today + (d.eve ? 1 : 0);
  const days = Array.from({ length: tall ? 7 : 5 }, (_, k) => { const f = k ? facts({ ...ctx, now: (zero + k) * 864e5 - s.off * 1e3 - 72e5 }) : d;
    return { f, lo: f.low, hi: f.high, name: k || d.eve ? "SunMonTueWedThuFriSat".substr((zero + k + 4) % 7 * 3, 3) : "Today" }; }).filter(x => !x.f.none && x.f.full.length > 20);
  const lo = Math.min(...days.map(x => x.lo)), hi = Math.max(...days.map(x => x.hi)), n = days.length, mids = { frameAlign: "center", textAlign: "center" }, cw = (W - 20) / n, rh = Math.min(60, (H - 54) / n), big = ctx.largeText;
  const icon = (f, x, y, w, h) => Icon(f.sky[1], { font: 18, style: "fill", color: f.sky[1] === "sun" ? "#FFD35C" : WHITE, width: w, height: h, offset: { x, y }, label: f.sky[0] }), wet = (f, x, y, w) => f.pop ? T(f.pop + "%", x, y, w, 11, { weight: "semibold", color: "#7CC8FF", ...mids }) : null;
  return press(8, 8, W - 16, H - 16, "Back to the outfit", "outfit", [
    T(big ? "" : "The week ahead", 18, 14, W - 70, 17, { weight: "bold" }), Icon("x", { font: 15, weight: "bold", color: SOFT, width: 20, height: 20, offset: { x: W - 36, y: 13 } }),
    big ? days.slice(0, tall ? 7 : 3).map((x, i) => T(x.name + "  " + show(ctx, x.hi) + "  " + NAME[x.f.big], 18, (tall ? 44 : 14) + i * 42, W - (i ? 36 : 70), 22, { weight: "bold" }))
      : days.map((x, i) => { const y = 46 + i * rh, X = 10 + i * cw, span = hi - lo || 1; return tall
        ? [T(x.name, 18, y, 44, 15, { weight: "semibold", height: rh }), i ? Rectangle({ width: W - 36, height: .5, fill: "#FFFFFF2E", offset: { x: 18, y } }) : null, icon(x.f, 65, y, 26, x.f.pop ? rh - 12 : rh), wet(x.f, 60, y + rh - 17, 36), photo(x.f.big, 117, y + rh / 2, 36, rh - 8), T(NAME[x.f.big], 141, y, 64, 13, { weight: "medium", color: SOFT, height: rh }), T(show(ctx, x.lo), 204, y, 32, 15, { weight: "medium", color: SOFT, height: rh, ...right }),
          Capsule({ width: W - 296, height: 4, fill: "#FFFFFF24", offset: { x: 242, y: y + rh / 2 - 2 } }), Capsule({ width: Math.max(6, (x.hi - x.lo) / span * (W - 296)), height: 4, fill: { linear: [heat(x.lo), heat(x.hi)], from: "leading", to: "trailing" }, offset: { x: 242 + (x.lo - lo) / span * (W - 296), y: y + rh / 2 - 2 } }), !i && !d.eve ? [["#10131A", 10], [WHITE, 7]].map(([fill, z]) => Circle({ width: z, height: z, fill, offset: { x: 242 + (d.now - lo) / span * (W - 296) - z / 2, y: y + (rh - z) / 2 } })) : null, T(show(ctx, x.hi), W - 48, y, 32, 15, { weight: "semibold", height: rh })]
        : [T(x.name, X, 38, cw, 13, { weight: "semibold", ...mids }), icon(x.f, X, 54, cw, 20), wet(x.f, X, 72, cw), photo(x.f.big, X + cw / 2, 106, cw - 12, 32), T(show(ctx, x.hi), X, 126, cw / 2 - 1, 13, { weight: "bold", ...right }), T(show(ctx, x.lo), X + cw / 2 + 3, 126, cw / 2 - 4, 13, { color: SOFT })]; })]);
}
function resting(ctx, W, H) { // before the first forecast: the clothes are there, with no advice yet
  const f = ctx.family; if (f === "small") return photo("parka", W - 42, H - 60, 76, 92);
  if (f === "medium") return [photo("parka", W - 122, H / 2, 92, H - 24), photo("toque", W - 38, H * .28, 56, 54), photo("boots", W - 40, H * .74, 62, 54)];
  const y = 76, h = H - y - 20, p = Math.min(h / 3 / 1.25, 100); return [photo("parka", W * .32, y + h / 2, W * .54, Math.min(h * .84, 300)), ["toque", "boots", "gloves"].map((k, i) => photo(k, W * .78, y + h * (i + .5) / 3, 116, p))];
}
function carView(ctx, d, W, H) {
  const f = ctx.family, small = f === "small", tall = H > 250, w = W, h = small ? (d.canClear ? 72 : 100) : Math.min(d.canClear ? H - 24 : H, w * 510 / 1092), y = tall ? H * .6 - h * .86 : H - h - (small ? (d.canClear ? 60 : 34) : 0), x = 0;
  const k = h / 510, left = (w - h * 1092 / 510) / 2;
  const pic = Canvas({ key: d.pic + w + "x" + h, id: d.pic, label: d.pic === "car-snow" ? "Your car under snow" : d.pic === "car-lights" ? "Your car with its lights on" : "Your car", width: w, height: h, offset: { x, y }, transition: "opacity", animation: EASE }, c => car(c, left, k, d.pic));
  const self = d.lead && !d.face, a = d.road[0], b = self ? d.two : d.road[1], wide = W - 36 - (d.canClear && !small ? 98 : d.mine ? 0 : 30), x_ = d.mine || d.canClear ? null : Icon("x", { font: 15, weight: "bold", color: SOFT, width: 20, height: 20, offset: { x: W - (small ? 32 : 36), y: 13 }, label: "Back to the outfit" }), clear = (cx, cy, cw, ch) => (d.canClear ? press(cx, cy, cw, ch + 4, "Clear snow", "clear", [glass(cw, ch + 4, (ch + 4) / 2), T("Clear snow", 0, 0, cw, small ? 15 : 13, { weight: "semibold", height: ch + 4, frameAlign: "center" })], true, "capsule") : null);
  const go = d.mine ? "details" : "away", say = go === "away" ? "Back to the outfit" : SHOW, at = (x, y, w, h, kids) => press(x, y, w, h, say, go, kids);
  const head = small ? [x_, Text(a, { font: 15, weight: "bold", color: WHITE, lineLimit: 2, width: W - (x_ ? 54 : 30), frameAlign: "leading", offset: { x: 15, y: 13 } })] : [x_, T(a, 18, 14, wide, 17, { weight: "bold" }), T(b, 18, 37, wide, 13, { weight: "medium", color: SOFT })];
  const foot = small ? T(self ? NAME[d.big] + ", feels " + d.feel : d.temp + ", feels like " + d.feel, 15, H - 30, W - 30, 13, { weight: "medium", color: SOFT }) : tall ? [T(d.temp, 18, H - 118, 110, 44, { weight: "light" }), T("Feels like " + d.feel, W - 170, H - 92, 152, 13, { weight: "medium", color: SOFT, ...right }), dayLine(d, 18, H - 56, W - 36)] : null;
  return [pic, falling(d, W, tall ? H - 130 : H - 60, d.hour, 0, tall ? 70 : 50), !d.canClear ? at(8, 8, W - 16, H - 16, [head, foot]) : small ? [at(8, 8, W - 16, H - 70, head), clear(10, H - 58, W - 20, 44)] : [at(8, 8, W - 124, 50, head), at(8, 62, W - 16, H - 70, foot), clear(W - 112, 8, 102, 44)]];
}
// At the largest text sizes: the same facts in large letters, with no small pieces.
function largeView(ctx, d, W, H) {
  const f = ctx.family, o = { weight: "bold", minScale: .7 }, words = d.car ? [d.road[0], "Feels " + d.feel] : [d.two, "Feels " + d.feel];
  const go = (h, kids) => press(8, 8, W - 16, d.car ? H - 16 : h, d.car && !d.mine ? "Back" : SHOW, d.car && !d.mine ? "away" : "details", kids);
  if (f === "small") return [go(H - 74, [T(d.temp, 15, 12, W - 30, 34, { weight: "medium" }), T(d.car ? d.road[0] : NAME[d.big], 15, 56, W - 30, 22, o)]), d.car ? null : bar(ctx, d, 8, H - 62, W - 16, 54, true)];
  const tall = H > 250;
  return [go(H - 74, [T(words[0], 18, 14, W - 36, 24, o), T(words[1], 18, 48, W - 36, 24, { weight: "medium", minScale: .7 }), tall ? [T(d.car ? d.road[1] : d.line, 18, 82, W - 36, 24, { weight: "medium", minScale: .6 }), d.car ? null : photo(d.big, W / 2, 112 + (H - 190) / 2, W * .6, H - 200)] : null]), d.car ? null : bar(ctx, d, 8, H - 62, W - 16, 54, true)];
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
    option: { title: "Show", type: "list", choices: ["Outfit for driving", "Outfit for walking", "My car"], default: "Outfit for driving" },
  },
  perSettings: ["place", "missing", "t0", "off", "t", "f", "b", "c", "uv", "p", "sun", "at", "sf", "sd"],
  initialState: { tune: 0, face: "", drives: [], quiet: 0, hit: [0, 0], way: 1, touched: 0, noted: 0, msg: 0, cleared: 0, place: "", missing: false, t0: 0, off: 0, t: [], f: [], b: [], c: [], uv: [], p: [], sun: [], at: 0 },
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
    const v = (key, i, or) => (typeof h[key]?.[i] === "number" ? h[key][i] : or), one = x => Math.round(x * 10) / 10;
    const feel = h.temperature_2m.map((t, i) => feelOf(t ?? 0, v("wind_speed_10m", i, 0), v("dew_point_2m", i, 0)));
    Object.assign(s, { t0: h.time[0], off: j.utc_offset_seconds || 0, place, missing: false, t: h.temperature_2m.map(t => one(t ?? 0)), f: feel.map(x => one(x[0])), b: feel.map(x => x[1]), c: h.time.map((_, i) => v("weather_code", i, 0)), uv: h.time.map((_, i) => Math.round(v("uv_index", i, 0))), p: h.time.map((_, i) => v("precipitation_probability", i, 100)), sf: h.time.map((_, i) => v("snowfall", i, null)), sd: h.time.map((_, i) => v("snow_depth", i, null)), sun: (j.daily?.sunrise ?? []).map((r, i) => [r, j.daily.sunset[i]]), at: ctx.now });
  },
  render(ctx) {
    const d = facts(ctx), W = ctx.width, H = ctx.height, m = ctx.state.msg; d.fresh = ctx.now - (ctx.state.noted || 0) < 6e3; if (m && d.fresh && !d.none) d.msg = m > 0 ? "Warmest" : d.lo <= -10 ? "Keep it on" : "Lightest";
    const key = JSON.stringify([d.part, d.hue, d.falling, d.car, d.face === "week", ctx.family, W, H]);
    const page = (id, ...kids) => ZStack({ id: "page-" + id, align: "topLeading", frameAlign: "topLeading", width: W, height: H, transition: "opacity", animation: EASE }, kids);
    return ZStack({ align: "topLeading", fullBleed: true, containerBackground: GROUND, color: WHITE },
      Canvas({ key, id: "light-" + (d.car ? "road" : d.part + d.hue), label: "Light for the time of day", transition: "opacity", animation: EASE }, (c, w, h) => scene(c, w, h, d)),
      d.none ? [T(d.title, 18, 16, W - 36, ctx.largeText ? 24 : 17, { weight: "bold" }), T(ctx.state.missing ? "Check the spelling" : "No forecast yet", 18, ctx.largeText ? 50 : 40, W - 36, ctx.largeText ? 22 : 13, { weight: "medium", color: SOFT }), ctx.largeText ? null : resting(ctx, W, H)]
        : d.face === "week" && W > 200 ? page("week", weekView(ctx, d, W, H)) : d.face === "all" || d.face === "week" ? page("all", details(ctx, d, W, H)) : ctx.largeText ? page(d.car ? "car" : "fit", largeView(ctx, d, W, H)) : d.car ? page("car", carView(ctx, d, W, H)) : page("fit", H > 250 ? falling(d, W, H - 200, d.hour, 0, 84) : falling(d, W * (W > 200 ? .42 : .4), H - 74, d.hour, W * (W > 200 ? .57 : .58), 8), outfitView(ctx, d, W, H)));
  },
  // Right after a tap nothing is made ready but the outfit's name, which comes back after 7 seconds: each version more is drawn
  // while the person waits. The next load, within the half hour, makes the hours to come.
  timeline(ctx) { const h = Math.floor(ctx.now / 36e5), s = ctx.state, ago = ctx.now - (s.touched || 0);
    return ago < 6e4 ? (ctx.now - (s.noted || 0) < 6e3 && !s.face ? [{ at: ctx.now + 7e3, state: { msg: 0 } }] : []) : [1, 2, 3, 4, 5].map(n => ({ at: (h + n) * 36e5, state: { msg: 0, face: "" } })); },
  actions: {
    async details(ctx) { const s = ctx.state, d = facts(ctx); s.msg = 0; s.touched = ctx.now; if (d.car && !d.mine && !d.face) s.quiet = d.today; s.face = d.face === "all" || (d.car && !d.mine) ? "" : "all"; },
    async away(ctx) { await widget.actions.details(ctx); },
    async outfit(ctx) { ctx.state.face = ctx.state.home ? "" : "all"; ctx.state.touched = ctx.now; },
    async week(ctx) { const s = ctx.state; s.home = s.face !== "all"; s.face = "week"; s.touched = ctx.now; },
    async drive(ctx) { const s = ctx.state, d = facts(ctx); s.face = "car"; s.touched = ctx.now; if (!d.none) s.drives = [...(s.drives ?? []), [d.today, d.hour]].slice(-16); },
    async warmer(ctx) { step(ctx, 1); },
    async lighter(ctx) { step(ctx, -1); },
    async clear(ctx) { ctx.state.cleared = facts(ctx).today ?? 0; ctx.state.face = "car"; ctx.state.touched = ctx.now; },
  },
  relevantNow: ctx => facts(ctx).lead === true, // a Smart Stack may then bring the widget to the top
  lockScreen: {
    // the coat, inside today's range from coldest to warmest, with the value for now
    circular: ctx => { const d = facts(ctx); if (d.none) return Icon("coat-hanger", { font: 26, label: "What to wear" }); const arc = { width: 51, height: 51, rotation: 135, lineWidth: 4, offset: { x: 2.2, y: 2.2 }, lineCap: "round" };
      return ZStack({ align: "topLeading", width: 58, height: 58 }, Circle({ ...arc, trim: [0, .75], opacity: .3 }), Circle({ ...arc, trim: [0, Math.max(.02, Math.min(1, d.range)) * .75] }), glyph(d.big, 27, { offset: { x: 15.5, y: 9 } }), Text(d.feel, { font: 14, weight: "bold", lineLimit: 1, minScale: .6, width: 28, frameAlign: "center", offset: { x: 15, y: 38 } })); },
    rectangular: ctx => { const d = facts(ctx); if (d.none) return HStack({ spacing: 8, maxWidth: "infinity", frameAlign: "leading" }, Icon("coat-hanger", { font: 26, label: "What to wear" }), Text(d.title, { font: 15, weight: "semibold", lineLimit: 1 }));
      const small = d.side.filter(k => !isInner(k)).concat(d.side.filter(isInner)).slice(0, 4);
      return HStack({ spacing: 7, maxWidth: "infinity", frameAlign: "leading" }, glyph(d.big, 54, { width: 44 }), VStack({ align: "leading", spacing: 2 }, Text("Feels like " + d.feel, { font: 15, weight: "semibold", lineLimit: 1, minScale: .8 }), HStack({ spacing: 4 }, small.map(k => glyph(k, 20))), Text(d.alert, { font: 13, lineLimit: 1, minScale: .8 }))); },
    inline: ctx => { const d = facts(ctx); return Text(d.none ? d.title : d.eve ? "Tomorrow: " + low(d.big) : NAME[d.big] + ", feels " + d.feel); },
  },
};
function step(ctx, by) { const d = facts(ctx), s = ctx.state, [a, b] = s.hit ?? [0, 0]; s.hit = by > 0 ? [a + 1, b] : [a, b + 1]; s.way = by; s.touched = s.noted = ctx.now; if (d.none) return; if (by > 0 ? d.next.up : d.next.down) { s.tune = d.n + by; s.msg = 0; } else s.msg = by; }

// ---- one-color icons for the Lock Screen: each is cut from its photo by tools/glyphs.py. Two letters are one point on a grid of 90.
//@@CUTS
const spots = [...Array(92).keys()].map(n => String.fromCharCode(n + 35)).filter(c => c !== "\\" && c !== "`"), cuts = {};
const outline = k => cuts[k] ??= CUTS[k].split(" ").flatMap(r => [...Array.from({ length: r.length / 2 }, (_, i) => [i ? "L" : "M", spots.indexOf(r[i * 2]) / (spots.length - 1), spots.indexOf(r[i * 2 + 1]) / (spots.length - 1)]), ["Z"]]);
const twin = k => ({ trenchnavy: "trench", aviator2: "aviator", rainshell: "parka", hoodie: "sweater", baselayer: "sweater", leatherboots: "rainboots", beanie: "toque" })[k] ?? k;
const glyph = (k, size, o = {}) => Path({ d: outline(twin(k)), width: size, height: size, label: NAME[k], ...o });
