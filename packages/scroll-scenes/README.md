# Scroll scenes

Illustrated intros that play as the reader scrolls. Six scenes, drawn in code: no image files, no video, no dependencies. Copy one, change the words and the colours, and own it.

![The voyage scene: a boat sails from a harbour through a storm to a lit town](https://raw.githubusercontent.com/amado2k5/museum-kits/main/docs/media/voyage.gif)

They come from [islam.museum](https://islam.museum), where the originals run live on the landing pages.

| Scene | What happens |
|---|---|
| `skyline` | Come down out of a sunset onto a city as its windows light. |
| `voyage` | A sailing boat leaves harbour at dawn, meets a storm and finds a lit town. |
| `observatory` | Night falls, the stars turn, and one stays still. |
| `waterwheel` | A river lifts itself over a town and into the fields. |
| `compass` | One circle becomes a star, and the star becomes a wall of tiles. |
| `sundial` | A whole day, told by one shadow. |

## Use it in a minute

Copy a scene into your project. The files are yours from then on:

```bash
npx github:amado2k5/museum-kits scenes add skyline --to src/scroll-scenes
```

Then write the captions as ordinary HTML and mount the scene on them:

```html
<link rel="stylesheet" href="scroll-scenes/scroll-scenes.css">

<section id="intro">
  <div><h1>A city at dusk</h1><p>Scroll, and the evening comes down.</p></div>
  <div><h2>The sun goes first</h2></div>
  <div><h2>Welcome in</h2><p><a href="#start">Start here</a></p></div>
</section>
<main id="start">Your page.</main>

<script type="module">
  import { mount } from "./scroll-scenes/scroll-scenes.js";
  import skyline from "./scroll-scenes/scenes/skyline.js";
  mount(document.querySelector("#intro"), skyline);
</script>
```

No build step is needed. Any number of captions works; they are spread over the scene.

### With npm and a bundler

```bash
npm install @museum-kits/scroll-scenes
```

```js
import { mount } from "@museum-kits/scroll-scenes";
import skyline from "@museum-kits/scroll-scenes/scenes/skyline";
import "@museum-kits/scroll-scenes/style.css";

mount(document.querySelector("#intro"), skyline);
```

With the package installed, `npx scroll-scenes add skyline` copies a scene out of it, for the day you want to change one.

In a TypeScript file, write `document.querySelector("#intro")!`: the `!` says that the element is there.

### In Astro

Add a scene with either of the two commands above, then use it in a page:

```astro
---
import "@museum-kits/scroll-scenes/style.css";
---
<section id="intro">
  <div><h1>A city at dusk</h1></div>
  <div><h2>Welcome in</h2></div>
</section>

<script>
  import { mount } from "@museum-kits/scroll-scenes";
  import skyline from "@museum-kits/scroll-scenes/scenes/skyline";
  mount(document.querySelector("#intro")!, skyline);
</script>
```

For copied files, import from `../scroll-scenes/` instead. If your site uses `ClientRouter`, mount the scene each time its page is shown and remove it when the reader leaves:

```astro
<script>
  import { mount } from "@museum-kits/scroll-scenes";
  import skyline from "@museum-kits/scroll-scenes/scenes/skyline";
  let scene: ReturnType<typeof mount> | undefined;
  document.addEventListener("astro:page-load", () => {
    const intro = document.querySelector("#intro");
    scene = intro ? mount(intro, skyline) : undefined;
  });
  document.addEventListener("astro:before-swap", () => scene?.destroy());
</script>
```

Tried with Astro 7.5 in Chromium, Firefox and WebKit.

### Pick by eye

To pick by eye instead, run the gallery. It lets you change words and colours and download one HTML file that works offline:

```bash
git clone https://github.com/amado2k5/museum-kits && cd museum-kits && npm install && npm run gallery && node tools/serve.mjs packages/scroll-scenes/dist/gallery
```

## What it promises

- **The page scrolls by itself.** Nothing takes over the wheel, the keys or the touch. The scene only reads the scroll position. Two exceptions, both asked for by the reader: the skip button (or Escape), and moving the focus to a link in a caption that is not showing.
- **Reduced motion is respected.** Those readers get one still picture and all the words, without the long scroll.
- **The words are yours and stay readable.** Captions are the section's own HTML, in your headings. Without JavaScript they are ordinary text.
- **Right to left works.** With `dir="rtl"`, scenes that travel sideways travel the other way.
- **It cleans up.** `destroy()` leaves the section as you wrote it.

Each scene, with the engine and the styles, is between 7 and 10 KB compressed. `node tools/build.mjs` prints the current sizes, and `node tools/speed.mjs` measures the script time of each frame on your computer.

## Options

```js
const scene = mount(element, skyline, {
  colors: { LIT: "#ffe0a0" },  // replace some of the scene's colours (#rrggbb)
  pages: 4,                    // length, in window heights
  motion: "still",             // still for everyone; "auto" is the default
  still: 0.6,                  // which moment the still version shows, 0 to 1
  background: "#ffffff",       // the colour the scene ends in; your page's own by default
  skip: "Skip",                // text of the skip button
  hint: "Scroll",              // text of the scroll hint
});
scene.progress;   // 0 to 1
scene.refresh();  // after a change of theme, direction or language
scene.destroy();
```

In CSS: `--ss-font`, `--ss-ink`, `--ss-accent`, `--ss-shadow`, and the same names ending in `-light` for captions over a light sky.

In React, Vue or Svelte, call `mount` when the element is on the page and `destroy` when it leaves. No wrapper is needed.

## Draw your own

A scene is one file: its colours, its caption times, and a `build` function that draws layers once and returns an `update(progress)` that moves them. `kit.js` has the drawing parts (windows, domes, arches, trees, towers, stars, easing). Start from [`skyline.js`](src/scenes/skyline.js), the shortest.

## What it is not

It is for one illustrated opening, not for animating every block of a page. For that, look at [GSAP ScrollTrigger](https://gsap.com/scroll/) or CSS [scroll-driven animations](https://developer.mozilla.org/docs/Web/CSS/CSS_scroll-driven_animations).

## Tested

Every scene, wide, tall and right to left, in Chromium, Firefox and WebKit, together with skipping, keyboard focus, reduced motion, no JavaScript, resizing and removal: `npm run test:browser`.

MIT licence.
