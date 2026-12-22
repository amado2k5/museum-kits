// A pattern is drawn with compass and straightedge, line by line, then seen as one panel in a wall.
// From https://islam.museum, where it runs live. MIT.
import * as K from "../kit.js";

export default {
  id: "compass",
  pages: 6,
  still: 0.88,
  colors: {
    PLASTER: "#f1e8d2",
    INK: "#2a3340",
    RED: "#b0503a",
    GOLD: "#c5a059",
    BRASS: "#b08a3e",
    STEEL: "#56626b",
    WOOD: "#6b4a32"
  },
  captions: [
    { from: 0, to: 0.07, at: "top" },
    { from: 0.09, to: 0.225, at: "top", small: true },
    { from: 0.25, to: 0.41, at: "top", small: true },
    { from: 0.43, to: 0.59, at: "top", small: true },
    { from: 0.63, to: 0.885, at: "top", small: true, shade: "strong" },
    { from: 0.955, to: 1, at: "mid" },
  ],
  build(S) {
    const { PLASTER, INK, RED, GOLD, BRASS, STEEL, WOOD } = S.colors;
    var f = K.f, P = K.P, R = K.R, Ci = K.Ci, Ln = K.Ln, St = K.St;
    var DASH = ' pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"';
    function set(el, k, v) { if (el["_" + k] !== v) { el["_" + k] = v; el.setAttribute(k, v); } }
    // The wall round the panel, in the panel's own units: a tiled frieze, a stone dado, the frame, and (on a wide screen) a lamp niche each side.
    function wall(VW, VH, WP, HP, wide) {
      var s = R(-VW / 2, -VH / 2, VW, VH, "#e6d5b8") + R(-VW / 2, -HP - 352, VW, 134, GOLD) + R(-VW / 2, -HP - 340, VW, 110, "#12506b"), d = "", x;
      for (x = 0; x < VW / 2; x += 130) d += K.khatim(x, -HP - 285, 34, 0) + (x ? K.khatim(-x, -HP - 285, 34, 0) : "");
      s += P(d, "#e3c27a") + R(-VW / 2, HP + 200, VW, 240, "#b99a6c") + R(-VW / 2, HP + 200, VW, 12, "#8c6d3b") + R(-VW / 2, HP + 430, VW, VH, "#8f6f4c");
      for (d = "", x = 120; x < VW / 2; x += 240) d += "M" + x + " " + (HP + 212) + "v218M" + -x + " " + (HP + 212) + "v218";
      s += P(d, "none", 'stroke="#8c6d3b" stroke-width="3" opacity=".45"');
      if (wide) [-1, 1].forEach(function (q) { x = q * (WP + 430); s += P(K.arch(x, HP + 200, 400, 1120, "pointed"), "#d8c49c", St("#b08a5e", 8)) + K.lamp(x, HP - 900, HP - 560, 3.2, GOLD, "#ffd98a"); });
      return s + R(-WP - 74, -HP - 74, 2 * WP + 148, 2 * HP + 148, "#cbb38a") + R(-WP - 50, -HP - 50, 2 * WP + 100, 2 * HP + 100, WOOD) + R(-WP - 16, -HP - 16, 2 * WP + 32, 2 * HP + 32, GOLD) + R(-WP, -HP, 2 * WP, 2 * HP, PLASTER);
    }
        var W = S.W, cx = W / 2, pt = S.portrait, cols = pt ? 3 : W > 1300 ? 9 : 7, rows = 5, ci = (cols - 1) / 2, cj = (rows - 1) / 2, WP = cols * 100, HP = rows * 100, KM = Math.max(ci, cj);
        var z0 = (pt ? Math.min(0.36 * W, 200) : 225) / 100, CY = pt ? 500 : 550, z1 = Math.max(W / (2 * WP), 1000 / (2 * HP)) * 1.06, z2 = Math.min((pt ? 0.72 : 0.6) * W / (2 * WP), pt ? 0.55 : 0.5), L = 100 * z0, hx = L / 2, hy = 0.8 * L, HL = 105 * z0 + 20;
        var SEG = [], T = [], D = [], ANG = [], i, j, k, a, d, s, dA = "", dB = "", dIn = "", dDot = "", dX = "", grid = "", segs = "", dots = "", rings = "";
        [0, 90, 45, 135].forEach(function (g) { a = g * Math.PI / 180; SEG.push([-115 * Math.cos(a), -115 * Math.sin(a), 115 * Math.cos(a), 115 * Math.sin(a)]); });
        for (i = 0; i < 8; i++) { a = ((i % 4) * 90 - 90 + (i > 3 ? 45 : 0)) * Math.PI / 180; SEG.push([100 * Math.cos(a), 100 * Math.sin(a), -100 * Math.sin(a), 100 * Math.cos(a)]); }
        SEG.forEach(function (g, n) {
          T.push(n < 4 ? 0.25 + n * 0.04 : 0.43 + (n - 4) * 0.02); D.push(n < 4 ? 0.04 : 0.02);
          a = Math.atan2(g[3] - g[1], g[2] - g[0]) * 57.2958; if (n) while (a - ANG[n - 1] > 180) a -= 360; if (n) while (a - ANG[n - 1] < -180) a += 360; ANG.push(a);
          segs += P("M" + f(g[0]) + " " + f(g[1]) + "L" + f(g[2]) + " " + f(g[3]), "none", St(n < 4 ? RED : INK, n < 4 ? 0.9 : 1.5, ' data-s=""' + DASH));
          if (n < 4) dots += '<g data-d="" opacity="0">' + Ci(g[0] / 1.15, g[1] / 1.15, 2.8, INK) + Ci(g[2] / 1.15, g[3] / 1.15, 2.8, INK) + "</g>";
        });
        for (i = -ci; i <= ci; i++) for (j = -cj; j <= cj; j++) {
          if ((i + j) & 1) dB += K.khatim(i * 200, j * 200, 97, 0); else dA += K.khatim(i * 200, j * 200, 97, 0);
          dIn += K.khatim(i * 200, j * 200, 50, Math.PI / 8); dDot += K.khatim(i * 200, j * 200, 15, 0);
          if (i < ci && j < cj) dX += K.star(i * 200 + 100, j * 200 + 100, 4, 36, 14, 0);
        }
        for (i = -ci; i <= ci + 1; i++) grid += "M" + (i * 200 - 100) + " " + -HP + "v" + 2 * HP;
        for (j = -cj; j <= cj + 1; j++) grid += "M" + -WP + " " + (j * 200 - 100) + "h" + 2 * WP;
        for (k = 1; k <= KM; k++) {
          for (d = "", i = -ci; i <= ci; i++) for (j = -cj; j <= cj; j++) if (Math.max(Math.abs(i), Math.abs(j)) === k) d += K.khatim(i * 200, j * 200, 100, 0);
          rings += P(d, "none", St(INK, 1.6, ' data-r=""' + DASH));
        }
        S.bg(PLASTER);
        var art = S.layer({ flat: true, html: '<g transform="translate(' + f(cx) + ' 500)">' + wall((W + 80) / z2, 1080 / z2, WP, HP, W / z2 / 2 > WP + 640) +
          '<g data-fill="" opacity="0">' + R(-WP, -HP, 2 * WP, 2 * HP, "#f7f0dd") + P(dA, "#1d4f7a") + P(dB, "#1c6b55") + P(dIn, "#e3c27a") + P(dDot, "#f7f0dd") + P(dX, "#c9703c") + "</g>" +
          '<g data-con="">' + P(grid, "none", 'stroke="#d3c5a0" stroke-width=".7"') + P("M100 0A100 100 0 1 1 -100 0A100 100 0 1 1 100 0", "none", St(RED, 0.9, ' data-c=""' + DASH)) + segs + dots + Ci(0, 0, 2.6, INK) + "</g>" +
          rings + P(K.khatim(0, 0, 100, 0), "none", St(INK, 1.7, ' data-k="" opacity="0"')) + "</g>" });
        var fill = art.q("[data-fill]"), con = art.q("[data-con]"), circ = art.q("[data-c]"), sg = art.qa("[data-s]"), dt = art.qa("[data-d]"), rg = art.qa("[data-r]"), kh = art.q("[data-k]");
        // The tools. Each is drawn from its own working point, which is the corner its layer turns about.
        for (d = "", i = 0; i < HL - 8; i += 20) d += "M" + i + " -7v" + (i % 100 ? -8 : -15) + (i ? "M" + -i + " -7v" + (i % 100 ? -8 : -15) : "");
        var ruler = S.layer({ w: 10, h: 10, html: R(-HL, -40, 2 * HL, 34, "#d2b077", 'rx="4" opacity=".9"') + R(-HL, -9, 2 * HL, 3, "#8c6d3b") + P(d, "none", 'stroke="#6b4a32" stroke-width="1.5"') });
        var pen = S.layer({ w: 10, h: 10, html: P("M0 0L13 5L82 110L70 118L4 13Z", "#8a5f3c") + P("M0 0L13 5L4 13Z", "#2a1c14") + P("M82 110L70 118L77 128L88 120Z", GOLD) });
        var comp = S.layer({ w: 10, h: 10, html: P("M" + f(hx - 7) + " " + f(hy) + "L0 0L" + f(hx + 7) + " " + f(hy) + "Z", STEEL) + P("M" + f(hx - 7) + " " + f(hy) + "L" + f(L) + " 0L" + f(hx + 7) + " " + f(hy) + "Z", BRASS) +
          P("M" + f(hx - L * 0.2) + " " + f(hy - L * 0.32) + "Q" + f(hx) + " " + f(hy - L * 0.44) + " " + f(hx + L * 0.2) + " " + f(hy - L * 0.32), "none", St("#8c6d3b", 3)) +
          R(hx - 6, hy + 4, 12, 36, STEEL, 'rx="4"') + Ci(hx, hy, 14, GOLD, St(WOOD, 3)) + Ci(hx, hy, 4, WOOD) + P("M" + f(L) + " 0l-4 15h8Z", "#2a1c14") });
        return {
          update: function (p) {
            var e = K.io(K.seg(p, 0.07, 0.225)), zt = K.io(K.seg(p, 0.615, 0.79)), z = z0 * Math.pow(z1 / z0, zt) * Math.pow(z2 / z1, K.io(K.seg(p, 0.795, 0.905))), n = -1, m, g, q, o, x, y;
            set(circ, "stroke-dashoffset", (1 - e).toFixed(3));
            o = K.seg(p, 0.225, 0.25); comp.t(cx + o * 40, CY + o * 70, 1, 1 - o, e * 360);
            for (i = 0; i < 12; i++) {
              if (p >= T[i]) n = i;
              q = K.io(K.seg(p, T[i] + 0.35 * D[i], T[i] + D[i])); set(sg[i], "stroke-dashoffset", (1 - q).toFixed(3));
              if (i < 4) set(dt[i], "opacity", q > 0.97 ? "1" : "0");
            }
            // The straightedge glides to each line in turn and the pen runs along it.
            o = K.seg(p, 0.232, 0.25) * (1 - K.seg(p, 0.59, 0.612));
            if (o > 0) {
              n = Math.max(n, 0); g = SEG[n]; q = n ? SEG[n - 1] : [g[0], g[1] + 50, g[0], g[1]]; m = K.io(K.seg(p, T[n], T[n] + 0.35 * D[n])); e = K.io(K.seg(p, T[n] + 0.35 * D[n], T[n] + D[n]));
              ruler.t(cx + K.lerp(n ? (q[0] + q[2]) / 2 : 0, (g[0] + g[2]) / 2, m) * z0, CY + K.lerp(n ? (q[1] + q[3]) / 2 : 50, (g[1] + g[3]) / 2, m) * z0, 1, o, K.lerp(n ? ANG[n - 1] : ANG[0], ANG[n], m));
              x = m < 1 ? K.lerp(q[2], g[0], m) : K.lerp(g[0], g[2], e); y = m < 1 ? K.lerp(q[3], g[1], m) : K.lerp(g[1], g[3], e);
              pen.t(cx + x * z0, CY + y * z0, 1, o);
            } else { ruler.t(0, 0, 1, 0); pen.t(0, 0, 1, 0); }
            set(kh, "opacity", K.seg(p, 0.585, 0.61).toFixed(2)); set(con, "opacity", (1 - K.seg(p, 0.61, 0.7)).toFixed(2));
            for (i = 0; i < rg.length; i++) set(rg[i], "stroke-dashoffset", (1 - K.io(K.seg(p, 0.61 + i * 0.15 / KM, 0.61 + (i + 1.6) * 0.15 / KM))).toFixed(3));
            set(fill, "opacity", K.seg(p, 0.75, 0.83).toFixed(2));
            art.zoom(z, cx, 500, cx, K.lerp(CY, 500, zt), 1);
            S.veil(K.seg(p, 0.925, 0.975), S.pageBg);
            S.tone(p > 0.95 && S.pageDark ? "dark" : "light");
          }
        };
  
  },
};
