// A wooden wheel lifts a river into an aqueduct, and the water is followed to the fields.
// From https://islam.museum, where it runs live. MIT.
import * as K from "../kit.js";

export default {
  id: "waterwheel",
  pages: 6,
  still: 0.1,
  sideways: true,
  colors: {
    STONE: "#e4d2aa",
    SHADE: "#c6aa7a",
    EDGE: "#a2824f",
    WOOD: "#5b3c26",
    WATER: "#35aabb",
    FOAM: "#e9f8f8",
    WALL: "#f3e9d2",
    TREE: "#3d6a4c",
    TILE: "#3f8f96",
    OLD: "#d3b98c",
    SKY: [[0, "#b7a6d2"], [0.16, "#9cc4de"], [1, "#93c6da"]],
    LOW: [[0, "#fdd3a2"], [0.16, "#f6e8cc"], [1, "#eef2da"]],
    FAR: [[0, "#c3a5b8"], [0.2, "#b9cfc6"], [0.74, "#b9cfc6"], [0.9, "#a8d0a0"]],
    MID: [[0, "#b98f8e"], [0.2, "#cfc6a0"], [0.74, "#cfc6a0"], [0.9, "#98c27c"]],
    LAND: [[0, "#c9a877"], [0.74, "#c9a877"], [0.9, "#8cb86a"]],
    RIVER: [[0, "#6a7fae"], [0.14, "#4c93a8"], [1, "#4c93a8"]]
  },
  captions: [
    { from: 0, to: 0.085, at: "top", shade: true },
    { from: 0.13, to: 0.3, at: "top", small: true, shade: true },
    { from: 0.4, to: 0.53, at: "top", small: true, shade: true },
    { from: 0.57, to: 0.7, at: "top", small: true, shade: true },
    { from: 0.77, to: 0.915, at: "top", small: true, shade: true },
    { from: 0.945, to: 1, at: "mid" },
  ],
  build(S) {
    const { STONE, SHADE, EDGE, WOOD, WATER, FOAM, WALL, TREE, TILE, OLD, SKY, LOW, FAR, MID, LAND, RIVER } = S.colors;
    var f = K.f, P = K.P, R = K.R, Ci = K.Ci, Ln = K.Ln, St = K.St, TAU = K.TAU;
    var GY = 770, WY = 800, CY = 590, RD = 220, HALF = 256, CH = 410, PER = 180, TOWN = 2610, COURT = 3510, SPOUT = 3960, FIELD = 4410, END = 5250;
    // Hills that repeat every W, drawn twice, so the layer can wrap round as the land slides.
    function hills(W, y, amp, seed) {
      var r = K.rng(seed), a = r() * TAU, b = r() * TAU, s = "M0 1000", i, x;
      for (i = 0; i <= 80; i++) { x = W * i / 40; s += "L" + f(x) + " " + f(y + amp * (0.65 * Math.sin(x / W * TAU + a) + 0.35 * Math.sin(x / W * TAU * 3 + b))); }
      return P(s + "V1000Z", "currentColor");
    }
    // n bays of the aqueduct. The water in its channel is a rect whose width the scene sets as the water arrives.
    function arcade(n) {
      var w = n * PER, holes = "", s = "", i;
      for (i = 0; i < n; i++) holes += K.arch((i + 0.5) * PER, GY + 6, 124, GY - CH - 50, "round");
      for (i = 0; i <= n; i++) s += R(i * PER - 32, CH + 116, 64, 8, SHADE);
      return P("M0 " + (CH + 4) + "h" + w + "V" + (GY + 6) + "H0Z" + holes, STONE, 'fill-rule="evenodd"') + s + R(0, CH + 4, w, 9, EDGE, 'opacity=".35"') + R(0, CH - 8, w, 14, SHADE) + R(0, CH - 16, 0, 9, WATER, 'data-w="' + w + '"');
    }
    function trees(r, x0, x1, step) {
      var s = "", x;
      for (x = x0; x < x1; x += step * (0.6 + r() * 0.8)) s += r() > 0.45 ? K.palm(x, GY + 4, 170 + r() * 120, r() - 0.5, TREE) : K.cypress(x, GY + 4, 170 + r() * 90, TREE);
      return s;
    }
    // The wheel round (HALF, HALF): a double rim, a web of sixteen crossing spokes, a paddle and a clay pot at every step.
    function wheel() {
      var s = Ci(HALF, HALF, RD, "none", St(WOOD, 11)) + Ci(HALF, HALF, RD - 28, "none", St(WOOD, 5)) + Ci(HALF, HALF, 42, "none", St(WOOD, 7)) + Ci(HALF, HALF, 17, WOOD), i, a;
      function ray(t, r0, r1, col, sw) { return Ln(HALF + Math.cos(t) * r0, HALF + Math.sin(t) * r0, HALF + Math.cos(t) * r1, HALF + Math.sin(t) * r1, col, sw); }
      for (i = 0; i < 16; i++) {
        a = i * TAU / 16;
        s += Ln(HALF + Math.cos(a) * RD, HALF + Math.sin(a) * RD, HALF + Math.cos(a + 2.356) * RD, HALF + Math.sin(a + 2.356) * RD, WOOD, 4.5) + ray(a + 0.196, RD + 6, RD + 28, "#7d5837", 9) + (i % 2 ? ray(a + 0.196, 42, 86, WOOD, 5) : "") +
          K.G(R(-13, -9, 24, 18, "#b5633f", 'rx="6"') + R(9, -6, 7, 12, "#8a452b", 'rx="2"'), "translate(" + f(HALF + Math.cos(a) * (RD + 17)) + " " + f(HALF + Math.sin(a) * (RD + 17)) + ") rotate(" + f(a * 360 / TAU - 90) + ")");
      }
      return s;
    }
        var W = S.W, half = W / 2, lead = W * 0.24, C0 = W >= 1300 ? -W * 0.1 : 0, RW = half - C0 + 330, FW = END + half + 40 - FIELD, r = K.rng(4390), i, x, h, s, col = {};
        if (S.rtl) S.el.style.transform = "scaleX(-1)";
        S.tone("light");
        var sun = S.layer({ w: 300, h: 300, html: '<defs><radialGradient id="' + S.uid + '-s"><stop offset="0" stop-color="#fff6d8"/><stop offset=".3" stop-color="#ffe0a0" stop-opacity=".7"/><stop offset="1" stop-color="#ffe0a0" stop-opacity="0"/></radialGradient></defs>' + Ci(150, 150, 148, "url(#" + S.uid + "-s)") + Ci(150, 150, 36, "#fff6d8") });
        var far = S.layer({ w: 2 * W, html: hills(W, 640, 46, 11) }), mid = S.layer({ w: 2 * W, html: hills(W, 716, 26, 12) });
        s = ""; for (i = 0; i < 22; i++) { x = r() * W; h = 30 + r() * 180; s += "M" + f(x) + " " + f(h) + "h" + f(20 + r() * 50) + "M" + f(x + W) + " " + f(h) + "h" + f(20 + r() * 50); }
        var land = S.layer({ w: 2 * W, h: 240, html: R(0, 0, 2 * W, 240, "currentColor") + P(s, "none", St("#000000", 3, ' opacity=".1"')) });
        var stations = [[-90, trees(r, 420, 880, 190) + arcade(5)], [810, trees(r, 60, 880, 210) + arcade(5)], [1710, trees(r, 60, 760, 210) + arcade(5)]];
        // the town: a domed hall and two towers behind the arches, whitewashed houses in front, a gate tower where the water comes in
        s = K.tower(250, GY, 46, 470, "dome", OLD) + K.tower(770, GY, 42, 420, "spire", OLD) + R(400, CH - 40, 250, 400, OLD) + P(K.dome(525, CH - 40, 210, 120, "point"), TILE) + K.finial(525, CH - 156, 40, "#c5a059") + arcade(5);
        for (x = 110; x < 860; x += h + 8) {
          h = 84 + r() * 70; i = 80 + r() * 90;
          s += (r() > 0.5 ? P(K.dome(x + h / 2, GY - i, h * 0.56, h * 0.3, "round"), OLD, St(EDGE, 1.5)) : "") + R(x, GY - i, h, i + 6, WALL, St(EDGE, 1.5)) + P(K.arch(x + h * 0.3, GY + 6, 20, 46, "pointed"), "#7a5636") + P(K.arch(x + h * 0.72, GY - i * 0.45, 12, 24, "round"), "#8fa9a6");
        }
        s += R(-26, CH - 66, 100, GY - CH + 72, SHADE, St(EDGE, 2)) + P(K.arch(24, CH + 30, 26, 56, "pointed"), "#7a6248"); for (x = -26; x < 70; x += 26) s += R(x, CH - 82, 16, 16, SHADE, St(EDGE, 2));
        stations.push([TOWN, s]);
        // the courtyard: the aqueduct ends at a water tower, the water drops to a floor channel and rises again in the fountain
        s = arcade(2) + R(360, CH - 44, 92, GY - CH + 50, STONE, St(EDGE, 2)) + P(K.dome(406, CH - 44, 96, 50, "round"), TILE) + R(450, CH + 70, 14, 10, EDGE) +
          P("M462 " + (CH + 76) + "q14 6 14 34V" + (GY + 14), "none", St(WATER, 7, ' data-fall="" opacity="0"')) +
          P(K.dome(720, 520, 190, 120, "point"), TILE) + K.finial(720, 402, 40, "#c5a059") + R(520, 500, 400, GY - 494, WALL, St(EDGE, 2)) + R(520, 500, 400, 24, "#2a8a90");
        for (i = 0; i < 4; i++) s += P(K.arch(570 + i * 100, GY + 6, 70, 196, "pointed"), "#44707c") + P(K.khatim(570 + i * 100, 512, 8, 0), "#e3c27a");
        s += K.cypress(506, GY + 6, 290, "#2f5a44") + K.cypress(934, GY + 6, 290, "#2f5a44") + R(486, GY, 440, 240, "#eee3cb") + P("M486 " + (GY + 46) + "h440M486 " + (GY + 110) + "h440", "none", St(EDGE, 1.5, ' opacity=".4"')) +
          R(476, GY + 12, 0, 9, WATER, 'data-w="424"') + R(626, GY - 20, 188, 30, STONE, St(EDGE, 2)) + R(634, GY - 20, 172, 7, WATER) + R(713, GY - 74, 14, 54, STONE, St(EDGE, 1.5)) + P("M674 " + (GY - 92) + "h92q-8 22 -46 22t-46 -22Z", STONE, St(EDGE, 2));
        stations.push([COURT, s]);
        // the fields: the channel from the courtyard feeds two more, with trees along the far edge
        s = ""; for (x = 150; x < FW; x += 70 + r() * 90) s += r() > 0.5 ? K.palm(x, GY + 4, 150 + r() * 110, r() - 0.5, TREE) : Ci(x, GY - 46, 38 + r() * 16, "#4f8a5e") + Ln(x, GY + 4, x, GY - 30, WOOD, 6);
        stations.push([FIELD, s + '<g data-ch="" opacity="0">' + R(0, GY + 12, FW, 9, WATER) + R(150, GY + 80, FW, 13, WATER) + R(250, GY + 164, FW, 19, WATER) + P("M60 " + (GY + 16) + "L156 " + (GY + 86) + "L260 " + (GY + 173), "none", St(WATER, 11)) + "</g>"]);
        stations = stations.map(function (q) { var L = S.layer({ w: q[0] === FIELD ? FW : 900, html: q[1] }); return { x: q[0], L: L, w: L.qa("[data-w]") }; });
        var fall = stations[4].L.q("[data-fall]"), chan = stations[5].L.q("[data-ch]");
        var jet = S.layer({ w: 140, h: 200, html: P("M70 200V34M70 40C44 22 22 70 26 176M70 40C96 22 118 70 114 176M70 70C56 60 44 96 46 180M70 70C84 60 96 96 94 180", "none", St(FOAM, 5)) + Ci(70, 30, 7, FOAM) });
        s = ""; for (i = 0; i < 3; i++) for (x = 20 + i * 9; x < FW; x += 30 + i * 8) { h = 15 + i * 6; s += "M" + x + " " + (62 + i * 82) + "l-6 -" + h + "m6 " + h + "v-" + (h + 5) + "m0 " + (h + 5) + "l6 -" + h; }
        var crops = S.layer({ w: FW, h: 240, html: P(s, "none", St("#2f7a3e", 3.5)) });
        var wh = S.layer({ w: 2 * HALF, h: 2 * HALF, html: wheel() });
        // water tipping from the pots at the top into the channel, drips down the rising side, foam at the waterline
        var spill = S.layer({ w: 2 * HALF, h: 2 * HALF, html: P("M296 44q-8 20 -4 44M334 54q-8 14 -4 34M370 68q-6 8 -4 20", "none", St(FOAM, 6)) + P("M494 180v34M500 256v40M492 330v34M472 400v30", "none", St(FOAM, 3.5, ' opacity=".8"')) + P("M130 470q20 -16 40 0q20 -14 44 0M300 470q22 -16 44 0q18 -12 36 0", "none", St(FOAM, 5)) });
        s = P(K.ridge(RW, 12, 7, 31, 34), "#6f9a6c") + R(0, 30, RW, 220, "currentColor", 'opacity=".9"');
        for (i = 0; i < 30; i++) { x = r() * RW; h = 44 + r() * 190; s += Ln(x, h, x + 30 + r() * 70, h, FOAM, 2.5, 'opacity="' + f(0.2 + r() * 0.3) + '"'); }
        s += P("M" + RW + " 0h-50c-40 4 -70 20 -90 44c-20 70 -60 150 -130 206H" + RW + "Z", "#c9a877") + P("M" + (RW - 150) + " 40l-8 -70m20 70l2 -84m10 84l12 -64M" + (RW - 186) + " 48l-10 -56m20 56l4 -70", "none", St("#4a7a4e", 4));
        var river = S.layer({ w: RW, h: 250, html: s });
        var spark = S.layer({ w: 300, h: 16, html: P("M20 8h30M90 8h40M170 8h44M240 8h34", "none", St(FOAM, 3.5, ' opacity=".75"')) + Ci(292, 8, 7, FOAM) });
        function tint(L, k, v) { if (col[k] !== v) { col[k] = v; L.el.style.color = v; } }
        function set(el, k, v) { if (el["_" + k] !== v) { el["_" + k] = v; el.setAttribute(k, v); } }
        return {
          update: function (p) {
            var cam = K.lerp(C0, END, K.io(K.seg(p, 0.09, 0.86))), ox = half - cam, d = (cam + lead) * K.io(K.seg(p, 0.015, 0.1)), g = K.io(K.seg(p, 0.75, 0.9)), a = -p * 1700, t = a * TAU / 360, q, j, sx, e;
            S.bg("linear-gradient(" + K.ramp(SKY, p) + " 0%," + K.ramp(LOW, p) + " 72%)");
            sun.t(W * 0.16 - 150 + p * W * 0.1, K.lerp(600, 130, K.out(K.seg(p, 0, 0.5))) - 150, 1, 1 - K.seg(p, 0.9, 0.95));
            tint(far, "far", K.ramp(FAR, p)); far.t(-((cam - C0) * 0.08 % W), 0, 1, 1);
            tint(mid, "mid", K.ramp(MID, p)); mid.t(-((cam - C0) * 0.2 % W), 0, 1, 1);
            tint(land, "land", K.ramp(LAND, p)); land.t(-((cam - C0) % W), GY, 1, 1);
            for (i = 0; i < stations.length; i++) {
              q = stations[i]; sx = q.x + ox;
              if (sx > W + 40 || sx + q.L.w < -40) { q.L.t(0, 0, 1, 0); continue; }
              q.L.t(sx, 0, 1, 1);
              // the channel fills as the water arrives; the floor channel of the courtyard fills after the fountain has risen
              for (j = 0; j < q.w.length; j++) { e = i === 4 && j ? d - 856 : d; set(q.w[j], "width", String(Math.round(K.clamp(e - q.x, 0, +q.w[j].getAttribute("data-w"))))); }
            }
            set(fall, "opacity", K.seg(d, SPOUT, SPOUT + 50).toFixed(2)); set(chan, "opacity", K.seg(d - 380, FIELD - 20, FIELD + 260).toFixed(2));
            sx = COURT + 720 + ox; if (sx > W + 80 || sx < -80) jet.t(0, 0, 1, 0); else jet.zoom(0.25 + 0.75 * K.out(K.seg(d, SPOUT + 60, SPOUT + 420)), 70, 200, sx, GY - 88, K.seg(d, SPOUT + 50, SPOUT + 110));
            crops.t(FIELD + ox, GY + 8 + (1 - g) * 16, 1, g);
            if (ox < -HALF - 40) { wh.t(0, 0, 1, 0); spill.t(0, 0, 1, 0); }
            else { wh.t(ox - HALF * (Math.cos(t) - Math.sin(t)), CY - HALF * (Math.sin(t) + Math.cos(t)), 1, 1, a); spill.t(ox - HALF, CY - HALF, 1, K.seg(p, 0.004, 0.03) * (0.72 + 0.28 * Math.sin(t * 16))); }
            tint(river, "river", K.ramp(RIVER, p)); sx = ox - RW + 330; if (sx + RW < -20) river.t(0, 0, 1, 0); else river.t(sx, WY - 30, 1, 1);
            spark.t(Math.min(d, SPOUT + 6) + ox - 296, CH - 20, 1, K.seg(d, 150, 420) * (1 - K.seg(d, SPOUT - 40, SPOUT)));
            S.veil(K.seg(p, 0.93, 0.99), S.pageBg);
            S.tone(p > 0.96 && S.pageDark ? "dark" : "light");
          }
        };
  
  },
};
