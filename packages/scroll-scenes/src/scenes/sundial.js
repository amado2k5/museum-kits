// One day in a courtyard, told by its shadows.
// From https://islam.museum, where it runs live. MIT.
import * as K from "../kit.js";

export default {
  id: "sundial",
  pages: 5,
  still: 0.35,
  colors: {
    LIT: "#ffd98a",
    GOLD: "#c5a059",
    STONE: "#eadbb8",
    EDGE: "#a37c4c",
    SHADE: "#32284c",
    SKY: [[0, "#4a4470"], [0.12, "#8fc0dc"], [0.6, "#8fc0dc"], [0.74, "#e0955c"], [0.82, "#6a4a7a"], [0.9, "#141a40"], [1, "#141a40"]],
    LOW: [[0, "#f0b08a"], [0.12, "#f6e6c4"], [0.6, "#f3ead0"], [0.74, "#f8cf8a"], [0.82, "#e08a5e"], [0.9, "#3a3460"], [1, "#3a3460"]],
    TINT: [[0, "#5a3a6a"], [0.1, "#ff9a5a"], [0.6, "#ff8a2a"], [0.74, "#ff8a2a"], [0.82, "#4a2a6a"], [0.9, "#0c1438"], [1, "#0c1438"]]
  },
  captions: [
    { from: 0, to: 0.06, at: "top", shade: true },
    { from: 0.09, to: 0.24, at: "top", small: true, shade: true },
    { from: 0.35, to: 0.5, at: "top", small: true, shade: true },
    { from: 0.6, to: 0.76, at: "top", small: true, shade: true },
    { from: 0.82, to: 0.92, at: "top", small: true, shade: true },
    { from: 0.95, to: 1, at: "mid" },
  ],
  build(S) {
    const { LIT, GOLD, STONE, EDGE, SHADE, SKY, LOW, TINT } = S.colors;
    var f = K.f, P = K.P, R = K.R, Ci = K.Ci, Ln = K.Ln, St = K.St, AT = 330, GA = 560, KF = 0.55;
    // The wash of light over the court through the day: its colour, and how strong it is.
    var DEEP = [[0, 0.36], [0.1, 0.12], [0.2, 0], [0.56, 0], [0.74, 0.22], [0.82, 0.45], [0.9, 0.72], [1, 0.72]];
    function num(st, t) { for (var i = 1; i < st.length; i++) if (t <= st[i][0]) return K.lerp(st[i - 1][1], st[i][1], (t - st[i - 1][0]) / (st[i][0] - st[i - 1][0])); return st[st.length - 1][1]; }
    function disc(x, y, r) { return "M" + f(x - r) + " " + f(y) + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0Z"; }
    function ell(x, y, rx, ry, fill, extra) { return '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(rx) + '" ry="' + f(ry) + '" fill="' + fill + '"' + (extra ? " " + extra : "") + "/>"; }
    // A cypress seen over the roof line, as a path.
    function cyp(x, h) { return "M" + f(x) + " " + (AT - h) + "c34 " + f(h * 0.6) + " 30 " + f(h + 40) + " 0 " + f(h + 120) + "c-30 -80 -34 " + f(-h * 0.4 - 120) + " 0 " + f(-h - 120) + "Z"; }
        var W = S.W, cx = W / 2, tall = S.portrait, span = tall ? 124 : 150, J = Math.ceil((cx + 820) / span), x0 = cx - (J + 0.5) * span, RD = tall ? 165 : 225, HG = tall ? 105 : 125, DY = tall ? 808 : 790,
          k = tall ? 0.8 : 1.15, FX = tall ? cx - 128 : cx - W * 0.27, FY = tall ? 652 : 700, TX = tall ? cx + 140 : cx + W * 0.29, TY = tall ? 664 : 704, DX = tall ? cx + 96 : cx + W * 0.2, j, x, a;
        var arc = "M" + f(x0) + " " + (AT - GA) + "H" + f(W - x0) + "V0H" + f(x0) + "Z", caps = "", lampD = "", glow = "", trees = cyp(cx - span * 1.5, 150) + cyp(cx - span * 1.5 + 44, 96) + cyp(DX + 190, 120) + (tall ? "" : cyp(cx - W * 0.4, 130) + cyp(cx + W * 0.44, 110)),
          dome = K.dome(DX, AT + 6, 200, 130, "round"),
          crown = disc(0, -172, 62) + disc(-46, -138, 46) + disc(46, -138, 46), tree = "M-8 0V-120H8V0Z" + crown, fount = "M-9 0V-76H9V0ZM-48 -84H48C44 -60 18 -54 0 -54C-18 -54 -44 -60 -48 -84Z", gno = "M-12 0L-3 " + -HG + "H3L12 0Z" + disc(0, -HG, 9);
        for (j = -J; j <= J; j++) {
          x = cx + j * span; arc += K.arch(x, 0, span * 0.68, 178, "horseshoe"); caps += "M" + f(x + span * 0.34) + " -84h" + f(span * 0.32);
          if (Math.abs(j * span) < cx + span) { lampD += "M" + f(x) + " " + (GA - 178) + "v44M" + f(x - 7) + " " + (GA - 134) + "h14l3 8q8 14 -3 26h-14q-11 -12 -3 -26Z"; glow += Ci(x, GA - 114, 46, LIT, 'opacity=".25"') + Ci(x, GA - 114, 20, LIT, 'opacity=".5"') + Ci(x, GA - 114, 7, "#fff3c9") + ell(x, GA + 36, span * 0.46, 20, LIT, 'opacity=".2"'); }
        }
        function at(px, py, sc, inner) { return '<g transform="translate(' + f(px) + " " + f(py) + ") scale(" + sc + ')">' + inner + "</g>"; }
        function cast(d) { return P(d, SHADE, 'data-s="" fill-rule="evenodd"'); }
        var stars = S.layer({ h: 400, html: K.stars(W, 330, 80, 23) + K.crescent(W * 0.16, 120, 30, "#fff6dc", -30) });
        var sun = S.layer({ w: 300, h: 300, html: '<defs><radialGradient id="' + S.uid + '-s"><stop offset="0" stop-color="#fff3c9"/><stop offset=".3" stop-color="#ffd98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>' + Ci(150, 150, 148, "url(#" + S.uid + "-s)") + Ci(150, 150, 36, "#fff3c9") });
        var yard = S.layer({ flat: true, html:
          R(0, AT, W, GA - AT, "#b7c9a6") + R(0, AT + 96, W, GA - AT - 96, "#6f9a72") + P(trees, "#3f6e58") + P(dome, "#dccba8") + K.finial(DX, AT - 122, 40, GOLD) +
          R(0, GA, W, 1000 - GA, "#e4d2ac") + R(0, GA, W, 16, "#cdb88c") + P("M0 " + (GA + 62) + "H" + f(W) + "M0 " + (GA + 150) + "H" + f(W) + "M0 " + (GA + 270) + "H" + f(W), "none", St(EDGE, 2, ' opacity=".28"')) +
          at(cx, DY, 1, P(K.khatim(0, 0, RD * 1.3, 0), "#d6c296", 'transform="scale(1 ' + KF + ')"') + ell(0, 0, RD, RD * KF, "#f3e8cc", St(EDGE, 5)) + ell(0, 0, RD * 0.46, RD * 0.46 * KF, "none", St(EDGE, 1.5, ' opacity=".6"')) +
            (function () { var s = "", h; for (h = 0; h <= 12; h++) { a = Math.PI * h / 12; s += Ln(Math.cos(a) * RD * 0.52, Math.sin(a) * RD * 0.52 * KF, Math.cos(a) * RD * 0.93, Math.sin(a) * RD * 0.93 * KF, EDGE, h % 3 ? 2 : 5); } return s; })()) +
          at(FX, FY, k, ell(0, 0, 108, 58, "#d9c7a3", St(EDGE, 3)) + ell(0, 2, 90, 46, "#6fb3c0") + ell(-20, -8, 44, 14, "#bfe6e0", 'opacity=".5"')) + at(TX, TY, k, ell(0, 0, 40, 16, "#b89a6a")) +
          '<g data-sh="" opacity="0">' + at(0, GA, 1, cast(arc)) + at(TX, TY, k, cast(tree)) + (tall ? "" : at(cx - W * 0.41, 648, 0.9, cast(tree))) + at(FX, FY, k, cast(fount)) + at(cx, DY, 1, cast(gno)) + "</g>" +
          at(0, GA, 1, P(arc, STONE, 'fill-rule="evenodd"') + P(caps, "none", St(EDGE, 5)) + R(x0, AT - GA + 14, W - 2 * x0, 12, "#2a8a90") + R(x0, AT - GA - 16, W - 2 * x0, 20, "#b5634a")) + P(lampD, "#8c6d3b", St("#8c6d3b", 1.5)) +
          at(FX, FY, k, P(fount, STONE, St(EDGE, 2)) + P("M-4 -84Q-30 -130 -40 -90M4 -84Q30 -130 40 -90M0 -84V-124", "none", St("#ffffff", 3, ' opacity=".8"'))) +
          at(TX, TY, k, R(-8, -120, 16, 120, "#6b4a32") + P(crown, "#3d7a5a") + Ci(-30, -150, 7, "#e9a36b") + Ci(22, -190, 7, "#e9a36b") + Ci(48, -128, 7, "#e9a36b") + Ci(-8, -118, 7, "#e9a36b")) +
          (tall ? "" : at(cx - W * 0.41, 648, 0.9, R(-8, -120, 16, 120, "#6b4a32") + P(crown, "#3d7a5a"))) + at(cx, DY, 1, P(gno, "#8c6d3b", St("#5a4424", 1.5))) });
        var tint = S.layer({ html: P(trees + dome + "M0 " + (AT - 18) + "H" + f(W) + "V1000H0Z", "currentColor") });
        var lights = S.layer({ html: glow + P(K.arch(DX - 40, AT - 12, 14, 30, "round") + K.arch(DX, AT - 12, 14, 30, "round") + K.arch(DX + 40, AT - 12, 14, 30, "round"), LIT) });
        var sh = yard.qa("[data-s]"), shG = yard.q("[data-sh]"), mNow = "", oNow = "", cNow = "";
        return {
          update: function (p) {
            var t = K.seg(p, 0.05, 0.8), th = 1.19 * Math.sin(Math.PI * t), L = Math.min(3.4, 1 / Math.tan(Math.max(th, 0.02))), al = Math.PI * t, m, c, i;
            S.bg("linear-gradient(" + K.ramp(SKY, p) + " 0%," + K.ramp(LOW, p) + " 58%)");
            sun.t(K.lerp(0.06, 0.94, t) * W - 150, AT + 70 - Math.sin(al) * (AT - 14) - 150, 1, 1 - K.seg(p, 0.8, 0.83));
            // One shear lays every standing shape down on the floor, away from the sun.
            m = "matrix(1 0 " + (-L * Math.cos(al)).toFixed(3) + " " + (-KF * L * Math.sin(al)).toFixed(3) + " 0 0)";
            if (m !== mNow) { mNow = m; for (i = 0; i < sh.length; i++) sh[i].setAttribute("transform", m); }
            c = (0.42 * K.seg(th, 0.04, 0.24)).toFixed(2); if (c !== oNow) { oNow = c; shG.setAttribute("opacity", c); }
            c = K.ramp(TINT, p); if (c !== cNow) { cNow = c; tint.el.style.color = c; }
            tint.t(0, 0, 1, num(DEEP, p)); lights.t(0, 0, 1, K.seg(p, 0.79, 0.87)); stars.t(0, 0, 1, K.seg(p, 0.84, 0.92));
            S.count(p < 0.94 ? S.num(Math.floor(6.001 + 12 * t + 2.6 * K.seg(p, 0.8, 0.92))) + ":" + S.num(0) + S.num(0) : "");
            S.veil(K.seg(p, 0.935, 0.99), S.pageBg);
            S.tone(p > 0.96 ? (S.pageDark ? "dark" : "light") : p > 0.06 && p < 0.79 ? "light" : "dark");
          }
        };
  
  },
};
