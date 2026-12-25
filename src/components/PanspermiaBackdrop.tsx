/**
 * @license
 * SPDX-License-Identifier: MIT
 *
 * PanspermiaBackdrop: a quiet orrery of interplanetary panspermia.
 *
 * The mechanism follows Kawaguchi (2019), "Panspermia Hypothesis", in
 * Yamagishi et al. (eds.), Astrobiology, ch. 27:
 *  I.   Escape: a giant impact on a donor planet throws out ejecta that carry
 *       spores inside rock (lithopanspermia). Bioaerosols lifted to the upper
 *       atmosphere can also leave Earth as sub-millimetre cell aggregates
 *       (massapanspermia) and are pushed outward by solar radiation pressure
 *       (Arrhenius 1903).
 *  II.  Transit: spores ride inside the meteoroid, shielded from solar UV, for
 *       months to years between Mars and Earth, and further out to the moons
 *       of Jupiter and Saturn (Mileikowsky et al. 2000; Worth et al. 2013).
 *  III. Landing: atmospheric entry heats only the outer few millimetres of the
 *       rock (fusion crust) before it reaches the recipient world.
 *
 * Cosmic dust follows the three dust populations actually observed in the
 * Solar System:
 *  - Zodiacal (interplanetary) dust on near-Keplerian orbits, slowly
 *    spiralling inward under Poynting-Robertson drag.
 *  - Beta-meteoroids: the smallest grains, for which radiation pressure beats
 *    gravity, leaving radially outward on unbound orbits.
 *  - Interstellar dust streaming through the Solar System in one parallel
 *    direction (detected by Ulysses and Galileo).
 *
 * Visual: faint orbit rings around an off-screen Sun (top-left corner),
 * monochrome worlds recognisable by their features (no labels), and the
 * centre reading column attenuated by the shared radial mask.
 */

import { useEffect, useRef } from "react";

type RGB = { r: number; g: number; b: number };
type Vec2 = { x: number; y: number };
type Kind = "earth" | "mars" | "jupiter" | "saturn";
type DustKind = "zodiacal" | "beta" | "interstellar" | "belt";

interface Patch {
  lat: number;
  size: number;
  offset: number;
  speed: number;
}

interface MoonSpec {
  dist: number; // in planet radii
  ratio: number; // apparent minor/major axis of the orbit
  tilt: number;
  speed: number;
  phase: number;
  size: number; // px
  airless: boolean;
  orbitPath: boolean;
}

interface Planet {
  kind: Kind;
  orbitR: number;
  theta0: number;
  size: number;
  amp: number;
  period: number;
  phase: number;
  x: number;
  y: number;
  ringTone: number; // position along the c1 -> c2 -> c3 palette
  arc: [number, number];
  glint: number;
  moons: MoonSpec[];
  patches: Patch[];
  atmosphere: boolean;
}

interface Target {
  planet: number;
  moon: number | null;
}

interface Transfer {
  route: number;
  from: number;
  target: Target;
  stage: "impact" | "transit";
  t: number;
  limbAngle: number;
  r0: number;
  th0: number;
  bow: number;
  duration: number;
  pos: Vec2;
  rot: number;
  spin: number;
  shape: number[];
  grainClock: number;
  heat: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  drag: number;
  age: number;
  life: number;
  fadeIn: number;
  size: number;
  col: RGB;
  alpha: number;
}

interface Ripple {
  x: number;
  y: number;
  r: number;
  max: number;
  alpha: number;
}

interface Flash {
  x: number;
  y: number;
  age: number;
  life: number;
  size: number;
}

interface Debris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  shape: number[];
  size: number;
  age: number;
  life: number;
  pull: number; // acceleration toward the host body (px/ms²); 0 escapes off-screen
  escape: boolean; // escaping crust rock: stays crisp until leaving the viewport
  host: Target;
}

interface Dust {
  kind: DustKind;
  r: number;
  th: number;
  w: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  tint: number | null;
  col: string;
  fade: number;
}

// Orbital plane seen slightly inclined.
const TILT = -0.2;
const SQUASH = 0.9;
const COS_T = Math.cos(TILT);
const SIN_T = Math.sin(TILT);

const IMPACT_MS = 950;
const DUST_W = 0.00001; // rad per ms at Earth's orbit
const PR_DRAG = 0.00004; // px per ms inward drift at Earth's orbit
const ISM_DIR: Vec2 = (() => {
  const x = -1;
  const y = 0.55;
  const l = Math.hypot(x, y);
  return { x: x / l, y: y / l };
})();
const WARM: RGB = { r: 255, g: 186, b: 112 };
// G2V starlight (~5778 K) seen outside Earth's atmosphere: warm champagne-ivory, not saturated yellow
const SUN: RGB = { r: 244, g: 208, b: 158 };
const SUN_CORE: RGB = { r: 255, g: 245, b: 226 };

// [donor, recipient planet, recipient moon | null, weight]
const ROUTES: [number, number, number | null, number][] = [
  [1, 0, null, 3], // Mars -> Earth (cf. ALH84001)
  [0, 1, null, 2], // Earth -> Mars
  [0, 2, 1, 1.1], // Earth -> Europa
  [1, 2, 1, 0.8], // Mars -> Europa
  [0, 3, 1, 1], // Earth -> Titan
  [0, 3, 0, 0.7], // Earth -> Enceladus
];

function hex(h: string): RGB {
  const n = parseInt(h.slice(1), 16);
  return { r: n >> 16, g: (n >> 8) & 255, b: n & 255 };
}

function parseTriplet(raw: string, fallback: RGB): RGB {
  const p = raw
    .trim()
    .split(",")
    .map((s) => parseFloat(s));
  return p.length >= 3 && p.every((n) => !Number.isNaN(n))
    ? { r: p[0], g: p[1], b: p[2] }
    : fallback;
}

function parseHex(raw: string, fallback: RGB): RGB {
  const s = raw.trim();
  if (/^#[0-9a-f]{6}$/i.test(s)) return hex(s);
  const short = /^#([0-9a-f]{3})$/i.exec(s);
  if (short) {
    const [r, g, b] = short[1].split("").map((c) => parseInt(c + c, 16));
    return { r, g, b };
  }
  return fallback;
}

function mix(a: RGB, b: RGB, t: number): RGB {
  return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t };
}

function mix3(c1: RGB, c2: RGB, c3: RGB, t: number): RGB {
  const k = Math.max(0, Math.min(1, t));
  return k < 0.5 ? mix(c1, c2, k * 2) : mix(c2, c3, (k - 0.5) * 2);
}

const rgba = (c: RGB, a: number) =>
  `rgba(${c.r | 0}, ${c.g | 0}, ${c.b | 0}, ${Math.max(0, Math.min(1, a)).toFixed(3)})`;

const rgb = (c: RGB) => `rgb(${c.r | 0}, ${c.g | 0}, ${c.b | 0})`;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function wrapAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Gravity-well transfer easing: fast ejection burst at p=0, calm cruise in
// interplanetary space around p=0.5, and gravitational acceleration plunging
// into the recipient at p=1 (strictly increasing since 1 + 0.2*pi*cos >= 0.37).
const transferEase = (t: number) => t + 0.1 * Math.sin(2 * Math.PI * t);

