// A sailing boat leaves harbour at dawn, meets a storm and finds a lit town.
// From https://islam.museum, where it runs live. MIT.
import * as K from "../kit.js";

export default {
  id: "voyage",
  pages: 6,
  still: 0.25,
  sideways: true,
  colors: {
    WOOD: "#2c1c12",
    LIT: "#ffd98a",
    SKY: [[0, "#2a2b55"], [0.1, "#7a5a86"], [0.2, "#5fa6cf"], [0.4, "#6fb0d2"], [0.48, "#2c3642"], [0.6, "#222b36"], [0.68, "#0d1a33"], [1, "#081226"]],
    LOW: [[0, "#e58f6a"], [0.1, "#f6c890"], [0.2, "#d6ecf0"], [0.4, "#cfe6ea"], [0.48, "#5e6b73"], [0.6, "#46525c"], [0.68, "#1d2c4c"], [1, "#1b2a4a"]],
    FAR: [[0, "#7a5f80"], [0.1, "#5f8a9a"], [0.2, "#3f9fb0"], [0.4, "#3a98ac"], [0.48, "#3a4c54"], [0.6, "#2b3a42"], [0.68, "#152744"], [1, "#12213a"]],
    MID: [[0, "#57466e"], [0.1, "#3f7486"], [0.2, "#2a8597"], [0.4, "#277d92"], [0.48, "#2c3e46"], [0.6, "#202e36"], [0.68, "#0f1e37"], [1, "#0d1a2f"]],
    NEAR: [[0, "#352f54"], [0.1, "#2a5a6e"], [0.2, "#1b6a7e"], [0.4, "#19647a"], [0.48, "#1d2c33"], [0.6, "#151f26"], [0.68, "#0a162a"], [1, "#081222"]],
    SAIL: [[0, "#e9c9a8"], [0.2, "#f6efdc"], [0.4, "#f6efdc"], [0.48, "#a9aaa2"], [0.62, "#9a9c98"], [0.7, "#8b93ad"], [1, "#9aa2bb"]]
  },
  captions: [
    { from: 0, to: 0.085, at: "top", shade: true },
    { from: 0.17, to: 0.34, at: "top", small: true, shade: true },
    { from: 0.45, to: 0.58, at: "top", small: true, shade: true },
    { from: 0.67, to: 0.8, at: "top", small: true, shade: true },
    { from: 0.845, to: 0.925, at: "top", small: true, shade: true },
    { from: 0.945, to: 1, at: "mid" },
  ],
  build(S) {
    const { WOOD, LIT, SKY, LOW, FAR, MID, NEAR, SAIL } = S.colors;
    var f = K.f, P = K.P, R = K.R, Ci = K.Ci, Ln = K.Ln, HZ = 600, CL = 5200;
    // A line of pointed crests that repeats every W, drawn twice, so the layer can wrap round as the sea slides.
    function waves(W, y, amp, gap, seed, base) {
      var n = Math.max(2, Math.round(W / gap)), a = K.rng(seed)() * K.TAU, m = n * 20, s = "M-30 " + base, i, u;
      for (i = -1; i <= m + 1; i++) { u = 2 * i / m; s += "L" + f(u * W) + " " + f(y - amp * (1 - Math.abs(Math.sin(Math.PI * n * u))) * (0.75 + 0.25 * Math.sin(K.TAU * u + a)) + amp * 0.5 * Math.sin(K.TAU * u * 2 + a)); }
      return P(s + "L" + f(2 * W + 30) + " " + base + "Z", "currentColor", K.St("#ffffff", f(1 + amp / 12), ' stroke-opacity=".3"'));
    }
    // The dhow, bow to the right, drawn round the middle of its waterline: hull, mast, one lateen sail, a lantern at the stern.
    function dhow() {
      return Ln(-4, -20, 6, -172, WOOD, 5) + P("M88 -50L-66 -208C-50 -150 -62 -92 -82 -40C-30 -30 32 -38 88 -50Z", "currentColor") + P("M88 -50L-66 -208", "none", K.St(WOOD, 4)) +
        P("M-34 -174C-30 -120 -36 -80 -44 -38M14 -128C22 -96 20 -66 14 -42", "none", K.St("#000000", 1.5, ' opacity=".14"')) + P("M6 -172l-30 5l30 7Z", "#b5633f") +
        Ln(-100, -32, -100, -62, WOOD, 3) + '<g data-lan="" opacity="0">' + Ci(-100, -68, 30, LIT, 'opacity=".3"') + "</g>" + R(-105, -76, 10, 14, LIT, K.St(WOOD, 1.5)) +
        P("M-110 -34C-100 -6 -72 14 -40 18H60C86 14 106 -8 120 -36L94 -22H-84Z", WOOD) + P("M-88 -22H96L90 -13H-80Z", "#8c6d3b") + P("M-70 0H78", "none", K.St("#000000", 2, ' opacity=".3"'));
    }
    function dolphin() {
      return P("M-52 4C-30 -16 14 -20 44 -6L58 -3C50 3 44 5 38 7C10 16 -24 14 -44 8L-62 20L-58 2L-68 -12Z", "#2f4656") + P("M-6 -14L-16 -34L10 -15Z", "#2f4656") + P("M-40 8C-20 13 12 14 38 7", "none", K.St("#bcd3da", 3));
    }
    // A shore with a town on it, for the far plane: the harbour left behind and the one arrived at.
    function shore(seed, fill, land, lit, flip) {
      var c = K.town(800, 566, seed, { fill: fill, lit: lit, scale: 0.6 }), s = P("M0 604C150 560 420 546 900 552V604Z", land) + K.G(c.body + c.win, "translate(70 0)") + R(300, 584, 600, 20, K.mix(fill, "#000000", 0.25)), x;
      for (x = 320; x < 900; x += 84) s += Ln(x, 584, x, 566, fill, 3) + Ci(x, 562, 4, lit) + Ci(x, 562, 12, lit, 'opacity=".25"');
      return K.G(s + K.dhow(210, 596, 0.42, fill, K.mix(fill, "#ffffff", 0.35)) + K.dhow(120, 598, 0.3, fill, K.mix(fill, "#ffffff", 0.3)), flip ? "translate(900 0) scale(-1 1)" : "");
    }
    function lighthouse() {
      return '<defs><radialGradient id="' + S.uid + '-l"><stop offset="0" stop-color="#fff3c9"/><stop offset=".3" stop-color="#ffd98a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient>' +
        '<linearGradient id="' + S.uid + '-b"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".55"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></linearGradient></defs>' +
        '<g data-beam="">' + P("M0 0L560 -64V64Z", "url(#" + S.uid + "-b)") + P("M0 0L560 -64V64Z", "url(#" + S.uid + "-b)", 'transform="scale(-1 1)"') + "</g>" +
        P("M10 640C40 560 110 524 180 520C250 520 330 560 400 640Z", "#121a2c") + P("M168 524L181 250H219L232 524Z", "#77809a") + P("M176 430H224L226 470H174ZM181 320H219L221 356H179Z", "#3a425e") +
        R(170, 244, 60, 8, "#3a425e") + R(184, 212, 32, 32, "#fff3c9") + Ln(200, 212, 200, 244, "#3a425e", 2) + P(K.dome(200, 212, 44, 26, "point"), "#3a425e") + Ln(200, 186, 200, 168, "#3a425e", 2.5) + Ci(200, 228, 70, "url(#" + S.uid + "-l)") +
        P(K.arch(200, 524, 16, 30, "round"), "#121a2c") + P(K.arch(200, 400, 9, 18, "round"), LIT);
    }
    // Turn a layer about its own point (cx, cy) placed at the stage point (ox, oy).
    function spin(L, ox, oy, s, rot, cx, cy, op) { var a = rot * Math.PI / 180, c = Math.cos(a), n = Math.sin(a); L.t(ox - s * (cx * c - cy * n), oy - s * (cx * n + cy * c), s, op, rot); }
        var W = S.W, pt = S.portrait, bs = pt ? 1.2 : 1.7, ps = pt ? 0.62 : 1, bx = W * (pt ? 0.44 : 0.4), r = K.rng(2207), i, s, x, y, col = {};
        if (S.rtl) S.el.style.transform = "scaleX(-1)";
        function sea(top, amp, gap, seed) { return S.layer({ w: 2 * W, h: 1070 - top, html: waves(W, 40, amp, gap, seed, 1070 - top) }); }
        function tint(L, k, c) { if (col[k] !== c) { col[k] = c; L.el.style.color = c; } }
        var stars = S.layer({ h: 600, html: K.stars(W, 560, 130, 47) + P(K.star(W * 0.6, 356, 4, 14, 3.6, 0), "#fff6dc") + Ci(W * 0.6, 356, 28, "#fff6dc", 'opacity=".12"') });
        var moon = S.layer({ w: 140, h: 140, html: Ci(70, 70, 60, "#fff6dc", 'opacity=".1"') + K.crescent(70, 70, 34, "#fff6dc", -30) });
        var sun = S.layer({ w: 300, h: 300, html: '<defs><radialGradient id="' + S.uid + '-s"><stop offset="0" stop-color="#fff3c9"/><stop offset=".3" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>' + Ci(150, 150, 148, "url(#" + S.uid + "-s)") + Ci(150, 150, 38, "#fff3c9") });
        // Clouds in a band that repeats every W (drawn three times, so one that hangs over an end is whole when the band wraps).
        function band(n, w0, w1, a, b, extra) { var s = "", i, j, x, y, w; for (i = 0; i < n; i++) { x = (i + r() * 0.5) * W / n; y = 150 + r() * 255; w = w0 + r() * w1; for (j = 0; j < 3; j++) s += K.cloud(x + j * W, y, w, i % 2 ? a : b, extra); } return s; }
        var fair = S.layer({ w: 2 * W, h: 480, html: band(5, 190, 150, "#ffffff", "#ffffff", 'opacity=".8"') });
        var dark = S.layer({ w: 2 * W, h: 480, html: R(-30, -200, 3 * W + 60, 300, "#2b343d") + band(7, 620, 300, "#2b343d", "#3a444e") });
        var bolt = S.layer({ w: 160, h: 420, html: P("M96 0L40 190H84L30 420L132 150H86L128 0Z", "#fff6dc") });
        for (s = "", i = 0; i < 4; i++) s += '<g data-g="" transform="translate(' + f(40 + i * 96 + r() * 30) + " " + f(30 + r() * 110) + ')"><path d="M-20 0Q-10 -12 0 0Q10 -12 20 0" fill="none" ' + K.St("#33424c", 3) + "/></g>";
        var gulls = S.layer({ w: 420, h: 180, html: s }), gs = gulls.qa("[data-g] path");
        var port = S.layer({ w: 900, h: 640, html: shore(611, "#463a5c", "#5a4a68", LIT, true) });
        var far = sea(HZ - 44, 5, 64, 31), town = S.layer({ w: 900, h: 640, html: shore(912, "#1c2640", "#131b2e", LIT) });
        var mid = sea(606, 9, 120, 32), swa = sea(580, 44, 430, 35), light = S.layer({ w: 400, h: 640, html: lighthouse() }), beam = light.q("[data-beam]");
        var fins = [0, 1].map(function () { return S.layer({ w: 140, h: 140, html: K.G(dolphin(), "translate(70 70)") }); });
        var boat = S.layer({ w: 260, h: 260, html: K.G(dhow(), "translate(130 230)") }), lan = boat.q("[data-lan]");
        var front = sea(678, 13, 180, 33), swb = sea(700, 54, 520, 36), near = sea(806, 20, 270, 34);
        for (s = "", i = 0; i < 120; i++) { x = r() * (W + 160); y = r() * 1200; s += Ln(x, y, x - 13, y + 44, "#dfe8ec", 1.6, 'opacity="' + f(0.25 + r() * 0.45) + '"'); }
        var rain = [S.layer({ w: W + 160, h: 1200, html: s }), S.layer({ w: W + 160, h: 1200, html: s })];
        var lanNow = "", beamNow = "", lx = W * (pt ? 0.8 : 0.76), tx = W * (pt ? 0.2 : 0.42);
        return {
          update: function (p) {
            var x = CL * K.io(K.seg(p, 0.04, 0.9)), storm = K.seg(p, 0.41, 0.48) * (1 - K.seg(p, 0.6, 0.67)), night = K.seg(p, 0.63, 0.7), day = K.seg(p, 0.1, 0.17) * (1 - K.seg(p, 0.4, 0.46)),
              ph = x / 150, hv = storm * 22, a, v, q, th, R0 = pt ? 54 : 74;
            S.bg("linear-gradient(" + K.ramp(SKY, p) + " 0%," + K.ramp(LOW, p) + " 60%)");
            stars.t(0, 0, 1, night); moon.t(W * 0.14, pt ? 330 : 150, 1, night);
            a = K.seg(p, 0, 0.46); sun.t(K.lerp(0.78, 0.3, a) * W - 150, HZ - Math.sin(Math.PI * (0.05 + 0.95 * a)) * 440 - 150, 1, 1 - K.seg(p, 0.39, 0.45));
            fair.t(-((x * 0.06) % W), 0, 1, day * 0.9); dark.t(-((x * 0.3) % W), K.lerp(-160, 0, storm), 1, K.seg(storm, 0, 0.7));
            a = Math.max(1 - Math.abs(p - 0.5) / 0.005, 1 - Math.abs(p - 0.562) / 0.005); bolt.t(W * (p < 0.53 ? 0.72 : 0.24), 90, 1, a > 0 ? a : 0);
            gulls.t(W * 0.56 - x * 0.1, 230 + Math.sin(x / 260) * 24, pt ? 1 : 1.5, day);
            if (day > 0) for (i = 0; i < gs.length; i++) gs[i].setAttribute("transform", "scale(1 " + Math.sin(x / 34 + i * 1.7).toFixed(2) + ")");
            v = bx - 520 * ps - x * 0.9; if (v < -900 * ps - 10) port.t(0, 0, 1, 0); else port.t(v, HZ - 600 * ps, ps, 1);
            tint(far, "far", K.ramp(FAR, p)); far.t(-((x * 0.15) % W), HZ - 44 + Math.sin(ph * 0.7) * hv * 0.3, 1, 1);
            v = tx + (CL - x) * 0.9; if (v > W + 10) town.t(0, 0, 1, 0); else town.t(v, HZ - 600 * ps, ps, K.seg(p, 0.68, 0.76));
            tint(mid, "mid", K.ramp(MID, p)); mid.t(-((x * 0.4) % W), 606 + Math.sin(ph + 1) * hv * 0.6, 1, 1);
            tint(swa, "swa", col.mid); swa.t(-((x * 0.6) % W), 586 + Math.sin(ph + 2) * 26, 1, storm);
            v = lx + (CL - x) - 200 * ps;
            if (v > W + 600) light.t(0, 0, 1, 0);
            else { light.t(v, 664 - 640 * ps, ps, K.seg(p, 0.7, 0.76)); a = "scale(" + Math.cos(x / 70).toFixed(2) + " 1)"; if (a !== beamNow) { beamNow = a; beam.setAttribute("transform", "translate(200 228) " + a); } }
            a = K.seg(p, 0.2, 0.23) * (1 - K.seg(p, 0.37, 0.4));
            for (i = 0; i < 2; i++) { th = ((x / 2.6 + i * 140) % 360) - 180; q = th * Math.PI / 180; spin(fins[i], bx + (150 + i * 120) * bs + Math.sin(q) * R0, 726 - Math.cos(q) * R0, pt ? 0.7 : 1, th, 70, 70, th > -100 && th < 100 ? a : 0); }
            tint(boat, "sail", K.ramp(SAIL, p)); spin(boat, bx, 716 + Math.cos(ph) * (3 + storm * 24), bs, Math.sin(ph) * (1.5 + storm * 11), 130, 230, 1);
            a = night.toFixed(2); if (a !== lanNow) { lanNow = a; lan.setAttribute("opacity", a); }
            tint(front, "near", K.ramp(NEAR, p)); front.t(-(x % W), 678 + Math.sin(ph + 0.6) * hv * 0.8, 1, 1);
            tint(swb, "swb", col.near); swb.t(-((x * 1.25) % W), 706 + Math.sin(ph + 3.4) * 30, 1, storm);
            tint(near, "nr", col.near); near.t(-((x * 1.6) % W), 806 + Math.sin(ph + 1.9) * hv, 1, 1);
            v = (x * 2.6) % 1200; rain[0].t(-20, v - 1200, 1, storm * 0.85); rain[1].t(-20, v, 1, storm * 0.85);
            S.veil(K.seg(p, 0.93, 0.99), S.pageBg);
            S.tone(p > 0.955 ? (S.pageDark ? "dark" : "light") : p > 0.15 && p < 0.43 ? "light" : "dark");
          }
        };
  
  },
};
