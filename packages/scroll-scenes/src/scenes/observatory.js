// The night sky turns round one fixed star. The star figures are the real ones round the northern pole.
// From https://islam.museum, where it runs live. MIT.
import * as K from "../kit.js";

export default {
  id: "observatory",
  pages: 5,
  still: 0.55,
  colors: {
    GOLD: "#e0bd72",
    LIT: "#ffd98a",
    STAR: "#fff6dc",
    TOP: [[0, "#3b3470"], [0.5, "#191f52"], [1, "#050a1e"]],
    LOW: [[0, "#f0a070"], [0.4, "#b0607a"], [0.75, "#2c3068"], [1, "#12224a"]],
    HILL: [[0, "#221b38"], [1, "#060a18"]],
    FAR: [[0, "#6f4c74"], [1, "#0f1836"]]
  },
  captions: [
    { from: 0, to: 0.1, at: "top" },
    { from: 0.14, to: 0.27, at: "top", small: true, shade: true },
    { from: 0.35, to: 0.6, at: "top", small: true, shade: true },
    { from: 0.68, to: 0.84, at: "top", small: true, shade: true },
    { from: 0.953, to: 1, at: "mid" },
  ],
  build(S) {
    const { GOLD, LIT, STAR, TOP, LOW, HILL, FAR } = S.colors;
    var f = K.f, P = K.P, R = K.R, Ci = K.Ci, Ln = K.Ln, St = K.St, PY = 400, CC = "currentColor";
    // Each figure: its stars as [hours round the pole, degrees away from it], then the order its lines run in.
    var SKY = [
      [[[0, 0], [17.5, 3.4], [16.8, 8], [15.7, 12.2], [14.9, 15.8], [15.4, 18.2], [16.3, 14.2]], [0, 1, 2, 3, 4, 5, 6, 3]],
      [[[13.8, 40.7], [13.4, 35.1], [12.9, 34], [12.3, 33], [11.1, 28.3], [11, 33.6], [11.9, 36.3]], [0, 1, 2, 3, 4, 5, 6, 3]],
      [[[0.15, 30.9], [0.68, 33.5], [0.95, 29.3], [1.43, 29.8], [1.9, 26.3]], [0, 1, 2, 3, 4]],
      [[[21.3, 27.4], [21.5, 19.4], [23.7, 12.4], [22.8, 23.8], [22.2, 31.8]], [0, 1, 2, 3, 4, 0]],
      [[[11.5, 20.7], [12.6, 20.2], [14.1, 25.6], [15.4, 31], [16, 31.4], [16.4, 28.5], [17.2, 24.3], [19.2, 22.3], [17.9, 33.1], [17.9, 38.5], [17.5, 37.7], [17.5, 34.8]], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 8]]
    ];
    // The rings of an armillary sphere round (0,-124).
    function rings(col, sw) {
      function e(ry, rot, k) { return '<ellipse cx="0" cy="-124" rx="62" ry="' + ry + '" fill="none" stroke="' + col + '" stroke-width="' + f(sw * k) + '"' + (rot ? ' transform="rotate(' + rot + ' 0 -124)"' : "") + "/>"; }
      return e(62, 0, 1) + e(13, 0, 0.8) + e(17, -38, 0.8) + e(27, -14, 0.8) + Ln(-78, -124, 78, -124, col, f(sw * 0.7), 'transform="rotate(52 0 -124)"') + Ci(0, -124, 8, col) + P("M-62 -124C-62 -76 -34 -60 0 -60C34 -60 62 -76 62 -124", "none", St(col, sw));
    }
    // Every piece returns [its dark shape, what shows on it after dark], drawn up from (0,0) on the ground.
    var PIECE = {
      hall: function () {
        var m = "", x;
        for (x = -250; x < 240; x += 28) if (x < -124 || x > 100) m += "M" + x + " -112v-13h16v13Z";
        return [R(-250, -112, 500, 700, CC) + P(m, CC) + R(-112, -174, 224, 64, CC) + P(K.dome(0, -174, 190, 118, "round"), CC) + Ln(0, -290, 0, -310, CC, 4) + Ci(0, -314, 6, CC),
          P(K.arch(-205, -30, 22, 52, "pointed") + K.arch(-156, -30, 22, 52, "pointed") + K.arch(156, -30, 22, 52, "pointed") + K.arch(205, -30, 22, 52, "pointed") + K.arch(-70, -42, 24, 58, "pointed") + K.arch(70, -42, 24, 58, "pointed") +
            K.arch(0, 0, 50, 92, "pointed") + K.arch(-46, -180, 14, 28, "round") + K.arch(0, -180, 14, 28, "round") + K.arch(46, -180, 14, 28, "round"), LIT) + P(K.dome(0, -174, 190, 118, "round"), "none", St(GOLD, 1.8, ' opacity=".7"')) + Ln(-112, -174, 112, -174, GOLD, 2.5)];
      },
      // A mural quadrant: a wall with a quarter circle let into it, a sighting rule turning on the corner.
      quadrant: function () {
        var t = "", i, a;
        for (i = 0; i <= 18; i++) { a = Math.PI - i * Math.PI / 36; t += "M" + f(100 + Math.cos(a) * 212) + " " + f(-278 + Math.sin(a) * 212) + "L" + f(100 + Math.cos(a) * (i % 3 ? 224 : 232)) + " " + f(-278 + Math.sin(a) * (i % 3 ? 224 : 232)); }
        return [P("M-150 600V-292H114V600ZM-112 -278H100V-66A212 212 0 0 1 -112 -278Z", CC, 'fill-rule="evenodd"') + Ln(100, -278, -62, -142, CC, 7) + Ci(100, -278, 11, CC),
          P("M-112 -278A212 212 0 0 0 100 -66", "none", St(GOLD, 3)) + P(t, "none", St(GOLD, 1.6)) + Ln(100, -278, -62, -142, GOLD, 2.5) + Ci(100, -278, 5, GOLD)];
      },
      armillary: function () { return [R(-50, -4, 100, 700, CC) + R(-62, -14, 124, 12, CC) + P("M-26 -14L-6 -62H6L26 -14Z", CC) + rings(CC, 6), rings(GOLD, 2.2)]; },
      // A sighting tube on its post, aimed at the pole.
      tube: function (a) {
        var tr = "translate(0 -122) rotate(" + f(a) + ")";
        return [P("M-13 600V0L-7 -116H7L13 0V600Z", CC) + R(-36, -8, 72, 10, CC) + K.G(R(-104, -9, 208, 18, CC, 'rx="3"') + R(-110, -13, 12, 26, CC) + R(98, -13, 12, 26, CC), tr),
          K.G(R(-104, -9, 208, 18, "none", St(GOLD, 1.8, ' rx="3"')) + Ln(-104, -13, -104, 13, GOLD, 3) + Ln(104, -13, 104, 13, GOLD, 3), tr) + Ci(0, -122, 4.5, GOLD)];
      }
    };
        var W = S.W, cx = W / 2, pt = S.portrait, HY = pt ? 452 : 480, gs = pt ? K.clamp(W / 460, 0.85, 1.15) : K.clamp(W / 1500, 0.62, 1.1), q = pt ? 5 : 7.5, D = 2 * Math.ceil(Math.sqrt(W * W / 4 + 640 * 640)) + 20, h = D / 2, r = K.rng(909), i, j, s = "", ln = "", d, a, x, y;
        function place(list, base, bump) {
          var sil = P("M0 700V" + base + "Q" + f(cx) + " " + (base - 2 * bump) + " " + f(W) + " " + base + "V700Z", CC), lit = "";
          list.forEach(function (o) { var m = PIECE[o[0]](o[4]), tr = K.at(cx + o[1], o[2], o[3] * gs); sil += K.G(m[0], tr); lit += K.G(m[1], tr); });
          return sil + '<g data-n="" opacity="0">' + lit + "</g>";
        }
        for (i = 0; i < D * D / 30000; i++) s += Ci(r() * h, r() * h, 0.3 + r() * r() * 1.3, STAR, 'opacity="' + f(0.35 + r() * 0.65) + '"');
        var stars = S.layer({ w: h, h: h, html: P("M0 " + f(h * 0.16) + "Q" + f(h * 0.5) + " " + f(h * 0.62) + " " + h + " " + f(h * 0.3), "none", 'stroke="#aebcff" stroke-width="' + f(h * 0.11) + '" opacity=".045"') + P("M0 " + f(h * 0.17) + "Q" + f(h * 0.5) + " " + f(h * 0.6) + " " + h + " " + f(h * 0.31), "none", 'stroke="#d8dcff" stroke-width="' + f(h * 0.04) + '" opacity=".06"') + s });
        s = "";
        SKY.forEach(function (fig, n) {
          var pts = fig[0].map(function (st) { a = st[0] / 24 * K.TAU; return [f(h + st[1] * q * Math.cos(a)), f(h - st[1] * q * Math.sin(a))]; });
          d = fig[1].map(function (k, m) { return (m ? "L" : "M") + pts[k][0] + " " + pts[k][1]; }).join("");
          ln += P(d, "none", St("#e3c27a", 1.7, ' data-c="" opacity=".85" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"'));
          for (j = n ? 0 : 1; j < pts.length; j++) s += Ci(pts[j][0], pts[j][1], 6.5, STAR, 'opacity=".13"') + Ci(pts[j][0], pts[j][1], 2 + ((j * 7 + n) % 4) * 0.45, STAR);
        });
        var cons = S.layer({ flat: true, w: D, h: D, html: ln + s }), lines = cons.qa("[data-c]");
        var pole = S.layer({ w: 240, h: 240, html: '<defs><radialGradient id="' + S.uid + '-p"><stop offset="0" stop-color="#fff6dc" stop-opacity=".75"/><stop offset=".25" stop-color="#fff0c0" stop-opacity=".22"/><stop offset="1" stop-color="#fff0c0" stop-opacity="0"/></radialGradient></defs>' + Ci(120, 120, 118, "url(#" + S.uid + "-p)") + P(K.star(120, 120, 4, 46, 5, 0), STAR) + P(K.star(120, 120, 4, 20, 4, Math.PI / 4), STAR, 'opacity=".8"') + Ci(120, 120, 7, "#ffffff") });
        // On a tall screen the sighting tube stands on the roof of the hall; on a wide one it has its own place on the terrace.
        var far = S.layer({ h: 700, html: place(pt ? [["hall", 0, 331, 0.72], ["tube", 132, 250, 0.42, Math.atan2(PY - HY - 250 + 51 * gs, -132) * 57.3]] : [["hall", 0, 376, 1]], pt ? 400 : 420, pt ? 75 : 50) + K.cypress(cx - 330 * gs * (pt ? 0.6 : 1), pt ? 362 : 392, 120, CC) + K.cypress(cx + 350 * gs * (pt ? 0.58 : 1), pt ? 366 : 394, 150, CC) });
        x = 0.37 * W;
        var hill = S.layer({ h: 700, html: P(K.ridge(W, pt ? 448 : 424, 8, 9, 700), CC) + place(pt ? [["quadrant", -128, 440, 0.62], ["armillary", 124, 442, 0.86]] :
          [["quadrant", -0.3 * W, 414, 0.92], ["armillary", 0.24 * W, 414, 1.25], ["tube", x, 414, 1.1, Math.atan2(PY - HY - 414 + 134 * gs, -x) * 57.3]], 700, 0) + K.cypress(cx - (pt ? 0.44 : 0.45) * W, 440, pt ? 110 : 170, CC) + K.cypress(cx + 0.47 * W, 440, pt ? 90 : 130, CC) });
        var glow = [far.q("[data-n]"), hill.q("[data-n]")], FL = S.pageDark ? STAR : S.pageBg;
        var flare = S.layer({ w: 400, h: 400, html: '<defs><radialGradient id="' + S.uid + '-f"><stop offset="0" stop-color="' + FL + '"/><stop offset=".62" stop-color="' + FL + '"/><stop offset="1" stop-color="' + FL + '" stop-opacity="0"/></radialGradient></defs>' + Ci(200, 200, 200, "url(#" + S.uid + "-f)") });
        var seen = {};
        function tint(L, k, c) { if (seen[k] !== c) { seen[k] = c; L.el.style.color = c; } }
        // Turn a square layer about its own middle, which stays on the pole.
        function spin(L, half, sc, oy, deg, op) { var t = deg * Math.PI / 180, c = Math.cos(t) * half * sc, n = Math.sin(t) * half * sc; L.t(cx - c + n, oy - n - c, sc, op, deg); }
        return {
          update: function (p) {
            var T = K.seg(p, 0.02, 0.3), rise = K.io(K.seg(p, 0.64, 0.88)), py = K.lerp(PY, 500, rise), rot = 52 - 86 * p, grow = K.inn(K.seg(p, 0.86, 0.962)), o;
            S.bg("radial-gradient(60% 36% at 26% 62%,rgba(255,205,130," + (0.5 * (1 - T)).toFixed(2) + "),rgba(255,205,130,0)),linear-gradient(" + K.ramp(TOP, T) + " 0%," + K.mix(K.ramp(LOW, T), "#0a1230", rise) + " 64%)");
            spin(stars, h / 2, 2, py, rot, 0.25 + 0.75 * T); spin(cons, h, 1, py, rot, 0.4 + 0.6 * T);
            for (i = 0; i < lines.length; i++) { o = (1 - K.io(K.seg(p, 0.26 + i * 0.07, 0.36 + i * 0.07))).toFixed(3); if (o !== lines[i]._o) { lines[i]._o = o; lines[i].setAttribute("stroke-dashoffset", o); } }
            pole.zoom(1 + 0.6 * rise + 2 * grow, 120, 120, cx, py, 1);
            tint(far, "f", K.ramp(FAR, T)); tint(hill, "h", K.ramp(HILL, T));
            o = T.toFixed(2); if (o !== seen.n) { seen.n = o; glow[0].setAttribute("opacity", o); glow[1].setAttribute("opacity", o); }
            far.t(0, HY + rise * 560, 1, 1); hill.t(0, HY + rise * 700, 1, 1);
            flare.zoom(grow * 10, 200, 200, cx, py, grow > 0 ? 1 : 0);
            S.veil(K.seg(p, 0.925, 0.975), S.pageBg);
            S.tone(p > 0.94 ? (S.pageDark ? "dark" : "light") : "dark");
          }
        };
  
  },
};