function smoothstep(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

function createPRNG(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function moonSpecs(kind: Kind, s: number, lr: () => number): MoonSpec[] {
  const ph = () => lr() * Math.PI * 2;
  switch (kind) {
    case "earth":
      return [{ dist: 2.4, ratio: 0.38, tilt: -0.3, speed: 0.00042, phase: ph(), size: 2.1 * s, airless: true, orbitPath: true }];
    case "mars":
      return [{ dist: 1.8, ratio: 0.4, tilt: -0.2, speed: 0.0011, phase: ph(), size: 1.0 * s, airless: true, orbitPath: false }];
    case "jupiter":
      return [
        { dist: 1.65, ratio: 0.16, tilt: -0.12, speed: 0.00075, phase: ph(), size: 1.5 * s, airless: true, orbitPath: false }, // Io
        { dist: 2.2, ratio: 0.16, tilt: -0.12, speed: 0.0005, phase: ph(), size: 1.9 * s, airless: true, orbitPath: true }, // Europa
        { dist: 2.95, ratio: 0.16, tilt: -0.12, speed: 0.00033, phase: ph(), size: 2.3 * s, airless: true, orbitPath: false }, // Ganymede
      ];
    case "saturn":
      return [
        { dist: 2.75, ratio: 0.34, tilt: -0.35, speed: 0.0006, phase: ph(), size: 1.35 * s, airless: true, orbitPath: true }, // Enceladus
        { dist: 3.6, ratio: 0.34, tilt: -0.35, speed: 0.00028, phase: ph(), size: 2.6 * s, airless: false, orbitPath: true }, // Titan
      ];
  }
}

function surfacePatches(kind: Kind, lr: () => number): Patch[] {
  const count = kind === "earth" ? 4 : kind === "mars" ? 3 : kind === "jupiter" ? 1 : 0;
  return Array.from({ length: count }, () => ({
    lat: kind === "jupiter" ? 0.26 : (lr() - 0.5) * (kind === "earth" ? 1.1 : 0.9),
    size: 0.3 + lr() * 0.3,
    offset: lr() * 2,
    speed: (kind === "jupiter" ? 0.00004 : 0.000022) * (0.8 + lr() * 0.4),
  }));
}

export default function PanspermiaBackdrop({ subtle = false }: { subtle?: boolean }) {
  const staticCanvasRef = useRef<HTMLCanvasElement>(null);
  const liveCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const staticCanvas = staticCanvasRef.current;
    const liveCanvas = liveCanvasRef.current;
    if (!staticCanvas || !liveCanvas) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const rand = createPRNG(19691120);

    const pal = {
      c1: { r: 2, g: 132, b: 199 },
      c2: { r: 13, g: 148, b: 136 },
      c3: { r: 124, g: 58, b: 237 },
      ink: { r: 15, g: 23, b: 42 },
      paper: { r: 248, g: 250, b: 252 },
      dark: false,
    };

    const readPalette = () => {
      const root = document.documentElement;
      const cs = getComputedStyle(root);
      pal.c1 = parseTriplet(cs.getPropertyValue("--bio-c1"), pal.c1);
      pal.c2 = parseTriplet(cs.getPropertyValue("--bio-c2"), pal.c2);
      pal.c3 = parseTriplet(cs.getPropertyValue("--bio-c3"), pal.c3);
      pal.ink = parseHex(cs.getPropertyValue("--color-brand-primary"), pal.ink);
      pal.paper = parseHex(cs.getPropertyValue("--color-brand-bg"), pal.paper);
      pal.dark = root.classList.contains("dark");
    };
    readPalette();

    const tone = (t: number) => mix3(pal.c1, pal.c2, pal.c3, t);
    const lifeCol = () => pal.c2;

    // -----------------------------------------------------------------
    // Static layer: a sparse field of faint stars
    // -----------------------------------------------------------------
    const renderStatic = () => {
      const ctx = staticCanvas.getContext("2d");
      if (!ctx) return;
      const SW = staticCanvas.clientWidth;
      const SH = staticCanvas.clientHeight;
      if (SW < 10 || SH < 10) return;
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      staticCanvas.width = Math.round(SW * d);
      staticCanvas.height = Math.round(SH * d);
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, SW, SH);
      const sr = createPRNG(7741);
      const count = Math.min(220, Math.round((SW * SH) / 10000));
      for (let i = 0; i < count; i++) {
        ctx.fillStyle = rgba(pal.ink, 0.06 + sr() * 0.15);
        ctx.beginPath();
        ctx.arc(sr() * SW, sr() * SH, 0.35 + Math.pow(sr(), 3) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      staticCanvas.style.opacity = "1";
    };

    // -----------------------------------------------------------------
    // Orbital geometry around an off-screen Sun
    // -----------------------------------------------------------------
    let W = window.innerWidth;
    let H = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    let S: Vec2 = { x: 0, y: 0 };
    let scale = 1;
    let alphaScale = 1;

    const orbitPoint = (r: number, th: number): Vec2 => {
      const u = r * Math.cos(th);
      const v = SQUASH * r * Math.sin(th);
      return { x: S.x + u * COS_T - v * SIN_T, y: S.y + u * SIN_T + v * COS_T };
    };

    const toOrbit = (x: number, y: number) => {
      const dx = x - S.x;
      const dy = y - S.y;
      const u = dx * COS_T + dy * SIN_T;
      const v = -dx * SIN_T + dy * COS_T;
      return { r: Math.hypot(u, v / SQUASH), th: Math.atan2(v / SQUASH, u) };
    };

    const inView = (p: Vec2, pad: number) =>
      p.x >= -pad && p.x <= W + pad && p.y >= -pad && p.y <= H + pad;

    // Longest contiguous on-screen arc of an orbit, as [start, end] angles.
    const visibleArc = (r: number): [number, number] => {
      const N = 720;
      const vis: boolean[] = [];
      for (let i = 0; i < N; i++) vis.push(inView(orbitPoint(r, -Math.PI + (2 * Math.PI * i) / N), 10));
      let best = 0;
      let bestStart = 0;
      let run = 0;
      let start = 0;
      for (let k = 0; k < 2 * N; k++) {
        if (vis[k % N]) {
          if (run === 0) start = k;
          run++;
          if (run > best && run <= N) {
            best = run;
            bestStart = start;
          }
        } else run = 0;
      }
      const a0 = -Math.PI + (2 * Math.PI * bestStart) / N;
      return [a0, a0 + (2 * Math.PI * best) / N];
    };

    let planets: Planet[] = [];
    let minorRings: number[] = [];
    let beltIn = 0;
    let beltOut = 0;
    let beltArc: [number, number] = [0, 0];
    let dust: Dust[] = [];
    let transfers: Transfer[] = [];
    let sparks: Spark[] = [];
    let ripples: Ripple[] = [];
    let flashes: Flash[] = [];
    let debris: Debris[] = [];
    let nextLaunch = 3500;
    let lastRoute = -1;
    let nextAerosol = 1800;
    let plumeClock = 0;

    // Radially outward unit vector (away from the Sun) at a point.
    const outward = (x: number, y: number): Vec2 => {
      const o = toOrbit(x, y);
      const p = orbitPoint(o.r + 1, o.th);
      return { x: p.x - x, y: p.y - y };
    };

    const respawnDust = (d: Dust, settled: boolean) => {
      d.fade = settled ? 1 : 0;
      if (d.kind === "belt") {
        for (let k = 0; k < 12; k++) {
          const th = beltArc[0] + rand() * (beltArc[1] - beltArc[0]);
          const r = beltIn + rand() * (beltOut - beltIn);
          if (inView(orbitPoint(r, th), -4)) {
            d.r = r;
            d.th = th;
            break;
          }
        }
      } else if (d.kind === "interstellar") {
        // Enter from the upstream edges unless placed at start-up
        if (settled) {
          d.x = rand() * W;
          d.y = rand() * H;
        } else if (rand() < W / (W + H)) {
          d.x = rand() * W;
          d.y = -8;
        } else {
          d.x = W + 8;
          d.y = rand() * H;
        }
        const sp = 0.02 + rand() * 0.006;
        d.vx = ISM_DIR.x * sp;
        d.vy = ISM_DIR.y * sp;
        return;
      } else if (d.kind === "beta") {
        d.x = rand() * W;
        d.y = rand() * H;
        const u = outward(d.x, d.y);
        const sp = 0.012 + rand() * 0.01;
        d.vx = u.x * sp;
        d.vy = u.y * sp;
        return;
      } else {
        const o = toOrbit(rand() * W, rand() * H);
        d.r = o.r;
        d.th = o.th;
      }
      d.w = DUST_W * Math.pow(planets[0].orbitR / Math.max(40, d.r), 1.5) * (0.8 + rand() * 0.4);
      const p = orbitPoint(d.r, d.th);
      d.x = p.x;
      d.y = p.y;
    };

    const recolorDust = () => {
      for (const d of dust) d.col = rgb(d.tint === null ? pal.ink : tone(d.tint));
    };

    const layout = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      liveCanvas.width = Math.round(W * dpr);
      liveCanvas.height = Math.round(H * dpr);

      const portrait = W / H < 0.9;
      S = portrait ? { x: -0.12 * W, y: -0.08 * H } : { x: -0.1 * W, y: -0.16 * H };
      scale = portrait ? 0.72 : clamp(W / 1440, 0.78, 1.15);
      alphaScale = W >= 768 ? clamp(0.5 + (W - 980) / 800, 0.5, 1) : 0.55;

      // Worlds sit in the side margins; each orbit passes through its world.
      const anchors: [number, number][] = portrait
        ? [[0.12, 0.16], [0.88, 0.34], [0.12, 0.72], [0.88, 0.9]]
        : [[0.085, 0.34], [0.14, 0.72], [0.895, 0.4], [0.9, 0.84]];
      const kinds: Kind[] = ["earth", "mars", "jupiter", "saturn"];
      const sizes = [9, 7.0, 19, 13.5];
      const tones = [0, 0.3, 0.68, 1];
      const periods = [90000, 120000, 220000, 300000];
      const lr = createPRNG(4242);

      planets = kinds.map((kind, i) => {
        const o = toOrbit(anchors[i][0] * W, anchors[i][1] * H);
        const p = orbitPoint(o.r, o.th);
        return {
          kind,
          orbitR: o.r,
          theta0: o.th,
          size: sizes[i] * scale,
          amp: 12,
          period: periods[i],
          phase: lr() * Math.PI * 2,
          x: p.x,
          y: p.y,
          ringTone: tones[i],
          arc: visibleArc(o.r),
          glint: lr(),
          moons: moonSpecs(kind, scale, lr),
          patches: surfacePatches(kind, lr),
          atmosphere: kind === "earth" || kind === "mars",
        };
      });

      const rMars = planets[1].orbitR;
      const rJup = planets[2].orbitR;
      beltIn = rMars + 0.3 * (rJup - rMars);
      beltOut = rMars + 0.62 * (rJup - rMars);
      beltArc = visibleArc((beltIn + beltOut) / 2);

      // Faint contour rings between the major orbits (desktop/tablet only to keep mobile clean)
      const majors = [...planets.map((p) => p.orbitR), beltIn, beltOut];
      const rFirst = planets[0].orbitR * 0.45;
      const rLast = planets[3].orbitR * 1.3;
      const step = (planets[3].orbitR - planets[0].orbitR) / 10;
      minorRings = [];
      if (W >= 768) {
        for (let r = rFirst; r <= rLast; r += step) {
          if (majors.every((m) => Math.abs(m - r) > 22)) minorRings.push(r);
        }
      }

      // Dust populations, densest for zodiacal grains (lighter on mobile so text stays crisp)
      const area = W * H;
      const zodiacal = Math.round(area / (W >= 900 ? 3000 : W >= 768 ? 5500 : 9000));
      const beta = Math.round(zodiacal * 0.1);
      const interstellar = Math.round(zodiacal * 0.08);
      const belt = beltArc[1] - beltArc[0] > 0.01 ? (W >= 900 ? 110 : W >= 768 ? 45 : 22) : 0;
      const plan: [DustKind, number][] = [
        ["zodiacal", zodiacal],
        ["beta", beta],
        ["interstellar", interstellar],
        ["belt", belt],
      ];
      dust = [];
      for (const [kind, n] of plan) {
        for (let i = 0; i < n; i++) {
          const d: Dust = {
            kind,
            r: 0,
            th: 0,
            w: 0,
            x: 0,
            y: 0,
            vx: 0,
            vy: 0,
            size:
              kind === "belt"
                ? 0.8 + rand() * 0.8
                : kind === "zodiacal"
                  ? 1 + Math.pow(rand(), 2) * 1.4
                  : 0.9 + rand() * 0.5,
            alpha:
              kind === "belt"
                ? 0.2 + rand() * 0.2
                : kind === "interstellar"
                  ? 0.14 + rand() * 0.14
                  : 0.16 + rand() * 0.26,
            tint: kind !== "belt" && rand() < 0.22 ? rand() : null,
            col: "",
            fade: 1,
          };
          respawnDust(d, true);
          dust.push(d);
        }
      }
      recolorDust();

      transfers = [];
      sparks = [];
      ripples = [];
      flashes = [];
      debris = [];
      nextLaunch = Math.max(nextLaunch, 3500);
    };

    layout();

    const moonPos = (p: Planet, m: MoonSpec, now: number) => {
      const a = m.phase + m.speed * now;
      const ex = Math.cos(a) * m.dist * p.size;
      const ey = Math.sin(a) * m.dist * p.size * m.ratio;
      const c = Math.cos(m.tilt);
      const s = Math.sin(m.tilt);
      return { x: p.x + ex * c - ey * s, y: p.y + ex * s + ey * c, front: Math.sin(a) > 0 };
    };

    const targetPos = (t: Target, now: number): Vec2 => {
      const p = planets[t.planet];
      return t.moon === null ? { x: p.x, y: p.y } : moonPos(p, p.moons[t.moon], now);
    };

    const targetRadius = (t: Target) => {
      const p = planets[t.planet];
      return t.moon === null ? p.size : p.moons[t.moon].size + 0.8;
    };

    const targetHasAtmosphere = (t: Target) => {
      const p = planets[t.planet];
      return t.moon === null ? p.atmosphere : !p.moons[t.moon].airless;
    };

    // Heliocentric spiral from the launch point to the recipient's orbit.
    const transferPoint = (tr: Transfer, p: number, now: number): Vec2 => {
      const host = planets[tr.target.planet];
      const o = toOrbit(host.x, host.y);
      const e = transferEase(p);
      const r = tr.r0 + (o.r - tr.r0) * e + Math.sin(Math.PI * e) * tr.bow;
      const th = tr.th0 + wrapAngle(o.th - tr.th0) * e;
      const pos = orbitPoint(r, th);
      if (tr.target.moon === null) return pos;
      const m = targetPos(tr.target, now);
      const w = smoothstep(0.72, 1, p);
      return { x: pos.x + (m.x - pos.x) * w, y: pos.y + (m.y - pos.y) * w };
    };

    const addSpark = (s: Partial<Spark> & { x: number; y: number }) => {
      sparks.push({
        vx: 0,
        vy: 0,
        ax: 0,
        ay: 0,
        drag: 1,
        age: 0,
        life: 1500,
        fadeIn: 0,
        size: 0.8,
        col: pal.ink,
        alpha: 0.5,
        ...s,
      });
    };

    const launch = (routeIdx: number, now: number) => {
      const [from, toPlanet, toMoon] = ROUTES[routeIdx];
      const donor = planets[from];
      const target: Target = { planet: toPlanet, moon: toMoon };
      const tp = targetPos(target, now);
      const limbAngle = Math.atan2(tp.y - donor.y, tp.x - donor.x) + (rand() - 0.5) * 1.2;
      transfers.push({
        route: routeIdx,
        from,
        target,
        stage: "impact",
        t: 0,
        limbAngle,
        r0: 0,
        th0: 0,
        bow: 0,
        duration: 12000,
        pos: { x: donor.x, y: donor.y },
        rot: rand() * Math.PI * 2,
        spin: (rand() - 0.5) * 0.0009,
        shape: Array.from({ length: 7 }, () => 0.7 + rand() * 0.45),
        grainClock: 0,
        heat: 0,
      });
    };

    const spawnDebris = (
      x: number,
      y: number,
      baseAngle: number,
      spread: number,
      count: number,
      o: {
        speed: [number, number];
        size: [number, number];
        life: [number, number];
        host: Target;
        pullChance: number;
        pull: number;
      }
    ) => {
      const pick = ([lo, hi]: [number, number]) => lo + rand() * (hi - lo);
      for (let i = 0; i < count; i++) {
        const a = baseAngle + (rand() - 0.5) * spread;
        const sp = pick(o.speed);
        const bound = rand() < o.pullChance;
        debris.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          rot: rand() * Math.PI * 2,
          spin: (rand() - 0.5) * 0.0045,
          shape: Array.from({ length: 6 }, () => 0.65 + rand() * 0.5),
          size: pick(o.size),
          age: 0,
          life: bound ? pick(o.life) : 45000,
          pull: bound ? o.pull : 0,
          escape: !bound,
          host: o.host,
        });
      }
    };

    const beginTransit = (tr: Transfer) => {
      const donor = planets[tr.from];
      const limb = {
        x: donor.x + Math.cos(tr.limbAngle) * donor.size,
        y: donor.y + Math.sin(tr.limbAngle) * donor.size,
      };
      flashes.push({ x: limb.x, y: limb.y, age: 0, life: 680, size: 9 * scale });
      for (let i = 0; i < 14; i++) {
        const a = tr.limbAngle + (rand() - 0.5) * 1.7;
        const sp = 0.012 + rand() * 0.032;
        addSpark({
          x: limb.x,
          y: limb.y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          drag: 0.985,
          life: 1400 + rand() * 900,
          size: 0.7 + rand() * 0.45,
          col: i < 5 ? WARM : pal.ink,
          alpha: 0.58,
        });
      }
      const o = toOrbit(limb.x, limb.y);
      tr.r0 = o.r;
      tr.th0 = o.th;
      // Giant impact spallation throws crustal fragments across a wide speed spectrum:
      // 1) Slow sub-escape ejecta pulled back onto the donor surface
      spawnDebris(limb.x, limb.y, tr.limbAngle, 1.9, 3, {
        speed: [0.009, 0.017],
        size: [0.9 * scale, 1.45 * scale],
        life: [4500, 7000],
        host: { planet: tr.from, moon: null },
        pullChance: 1,
        pull: 0.0000045,
      });
      // 2) Medium-velocity escaping rocks drifting in scattered directions off-screen
      spawnDebris(limb.x, limb.y, tr.limbAngle, 2.3, 4, {
        speed: [0.022, 0.038],
        size: [1.3 * scale, 2.1 * scale],
        life: [45000, 45000],
        host: { planet: tr.from, moon: null },
        pullChance: 0,
        pull: 0,
      });
      // 3) Fast high-energy ejecta flung cleanly across space until exiting the screen
      spawnDebris(limb.x, limb.y, tr.limbAngle, 2.1, 3, {
        speed: [0.046, 0.075],
        size: [1.2 * scale, 2.0 * scale],
        life: [45000, 45000],
        host: { planet: tr.from, moon: null },
        pullChance: 0,
        pull: 0,
      });
      const host = planets[tr.target.planet];
      const h = toOrbit(host.x, host.y);
      const dr = Math.abs(h.r - o.r);
      tr.bow = (0.12 * dr + 25) * (rand() < 0.5 ? -1 : 1);
      const arcLen = Math.abs(wrapAngle(h.th - o.th)) * (h.r + o.r) * 0.5;
      tr.duration = clamp(9500 + dr * 11 + arcLen * 5, 15000, 32000);
      tr.stage = "transit";
      tr.t = 0;
      tr.pos = limb;
    };

    const land = (tr: Transfer, now: number) => {
      const rt = targetRadius(tr.target);
      const centre = targetPos(tr.target, now);
      ripples.push({ x: centre.x, y: centre.y, r: rt + 1, max: rt * 2.6 + 10, alpha: 0.45 });
      // High-speed arrival shatters the meteoroid on impact, spewing dust and
      // broken-off chunks across the surface (energetic & sharp, yet smaller
      // scale than the initial km-class donor impact).
      const normal = Math.atan2(tr.pos.y - centre.y, tr.pos.x - centre.x);
      spawnDebris(tr.pos.x, tr.pos.y, normal, 2.4, 7, {
        speed: [0.013, 0.028],
        size: [0.75 * scale, 1.35 * scale],
        life: [2200, 3600],
        host: tr.target,
        pullChance: 0.85,
        pull: 0.000012,
      });
      if (targetHasAtmosphere(tr.target)) {
        flashes.push({ x: tr.pos.x, y: tr.pos.y, age: 0, life: 560, size: 7.5 * scale });
        for (let i = 0; i < 11; i++) {
          const a = normal + (rand() - 0.5) * 2.2;
          const sp = 0.011 + rand() * 0.026;
          addSpark({
            x: tr.pos.x,
            y: tr.pos.y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            drag: 0.978,
            life: 1000 + rand() * 650,
            size: 0.7 + rand() * 0.4,
            col: i < 6 ? WARM : pal.ink,
            alpha: 0.65,
          });
        }
      } else {
        // Airless icy moon: crisp high-velocity impact flash & ice ejecta spray
        flashes.push({ x: tr.pos.x, y: tr.pos.y, age: 0, life: 500, size: 6.2 * scale });
        for (let i = 0; i < 11; i++) {
          const a = normal + (rand() - 0.5) * 2.1;
          const sp = 0.01 + rand() * 0.022;
          addSpark({
            x: tr.pos.x,
            y: tr.pos.y,
            vx: Math.cos(a) * sp,
            vy: Math.sin(a) * sp,
            drag: 0.982,
            life: 1200 + rand() * 600,
            size: 0.65 + rand() * 0.35,
            col: i < 4 ? WARM : pal.ink,
            alpha: 0.52,
          });
        }
      }
    };

    let pointerX = 0;
    let pointerY = 0;
    let smoothX = 0;
    let smoothY = 0;
    const handlePointer = (e: PointerEvent) => {
      pointerX = e.clientX / W - 0.5;
      pointerY = e.clientY / H - 0.5;
    };
    window.addEventListener("pointermove", handlePointer, { passive: true });

    // -----------------------------------------------------------------
    // Simulation (driven by its own clock so nothing jumps after a pause)
    // -----------------------------------------------------------------
    const update = (dt: number, now: number) => {
      const k = 1 - Math.pow(0.96, dt / 16.7);
      smoothX += (pointerX - smoothX) * k;
      smoothY += (pointerY - smoothY) * k;

      for (const p of planets) {
        const th = p.theta0 + (p.amp / p.orbitR) * Math.sin((2 * Math.PI * now) / p.period + p.phase);
        const pos = orbitPoint(p.orbitR, th);
        p.x = pos.x;
        p.y = pos.y;
        const span = p.arc[1] - p.arc[0];
        if (span > 0.001) {
          const speed = 0.04 * Math.sqrt(planets[0].orbitR / p.orbitR);
          p.glint = (p.glint + (speed * dt) / p.orbitR / span) % 1;
        }
      }

      const rE = planets[0].orbitR;
      for (const d of dust) {
        if (d.kind === "zodiacal" || d.kind === "belt") {
          d.th += d.w * dt;
          // Poynting-Robertson drag: a very slow inward spiral
          if (d.kind === "zodiacal") d.r = Math.max(30, d.r - PR_DRAG * (rE / d.r) * dt);
          const p = orbitPoint(d.r, d.th);
          d.x = p.x;
          d.y = p.y;
        } else {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
        }
        if (d.fade < 1) d.fade = Math.min(1, d.fade + dt / 1400);
        if (!inView(d, 24)) respawnDust(d, false);
      }

      // I. Escape: launch one impact-ejection event at a time, with a calm pause after landing
      if (transfers.length === 0) {
        nextLaunch -= dt;
        if (nextLaunch <= 0) {
          const options = ROUTES.map((r, i) => (i === lastRoute ? 0 : r[3]));
          let roll = rand() * options.reduce((a, b) => a + b, 0);
          const idx = options.findIndex((wgt) => (roll -= wgt) <= 0 && wgt > 0);
          if (idx >= 0) {
            launch(idx, now);
            lastRoute = idx;
          }
          nextLaunch = 11000 + rand() * 6000;
        }
      }

      // II-III. Transit and landing
      for (let i = transfers.length - 1; i >= 0; i--) {
        const tr = transfers[i];
        tr.t += dt;
        if (tr.stage === "impact") {
          if (tr.t >= IMPACT_MS) beginTransit(tr);
          continue;
        }
        const p = Math.min(1, tr.t / tr.duration);
        tr.pos = transferPoint(tr, p, now);
        tr.rot += tr.spin * dt;

        tr.grainClock += dt;
        if (tr.grainClock >= 150) {
          tr.grainClock = 0;
          const u = outward(tr.pos.x, tr.pos.y);
          addSpark({ x: tr.pos.x, y: tr.pos.y, vx: u.x * 0.0018, vy: u.y * 0.0018, life: 2800, size: 0.75, col: pal.ink, alpha: 0.4 });
        }

        const tp = targetPos(tr.target, now);
        const rt = targetRadius(tr.target);
        const d = Math.hypot(tp.x - tr.pos.x, tp.y - tr.pos.y);
        tr.heat = targetHasAtmosphere(tr.target) && p > 0.55 ? clamp(1 - (d - rt) / 34, 0, 1) : 0;
        // Shed glowing melt droplets during atmospheric reentry (fusion crust ablation)
        if (tr.heat > 0.18 && rand() < 0.35 * tr.heat) {
          addSpark({
            x: tr.pos.x,
            y: tr.pos.y,
            vx: (rand() - 0.5) * 0.008,
            vy: (rand() - 0.5) * 0.008,
            drag: 0.96,
            life: 480,
            size: 0.75,
            col: WARM,
            alpha: 0.65 * tr.heat,
          });
        }
        if (d <= rt + 0.6 || p >= 1) {
          land(tr, now);
          transfers.splice(i, 1);
        }
      }

      // Massapanspermia: bioaerosol aggregates leaving Earth, pushed outward
      // by solar radiation pressure
      nextAerosol -= dt;
      if (nextAerosol <= 0) {
        const e = planets[0];
        const o = toOrbit(e.x, e.y);
        const u = outward(e.x, e.y);
        const ahead = orbitPoint(o.r, o.th + 1 / o.r);
        const tx = ahead.x - e.x;
        const ty = ahead.y - e.y;
        const a = Math.atan2(u.y, u.x) + (rand() - 0.5) * 1.8;
        addSpark({
          x: e.x + Math.cos(a) * (e.size + 1.5),
          y: e.y + Math.sin(a) * (e.size + 1.5),
          vx: u.x * 0.004 + tx * 0.002,
          vy: u.y * 0.004 + ty * 0.002,
          ax: u.x * 0.0000009,
          ay: u.y * 0.0000009,
          life: 10000,
          fadeIn: 800,
          size: 0.85,
          col: lifeCol(),
          alpha: 0.7,
        });
        nextAerosol = 2600 + rand() * 1600;
      }

      // Enceladus' south-polar plume
      const sat = planets[3];
      const enc = sat.moons[0];
      plumeClock += dt;
      if (plumeClock >= 160) {
        plumeClock = 0;
        const mp = moonPos(sat, enc, now);
        const hidden = !mp.front && Math.hypot(mp.x - sat.x, mp.y - sat.y) < sat.size;
        if (!hidden) {
          const a = Math.atan2(Math.cos(enc.tilt), -Math.sin(enc.tilt)) + (rand() - 0.5) * 0.7;
          const sp = 0.005 + rand() * 0.005;
          addSpark({ x: mp.x, y: mp.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, drag: 0.99, life: 1500, size: 0.55, col: pal.ink, alpha: 0.35 });
        }
      }

      for (const s of sparks) {
        s.vx += s.ax * dt;
        s.vy += s.ay * dt;
        if (s.drag !== 1) {
          const kk = Math.pow(s.drag, dt / 16);
          s.vx *= kk;
          s.vy *= kk;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.age += dt;
      }
      sparks = sparks.filter((s) => s.age < s.life);

      for (const r of ripples) r.r += 0.016 * dt;
      ripples = ripples.filter((r) => r.r < r.max);
      for (const f of flashes) f.age += dt;

      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i];
        if (d.pull > 0) {
          const h = targetPos(d.host, now);
          const dx = h.x - d.x;
          const dy = h.y - d.y;
          const dist = Math.hypot(dx, dy) || 1;
          d.vx += (dx / dist) * d.pull * dt;
          d.vy += (dy / dist) * d.pull * dt;
          if (d.age > 200 && dist < targetRadius(d.host) - 0.4) {
            // Fragment falls back onto the surface
            addSpark({ x: d.x, y: d.y, life: 500, size: 0.8, col: pal.ink, alpha: 0.35 });
            debris.splice(i, 1);
            continue;
          }
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.rot += d.spin * dt;
        d.age += dt;
        if (d.escape) {
          // Escaping crustal ejecta travel freely until leaving the viewport
          if (!inView(d, 40) || d.age >= d.life) debris.splice(i, 1);
        } else if (d.age >= d.life) {
          debris.splice(i, 1);
        }
      }
      flashes = flashes.filter((f) => f.age < f.life);
    };

    // -----------------------------------------------------------------
    // Drawing helpers (worlds are monochrome; features come from opacity)
    // -----------------------------------------------------------------
    const circle = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
    };

    const halo = (ctx: CanvasRenderingContext2D, x: number, y: number, r0: number, r1: number, c: RGB, a: number) => {
      const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
      g.addColorStop(0, rgba(c, a));
      g.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = g;
      circle(ctx, x, y, r1);
      ctx.fill();
    };

    // Each world keeps one faint signature hue; every feature is drawn with
    // opacity alone so the colour stays barely-there.
    const PLANET_TINT: Record<Kind, RGB> = {
      earth: hex("#4c7491"), // primordial Hadean/Archean ocean-slate
      mars: hex("#c65a36"),
      jupiter: hex("#bc8458"),
      saturn: hex("#999289"), // desaturated pale silver-taupe (no harsh yellow)
    };
    const monoOf = (p: Planet) => PLANET_TINT[p.kind];
    const TITAN_HAZE = hex("#b89166");
    const LAVA_GLOW = hex("#e05c2e");

    // Opacity ramps from the sunlit limb to the night side
    const nightSide = (ctx: CanvasRenderingContext2D, x: number, y: number, R: number, base: RGB, a: number) => {
      const dx = x - S.x;
      const dy = y - S.y;
      const len = Math.hypot(dx, dy) || 1;
      const lx = x - (dx / len) * R * 0.5;
      const ly = y - (dy / len) * R * 0.5;
      const g = ctx.createRadialGradient(lx, ly, R * 0.05, lx, ly, R * 1.65);
      g.addColorStop(0, rgba(base, 0));
      g.addColorStop(0.45, rgba(base, a * 0.2));
      g.addColorStop(0.75, rgba(base, a * 0.6));
      g.addColorStop(1, rgba(base, a));
      ctx.fillStyle = g;
      circle(ctx, x, y, R);
      ctx.fill();
    };

    const patchX = (p: Patch, now: number) => {
      const u = (((p.offset + now * p.speed) % 2) + 2) % 2 - 1;
      return { u, fore: Math.sqrt(Math.max(0, 1 - u * u)) };
    };

    const drawMoonOrbit = (ctx: CanvasRenderingContext2D, p: Planet, m: MoonSpec) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(m.tilt);
      ctx.setLineDash([1.2, 3]);
      ctx.lineWidth = 0.55;
      ctx.strokeStyle = rgba(pal.ink, 0.1);
      ctx.beginPath();
      ctx.ellipse(0, 0, m.dist * p.size, m.dist * p.size * m.ratio, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    const drawMoon = (ctx: CanvasRenderingContext2D, p: Planet, m: MoonSpec, now: number) => {
      const base = pal.ink;
      const mp = moonPos(p, m, now);
      if (!m.airless) halo(ctx, mp.x, mp.y, m.size * 0.8, m.size * 2.1, TITAN_HAZE, 0.16);
      ctx.fillStyle = rgba(pal.paper, 0.95);
      circle(ctx, mp.x, mp.y, m.size);
      ctx.fill();
      nightSide(ctx, mp.x, mp.y, m.size, base, 0.35);
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = rgba(base, 0.42);
      circle(ctx, mp.x, mp.y, m.size);
      ctx.stroke();
    };

    const SATURN_RINGS = [
      { a: 1.26, w: 0.09, al: 0.14 },
      { a: 1.42, w: 0.13, al: 0.25 },
      { a: 1.6, w: 0.13, al: 0.3 },
      // Cassini Division gap around 1.76
      { a: 1.9, w: 0.11, al: 0.23 },
      { a: 2.08, w: 0.08, al: 0.14 },
    ];

    const drawSaturnRings = (ctx: CanvasRenderingContext2D, p: Planet, back: boolean) => {
      const base = monoOf(p);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-0.35);
      for (const b of SATURN_RINGS) {
        ctx.lineWidth = b.w * p.size;
        ctx.strokeStyle = rgba(base, b.al);
        ctx.beginPath();
        ctx.ellipse(0, 0, b.a * p.size, b.a * p.size * 0.34, 0, back ? Math.PI : 0, back ? Math.PI * 2 : Math.PI);
        ctx.stroke();
      }
      ctx.restore();
    };

    const drawBody = (ctx: CanvasRenderingContext2D, p: Planet, now: number) => {
      const { x, y, size: R } = p;
      const base = monoOf(p);

      if (p.kind === "earth") halo(ctx, x, y, R * 0.95, R * 1.8, base, 0.08);

      // Paper underlay hides orbit lines passing behind the disc
      ctx.fillStyle = rgba(pal.paper, 0.92);
      circle(ctx, x, y, R);
      ctx.fill();

      ctx.save();
      circle(ctx, x, y, R);
      ctx.clip();

      if (p.kind === "earth") {
        // Early (Hadean / Archean) Earth: pale primordial ocean, dark basaltic
        // protocontinents, and subtle pulsing volcanic magma rifts (no modern
        // green continents or bright white ice caps).
        ctx.fillStyle = rgba(base, 0.14);
        ctx.fillRect(x - R, y - R, R * 2, R * 2);

        // Basaltic protocontinent plates rotating slowly
        for (const pt of p.patches) {
          const { u, fore } = patchX(pt, now);
          if (fore < 0.05) continue;
          ctx.fillStyle = rgba(base, 0.22);
          ctx.beginPath();
          ctx.ellipse(
            x + u * R * 1.12,
            y + pt.lat * R,
            pt.size * R * (0.28 + 0.72 * fore),
            pt.size * R * 0.52,
            0.18,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }

        // Faint primordial water-vapor haze band near the sunlit upper hemisphere
        ctx.fillStyle = rgba(pal.paper, 0.32);
        ctx.beginPath();
        ctx.ellipse(x - R * 0.15, y - R * 0.56, R * 0.68, R * 0.22, -0.22, 0, Math.PI * 2);
        ctx.fill();

        // Delicate volcanic lava rifts softly pulsing on the cooling crust
        const rifts = [
          {
            offset: 0.45,
            speed: 0.000018,
            lat: 0.14,
            pts: [[-0.28, -0.06], [-0.05, 0.04], [0.1, -0.14], [0.22, 0.18], [0.34, 0.24]],
            phase: 0.3,
          },
          {
            offset: 1.35,
            speed: 0.000018,
            lat: -0.08,
            pts: [[-0.22, 0.08], [0.0, -0.04], [0.18, 0.06]],
            phase: 2.1,
          },
          {
            offset: 0.85,
            speed: 0.000018,
            lat: 0.62,
            pts: [[-0.24, 0.04], [0.0, -0.05], [0.2, 0.07]],
            phase: 4.0,
          },
        ];
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (const rf of rifts) {
          const u = (((rf.offset + now * rf.speed) % 2) + 2) % 2 - 1;
          const fore = Math.sqrt(Math.max(0, 1 - u * u));
          if (fore < 0.15) continue;
          const pulse = 0.72 + 0.28 * Math.sin(now * 0.0017 + rf.phase);
          // Slightly brighter on the shaded/night half (lower-right away from Sun)
          const nightBoost = 0.7 + 0.55 * clamp((u + rf.lat + 0.6) * 0.6, 0, 1);
          const rx0 = x + u * R * 0.92;
          const ry0 = y + rf.lat * R;

          ctx.beginPath();
          rf.pts.forEach(([dx, dy], idx) => {
            const px = rx0 + dx * R * fore;
            const py = ry0 + dy * R;
            if (idx === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          // Soft magma glow
          ctx.lineWidth = 2.1;
          ctx.strokeStyle = rgba(LAVA_GLOW, 0.16 * fore * pulse * nightBoost);
          ctx.stroke();
          // Fine glowing fissure vein
          ctx.lineWidth = 0.75;
          ctx.strokeStyle = rgba(LAVA_GLOW, 0.46 * fore * pulse * nightBoost);
          ctx.stroke();
        }
      } else if (p.kind === "mars") {
        ctx.translate(x, y);
        ctx.rotate(-0.18);
        ctx.fillStyle = rgba(base, 0.14);
        ctx.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6);

        // Two soft undulating albedo bands (organic lobate Mars terrains, no stark polar cap)
        const drift = now * 0.000022;
        const terrains = [
          { y0: -0.44, thick: 0.42, amp1: 0.13, amp2: 0.07, ph: 0.4, a: 0.15 },
          { y0: 0.42, thick: 0.48, amp1: 0.14, amp2: 0.08, ph: 2.8, a: 0.17 },
        ];
        const steps = 18;
        for (const tr of terrains) {
          ctx.beginPath();
          for (let s = 0; s <= steps; s++) {
            const u = -1.25 + (2.5 * s) / steps;
            const wy =
              tr.y0 -
              tr.thick * 0.5 +
              Math.sin(u * 2.7 + tr.ph + drift) * tr.amp1 +
              Math.cos(u * 5.6 - tr.ph + drift * 1.4) * tr.amp2;
            if (s === 0) ctx.moveTo(u * R, wy * R);
            else ctx.lineTo(u * R, wy * R);
          }
          for (let s = steps; s >= 0; s--) {
            const u = -1.25 + (2.5 * s) / steps;
            const wy =
              tr.y0 +
              tr.thick * 0.5 +
              Math.sin(u * 2.5 + tr.ph + 1.1 + drift) * tr.amp1 * 0.8;
            ctx.lineTo(u * R, wy * R);
          }
          ctx.closePath();
          ctx.fillStyle = rgba(base, tr.a);
          ctx.fill();
        }

        // Subtle impact craters rotating slowly across the disc
        const craters = [
          { lat: -0.66, offset: 0.25, rx: 0.19, ry: 0.11 },
          { lat: 0.12, offset: 1.55, rx: 0.13, ry: 0.11 },
          { lat: 0.56, offset: 0.82, rx: 0.16, ry: 0.13 },
          { lat: 0.4, offset: 1.82, rx: 0.11, ry: 0.14 },
        ];
        for (const cr of craters) {
          const u = (((cr.offset + now * 0.000024) % 2) + 2) % 2 - 1;
          const fore = Math.sqrt(Math.max(0, 1 - u * u));
          if (fore > 0.18) {
            ctx.fillStyle = rgba(base, 0.16 * fore);
            ctx.beginPath();
            ctx.ellipse(u * R * 0.9, cr.lat * R, cr.rx * R * fore, cr.ry * R, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 0.45;
            ctx.strokeStyle = rgba(base, 0.26 * fore);
            ctx.stroke();
          }
        }
      } else if (p.kind === "jupiter") {
        ctx.translate(x, y);
        ctx.rotate(-0.14);
        ctx.fillStyle = rgba(base, 0.12);
        ctx.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6);

        // Soft undulating cloud bands (organic waves instead of rigid straight stripes)
        const waveDrift = now * 0.000025;
        const wavyBands = [
          { y0: -0.54, thick: 0.24, amp: 0.09, freq: 2.4, ph: 0.2, a: 0.14 },
          { y0: -0.02, thick: 0.21, amp: 0.11, freq: 2.1, ph: 2.0, a: 0.16 },
          { y0: 0.52, thick: 0.25, amp: 0.09, freq: 2.3, ph: 4.1, a: 0.14 },
        ];
        const steps = 18;
        for (const b of wavyBands) {
          ctx.beginPath();
          for (let s = 0; s <= steps; s++) {
            const u = -1.25 + (2.5 * s) / steps;
            const wy = b.y0 - b.thick * 0.5 + Math.sin(u * b.freq + b.ph + waveDrift) * b.amp;
            if (s === 0) ctx.moveTo(u * R, wy * R);
            else ctx.lineTo(u * R, wy * R);
          }
          for (let s = steps; s >= 0; s--) {
            const u = -1.25 + (2.5 * s) / steps;
            const wy = b.y0 + b.thick * 0.5 + Math.sin(u * b.freq + b.ph + 0.5 + waveDrift) * b.amp;
            ctx.lineTo(u * R, wy * R);
          }
          ctx.closePath();
          ctx.fillStyle = rgba(base, b.a);
          ctx.fill();
        }

        // Soft oval atmospheric eddies (including the Great Red Spot) drifting along the waves
        const eddies = [
          { lat: -0.52, offset: 0.35, speed: 0.000032, rx: 0.22, ry: 0.09, a: 0.18 },
          { lat: 0.04, offset: 1.45, speed: 0.000028, rx: 0.16, ry: 0.075, a: 0.15 },
          { lat: 0.48, offset: 0.9, speed: 0.000035, rx: 0.2, ry: 0.085, a: 0.17 },
        ];
        for (const ed of eddies) {
          const u = (((ed.offset + now * ed.speed) % 2) + 2) % 2 - 1;
          const fore = Math.sqrt(Math.max(0, 1 - u * u));
          if (fore > 0.12) {
            ctx.fillStyle = rgba(base, ed.a * fore);
            ctx.beginPath();
            ctx.ellipse(u * R * 0.92, ed.lat * R, ed.rx * R * fore, ed.ry * R, -0.08, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else {
        ctx.translate(x, y);
        ctx.rotate(-0.35);
        ctx.fillStyle = rgba(base, 0.12);
        ctx.fillRect(-R * 1.3, -R * 1.3, R * 2.6, R * 2.6);
        const saturnBands = [
          { y: -0.52, h: 0.13, a: 0.09 },
          { y: -0.18, h: 0.14, a: 0.12 },
          { y: 0.16, h: 0.17, a: 0.14 },
          { y: 0.54, h: 0.14, a: 0.1 },
        ];
        for (const b of saturnBands) {
          ctx.fillStyle = rgba(base, b.a);
          ctx.fillRect(-R * 1.3, b.y * R - (b.h * R) / 2, R * 2.6, b.h * R);
        }
      }
      ctx.restore();

      nightSide(ctx, x, y, R, base, 0.4);
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = rgba(base, pal.dark ? 0.36 : 0.42);
      circle(ctx, x, y, R);
      ctx.stroke();
    };

    const drawPlanet = (ctx: CanvasRenderingContext2D, p: Planet, now: number) => {
      for (const m of p.moons) if (m.orbitPath) drawMoonOrbit(ctx, p, m);
      const front: MoonSpec[] = [];
      for (const m of p.moons) {
        if (moonPos(p, m, now).front) front.push(m);
        else drawMoon(ctx, p, m, now);
      }
      if (p.kind === "saturn") drawSaturnRings(ctx, p, true);
      drawBody(ctx, p, now);
      if (p.kind === "saturn") drawSaturnRings(ctx, p, false);
      for (const m of front) drawMoon(ctx, p, m, now);
    };

    const drawRock = (ctx: CanvasRenderingContext2D, tr: Transfer) => {
      const { x, y } = tr.pos;
      if (tr.heat > 0.01) halo(ctx, x, y, 0, 4 + tr.heat * 7, WARM, 0.45 * tr.heat);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(tr.rot);
      ctx.beginPath();
      tr.shape.forEach((m, i) => {
        const a = (i / tr.shape.length) * Math.PI * 2;
        const rr = 2.6 * scale * m;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      });
      ctx.closePath();
      ctx.fillStyle = rgba(pal.ink, 0.55);
      ctx.fill();
      ctx.restore();
      // Sunlit rim
      const sunAng = Math.atan2(S.y - y, S.x - x);
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = rgba(SUN, 0.45);
      ctx.beginPath();
      ctx.arc(x, y, 2.4 * scale, sunAng - 1, sunAng + 1);
      ctx.stroke();
      // Spores riding inside, shielded from UV
      ctx.fillStyle = rgba(lifeCol(), 0.85);
      circle(ctx, x, y, 0.85);
      ctx.fill();
    };

    const draw = (now: number) => {
      const ctx = liveCanvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = alphaScale;
      ctx.translate(smoothX * 12, smoothY * 8);
      ctx.lineCap = "round";

      const rE = planets[0].orbitR;
      // Two-layer G2V solar corona: pearlescent warm-white core fading into soft champagne
      halo(ctx, S.x, S.y, 0, rE * 0.85, SUN, pal.dark ? 0.13 : 0.16);
      halo(ctx, S.x, S.y, 0, rE * 0.42, SUN_CORE, pal.dark ? 0.14 : 0.18);

      // Faint contour rings
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = rgba(pal.ink, 0.045);
      for (const r of minorRings) {
        ctx.beginPath();
        ctx.ellipse(S.x, S.y, r, r * SQUASH, TILT, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Asteroid belt edges
      ctx.save();
      ctx.setLineDash([2, 6]);
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = rgba(tone(0.5), 0.09);
      for (const r of [beltIn, beltOut]) {
        ctx.beginPath();
        ctx.ellipse(S.x, S.y, r, r * SQUASH, TILT, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Coloured planetary orbits with a travelling glint
      for (const p of planets) {
        const col = tone(p.ringTone);
        const r = p.orbitR;
        ctx.lineWidth = 4;
        ctx.strokeStyle = rgba(col, 0.035);
        ctx.beginPath();
        ctx.ellipse(S.x, S.y, r, r * SQUASH, TILT, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 1.05;
        ctx.strokeStyle = rgba(col, pal.dark ? 0.3 : 0.24);
        ctx.stroke();

        const span = p.arc[1] - p.arc[0];
        if (span > 0.001) {
          const head = p.arc[0] + p.glint * span;
          const len = 90 / r;
          const segs = 12;
          ctx.lineWidth = 1.5;
          for (let k = 0; k < segs; k++) {
            const a0 = head - len + (len * k) / segs;
            const a1 = head - len + (len * (k + 1)) / segs;
            ctx.strokeStyle = rgba(col, 0.45 * Math.pow((k + 1) / segs, 2));
            ctx.beginPath();
            ctx.ellipse(S.x, S.y, r, r * SQUASH, TILT, a0, a1);
            ctx.stroke();
          }
        }
      }

      // Cosmic dust: small square grains like the reference, plus belt rocks
      for (const d of dust) {
        ctx.globalAlpha = alphaScale * d.alpha * d.fade;
        ctx.fillStyle = d.col;
        if (d.kind === "belt") {
          circle(ctx, d.x, d.y, d.size);
          ctx.fill();
        } else {
          ctx.fillRect(d.x - d.size / 2, d.y - d.size / 2, d.size, d.size);
        }
      }
      ctx.globalAlpha = alphaScale;

      // Planned transfer orbits (dashed, ahead of the rock)
      for (const tr of transfers) {
        if (tr.stage !== "transit") continue;
        const p0 = Math.min(1, tr.t / tr.duration);
        ctx.save();
        ctx.setLineDash([2, 5]);
        ctx.lineWidth = 0.75;
        ctx.strokeStyle = rgba(lifeCol(), 0.14 * Math.sqrt(1 - p0));
        ctx.beginPath();
        for (let k = 0; k <= 24; k++) {
          const pt = transferPoint(tr, p0 + ((1 - p0) * k) / 24, now);
          if (k === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Impactors and meteoroids (drawn before planets so they emerge from
      // and vanish behind the discs)
      for (const tr of transfers) {
        if (tr.stage === "impact") {
          const donor = planets[tr.from];
          const q = Math.min(1, tr.t / IMPACT_MS);
          const sa = tr.limbAngle + 0.55;
          const sx = donor.x + Math.cos(sa) * (donor.size + 70);
          const sy = donor.y + Math.sin(sa) * (donor.size + 70);
          const ex = donor.x + Math.cos(tr.limbAngle) * donor.size;
          const ey = donor.y + Math.sin(tr.limbAngle) * donor.size;
          for (let k = 0; k < 4; k++) {
            const qq = Math.max(0, q - k * 0.07);
            const x = sx + (ex - sx) * qq * qq;
            const y = sy + (ey - sy) * qq * qq;
            ctx.fillStyle = rgba(pal.ink, k === 0 ? 0.6 : 0.26 - k * 0.05);
            circle(ctx, x, y, k === 0 ? 1.3 : 0.7);
            ctx.fill();
          }
        } else {
          drawRock(ctx, tr);
        }
      }

      // Rock fragments from impacts (both bound fallback chunks and escaping crustal ejecta)
      for (const d of debris) {
        const fade = d.escape ? 1 : Math.min(1, (d.life - d.age) / (d.life * 0.35));
        const fin = Math.min(1, d.age / 100);
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(d.rot);
        ctx.beginPath();
        d.shape.forEach((m, i) => {
          const a = (i / d.shape.length) * Math.PI * 2;
          const rr = d.size * m;
          if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        });
        ctx.closePath();
        ctx.fillStyle = rgba(pal.ink, (d.escape ? 0.52 : 0.46) * fade * fin);
        ctx.fill();
        ctx.restore();
        if (d.escape) {
          const sunAng = Math.atan2(S.y - d.y, S.x - d.x);
          ctx.lineWidth = 0.6;
          ctx.strokeStyle = rgba(SUN, 0.35 * fin);
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.size * 0.9, sunAng - 0.9, sunAng + 0.9);
          ctx.stroke();
        }
      }

      for (const p of planets) drawPlanet(ctx, p, now);

      for (const s of sparks) {
        const life = 1 - s.age / s.life;
        const fin = s.fadeIn > 0 ? Math.min(1, s.age / s.fadeIn) : 1;
        ctx.fillStyle = rgba(s.col, s.alpha * life * fin);
        circle(ctx, s.x, s.y, s.size);
        ctx.fill();
      }

      for (const f of flashes) {
        const k = 1 - f.age / f.life;
        halo(ctx, f.x, f.y, 0, f.size * (1.4 - k * 0.4), WARM, 0.5 * k);
      }

      for (const r of ripples) {
        const prog = r.r / r.max;
        ctx.lineWidth = 0.9;
        ctx.strokeStyle = rgba(lifeCol(), r.alpha * (1 - prog) * (1 - prog));
        circle(ctx, r.x, r.y, r.r);
        ctx.stroke();
      }

      ctx.globalAlpha = 1;
    };

    // -----------------------------------------------------------------
    // Loop, visibility, theme and resize handling
    // -----------------------------------------------------------------
    let rafId = 0;
    let last = 0;
    let simTime = 0;
    const loop = (now: number) => {
      // Advance a private clock by a capped step, so returning to the tab
      // resumes smoothly instead of jumping ahead by the time spent away.
      const dt = last ? Math.min(now - last, 34) : 16.7;
      last = now;
      simTime += dt;
      update(dt, simTime);
      draw(simTime);
      rafId = requestAnimationFrame(loop);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (!reduceMotion && !rafId) {
        last = 0;
        rafId = requestAnimationFrame(loop);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    const idle =
      (window as Window & { requestIdleCallback?: (cb: () => void) => number }).requestIdleCallback ||
      ((cb: () => void) => window.setTimeout(cb, 40));
    idle(renderStatic);

    const still = () => {
      update(0, 0);
      draw(0);
    };

    if (reduceMotion) still();
    else rafId = requestAnimationFrame(loop);

    const themeObserver = new MutationObserver(() => {
      readPalette();
      recolorDust();
      renderStatic();
      if (reduceMotion) still();
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    let resizeTimer = 0;
    const handleResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        layout();
        renderStatic();
        if (reduceMotion) still();
      }, 220);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      themeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pointermove", handlePointer);
      window.removeEventListener("resize", handleResize);
      window.clearTimeout(resizeTimer);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none overflow-hidden select-none transition-opacity duration-500 ${
        subtle ? "opacity-40" : "opacity-100"
      }`}
    >
      {/* Soft multi-hue nebula washes */}
      <div className="absolute -inset-[8%] turing-wash-layer" />

      {/* Centre-attenuated orrery so the reading column stays clean */}
      <div className="absolute inset-0 turing-center-mask">
        <canvas
          ref={staticCanvasRef}
          className="absolute -left-[8%] -top-[8%] w-[116%] h-[116%] opacity-0 transition-opacity duration-1000 turing-field-drift"
        />
        <canvas ref={liveCanvasRef} className="absolute inset-0 w-full h-full" />
      </div>
    </div>
  );
}
