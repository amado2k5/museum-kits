// Come down out of a sunset onto a city as its windows light.
// From https://islam.museum, where it runs live. MIT.
import * as K from "../kit.js";

export default {
  id: "skyline",
  pages: 5,
  still: 0.55,
  colors: {
    LIT: "#ffd98a",
    SKY_T: [[0, "#44507f"], [0.35, "#2c3563"], [0.7, "#0d2036"], [1, "#07141f"]],
    SKY_B: [[0, "#f3b075"], [0.25, "#e58c6c"], [0.5, "#a8648a"], [0.75, "#2a4a68"], [1, "#12304a"]],
    TONES: [
     [[0, "#d79a86"], [0.35, "#9a7896"], [0.7, "#2f4a66"], [1, "#22394f"]],
     [[0, "#b8788a"], [0.35, "#7a628c"], [0.7, "#25405a"], [1, "#1a3046"]],
     [[0, "#8a556f"], [0.35, "#54496f"], [0.7, "#17304a"], [1, "#11263a"]],
     [[0, "#5a3a55"], [0.35, "#372f52"], [0.7, "#0f2236"], [1, "#0b1a2a"]],
     [[0, "#2c2036"], [0.5, "#151a2c"], [1, "#060d16"]]
    ]
  },
  captions: [
    { from: 0, to: 0.13, at: "top" },
    { from: 0.17, to: 0.36, at: "top", small: true },
    { from: 0.4, to: 0.6, at: "top", small: true },
    { from: 0.64, to: 0.83, at: "top", small: true },
    { from: 0.93, to: 1, at: "mid" },
  ],
  build(S) {
    const { LIT, SKY_T, SKY_B, TONES } = S.colors;
    var CC = "currentColor";
    // The landmark in the middle: a hall with two wings and a clock tower. Change it for your own.
    function landmark(x, by, s) {
      return K.R(x - 270 * s, by - 190 * s, 540 * s, 190 * s, CC) + K.R(x - 120 * s, by - 250 * s, 240 * s, 62 * s, CC) + K.tower(x, by - 240 * s, 86 * s, 300 * s, "clock", CC) +
        K.P(K.dome(x - 200 * s, by - 190 * s, 130 * s, 78 * s, "round"), CC) + K.P(K.dome(x + 200 * s, by - 190 * s, 130 * s, 78 * s, "round"), CC) + K.tower(x - 330 * s, by, 40 * s, 330 * s, "spire", CC) + K.tower(x + 330 * s, by, 40 * s, 330 * s, "spire", CC);
    }
    function landmarkLights(x, by, s) {
      var m = K.Ci(x, by - 487 * s, 27 * s, LIT), j;
      for (j = -3; j <= 3; j++) m += K.P(K.arch(x + j * 66 * s, by - 36 * s, 28 * s, 96 * s, "round"), LIT) + K.R(x + j * 32 * s - 6 * s, by - 232 * s, 12 * s, 24 * s, LIT);
      return m;
    }
      var W = S.W, cx = W / 2, D = 560, ms = Math.min(1, W / 1050), TALL = 1900;
        function band(by, seed, sc, extra) { var c = K.town(W, by, seed, { fill: CC, lit: LIT, scale: sc }); return { body: c.body + K.R(-20, by - 1, W + 40, TALL - by, CC) + (extra || ""), win: c.win }; }
        var stars = S.layer({ html: K.stars(W, 640, Math.round(W / 12), 11) });
        var sun = S.layer({ w: 700, h: 700, html: '<defs><radialGradient id="' + S.uid + '-sun"><stop offset="0" stop-color="#fff0c8"/><stop offset=".28" stop-color="#ffd596" stop-opacity=".9"/><stop offset="1" stop-color="#f3b075" stop-opacity="0"/></radialGradient></defs>' + K.Ci(350, 350, 350, "url(#" + S.uid + "-sun)") + K.Ci(350, 350, 92, "#fff1cf") });
        var moon = S.layer({ w: 200, h: 200, html: K.Ci(100, 100, 96, "#dfe9f2", 'opacity=".07"') + K.crescent(100, 100, 50, "#f4f1e6", -32) });
        var clouds = S.layer({ w: W * 1.7, h: 520, html: K.cloud(W * 0.22, 210, 360, "#ffd9b8", 'opacity=".5"') + K.cloud(W * 0.78, 330, 480, "#ffc9a6", 'opacity=".42"') + K.cloud(W * 1.3, 190, 400, "#ffd9b8", 'opacity=".45"') });
        var hills = S.layer({ h: TALL, html: K.P(K.ridge(W, 700, 70, 21, TALL), CC) });
        var b1 = band(770, 31, 0.55), b2 = band(860, 47, 0.8), b3 = band(960, 59, 1.08);
        var far = S.layer({ h: TALL, html: b1.body }), farW = S.layer({ h: TALL, html: b1.win });
        var mid = S.layer({ h: TALL, html: b2.body + landmark(cx, 862, ms) }), midW = S.layer({ h: TALL, html: b2.win + landmarkLights(cx, 862, ms) });
        var near = S.layer({ h: TALL, html: b3.body }), nearW = S.layer({ h: TALL, html: b3.win });
        var x0 = W * 0.1, x1 = W * 0.9, lights = "", j, tt, lx, ly;
        for (j = 1; j < 14; j++) { tt = j / 14; lx = K.lerp(x0, x1, tt); ly = 640 + 4 * 90 * tt * (1 - tt); lights += K.Ci(lx, ly + 8, 13, LIT, 'opacity=".25"') + K.Ci(lx, ly + 8, 5, "#fff3cf"); }
        var fore = S.layer({ h: TALL, html: K.R(-20, 985, W + 40, TALL, CC) + K.palm(W * 0.1, 995, 430, 0.5, CC) + K.palm(W * 0.19, 1000, 300, -0.35, CC) + K.palm(W * 0.9, 995, 470, -0.55, CC) + K.cypress(W * 0.78, 992, 310, CC) + K.cypress(W * 0.83, 992, 230, CC) +
          K.P("M" + K.f(x0) + " 640Q" + K.f(cx) + " 820 " + K.f(x1) + " 640", "none", K.St(CC, 2.5)) });
        var foreL = S.layer({ h: TALL, html: lights });
        var rise = S.layer({ h: 2600, html: K.P(K.ridge(W, 150, 60, 77, 2600), S.pageBg) + K.P(K.ridge(W, 120, 70, 91, 400), S.pageBg, 'opacity=".45"') });
        var bands = [hills, far, mid, near, fore], fac = [0.22, 0.42, 0.68, 1, 1.36];
        return {
          update: function (p) {
            var t = K.seg(p, 0, 0.8), e = K.io(t), i, y, col;
            S.bg("linear-gradient(" + K.ramp(SKY_T, t) + "," + K.ramp(SKY_B, t) + ")");
            for (i = 0; i < bands.length; i++) { col = K.ramp(TONES[i], t); if (bands[i].col !== col) { bands[i].col = col; bands[i].el.style.color = col; } y = (1 - e) * D * fac[i]; bands[i].t(0, y, 1, 1); }
            farW.t(0, (1 - e) * D * fac[1], 1, K.seg(p, 0.4, 0.62)); midW.t(0, (1 - e) * D * fac[2], 1, K.seg(p, 0.48, 0.7)); nearW.t(0, (1 - e) * D * fac[3], 1, K.seg(p, 0.56, 0.78));
            foreL.t(0, (1 - e) * D * fac[4], 1, K.seg(p, 0.66, 0.8));
            stars.t(0, -40 * e, 1, K.seg(p, 0.3, 0.7));
            sun.t(cx + W * 0.17 - 350, K.lerp(80, 900, K.io(K.seg(p, 0, 0.52))), 1, 1 - K.seg(p, 0.45, 0.56));
            moon.t(cx - W * 0.29 - 100, K.lerp(470, 110, K.out(K.seg(p, 0.3, 0.8))), 1, K.seg(p, 0.3, 0.46));
            clouds.t(-p * W * 0.5, 40 - 60 * e, 1, 1 - 0.9 * K.seg(p, 0.35, 0.65));
            rise.t(0, K.lerp(1010, -260, K.io(K.seg(p, 0.82, 0.975))), 1, 1);
            S.tone(p > 0.9 && !S.pageDark ? "light" : "dark");
          }
        };
  
  },
};
