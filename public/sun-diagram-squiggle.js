/**
 * Shared “hand-drawn” squiggle paths for annual sun diagrams (sun.html + sun2.html).
 * Depends on nothing; exposes window.kusvalgusSunDiagram.
 */
(function (global) {
  'use strict';

  /** Deterministic PRNG for stable squiggles across re-renders. */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function next() {
      a += 0x6d2b79f5;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * White squiggle strokes per angular bin; opacity from litCount[i] / safeMaxLit
   * (same mapping as former filled wedges).
   */
  function buildAnnualSunSquigglePaths(opts) {
    const {
      binCount,
      binSize,
      radius,
      litCount,
      safeMaxLit,
      polarToXY,
      rInner = 16,
      stroke = '#ffffff',
      opacityFloor = 0.05,
    } = opts;
    const rOuter = radius;

    function squiggleRaysForWedge(binIndex, startDeg, endDeg, opacity) {
      const rand = mulberry32((binIndex + 1) * 1103 + binCount * 17);
      const wedgeW = endDeg - startDeg;
      const margin = Math.max(0.12, wedgeW * 0.08);
      const lo = startDeg + margin;
      const hi = endDeg - margin;
      if (hi <= lo) return '';

      const rel = litCount[binIndex] / safeMaxLit;
      const numRays = rel > 0.55 ? 3 : rel > 0.2 ? 2 : 1;
      const nSteps = 11 + (binIndex % 5);
      let out = '';

      for (let rj = 0; rj < numRays; rj++) {
        const slotT = (rj + 0.5) / numRays;
        const baseAng = lo + slotT * (hi - lo);
        const phase = binIndex * 0.37 + rj * 1.7;
        let d = '';
        for (let s = 0; s <= nSteps; s++) {
          const u = s / nSteps;
          const radialWobble =
            Math.sin(u * Math.PI * 11 + phase) * 1.8 + Math.sin(u * Math.PI * 4.3 + binIndex) * 0.9;
          const rr = rInner + u * (rOuter - rInner) + radialWobble;
          const angWobble =
            Math.sin(u * Math.PI * (5 + (binIndex % 3)) + phase) * wedgeW * 0.42 +
            Math.sin(u * Math.PI * 14 + rj) * wedgeW * 0.12 +
            (rand() - 0.5) * wedgeW * 0.08;
          let ang = baseAng + angWobble;
          ang = Math.max(lo, Math.min(hi, ang));
          const p = polarToXY(rr, ang);
          d += s === 0 ? `M ${p.x.toFixed(2)} ${p.y.toFixed(2)}` : ` L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
        }
        const sw = 4.2 + (binIndex % 4) * 0.45 + rj * 0.35;
        out += `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity.toFixed(3)}" />`;
      }
      return out;
    }

    return Array.from({ length: binCount })
      .map((_, i) => {
        if (!(litCount[i] > 0)) return '';
        const startDeg = i * binSize;
        const endDeg = (i + 1) * binSize;
        const opacity = Math.max(opacityFloor, Math.min(1, litCount[i] / safeMaxLit));
        return squiggleRaysForWedge(i, startDeg, endDeg, opacity);
      })
      .join('');
  }

  /**
   * Hand-drawn shadow texture for dark wedges.
   * Keeps the same dark arc geometry, but fills it with clipped scribble strokes.
   */
  function buildDarkShadowSketch(opts) {
    const { darkArcs, center, radius, polarToXY, seedBase = 9001 } = opts;
    if (!Array.isArray(darkArcs) || !darkArcs.length) return '';

    let defs = '';
    let fills = '';

    darkArcs.forEach((arc, arcIndex) => {
      const startDeg = Number(arc.startDeg);
      const endDeg = Number(arc.endDeg);
      if (!Number.isFinite(startDeg) || !Number.isFinite(endDeg)) return;

      const start = polarToXY(radius, startDeg);
      const end = polarToXY(radius, endDeg);
      let sweep = endDeg - startDeg;
      if (sweep < 0) sweep += 360;
      const largeArc = sweep > 180 ? 1 : 0;
      const clipId = `darkSketchClip_${seedBase}_${arcIndex}`;
      const wedgePath = `M ${center} ${center} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
      defs += `<clipPath id="${clipId}"><path d="${wedgePath}" /></clipPath>`;

      const rand = mulberry32(seedBase + arcIndex * 1571 + Math.round(startDeg * 10));
      const span = Math.max(2, sweep);
      const lanes = Math.max(6, Math.min(16, Math.round(span / 14)));
      let strokes = '';

      for (let lane = 0; lane < lanes; lane++) {
        const tLane = lanes === 1 ? 0.5 : lane / (lanes - 1);
        const baseAng = startDeg + span * tLane;
        const phase = arcIndex * 1.13 + lane * 0.89;
        const steps = 9 + (lane % 4);
        let d = '';
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const rr =
            12 +
            u * (radius - 12) +
            Math.sin(u * Math.PI * 10 + phase) * 1.5 +
            (rand() - 0.5) * 2.2;
          const ang =
            baseAng +
            Math.sin(u * Math.PI * (4 + (lane % 3)) + phase) * Math.min(5.6, span * 0.3) +
            (rand() - 0.5) * Math.min(2.8, span * 0.2);
          const p = polarToXY(rr, ang);
          d += s === 0 ? `M ${p.x.toFixed(2)} ${p.y.toFixed(2)}` : ` L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
        }
        const sw = 3.2 + (lane % 3) * 0.45;
        const op = 0.5 + (rand() - 0.5) * 0.12;
        strokes += `<path d="${d}" fill="none" stroke="#0a0a0a" stroke-width="${sw.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round" opacity="${Math.max(0.35, Math.min(0.62, op)).toFixed(3)}" />`;
      }

      // Add a subtle soft base so shadows still read as one shape.
      fills += `<g clip-path="url(#${clipId})"><path d="${wedgePath}" fill="#000000" fill-opacity="0.18" />${strokes}</g>`;
    });

    return defs ? `<defs>${defs}</defs>${fills}` : fills;
  }

  global.kusvalgusSunDiagram = {
    mulberry32,
    buildAnnualSunSquigglePaths,
    buildDarkShadowSketch,
  };
})(typeof window !== 'undefined' ? window : globalThis);
