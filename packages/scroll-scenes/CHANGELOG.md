# Changelog

## 0.1.1

- Fixed: a scene copied with `scroll-scenes add` failed the type check of a strict TypeScript project, Astro's `astro check` included. The command now writes a small type file beside each scene. If you copied a scene before, run the same command again: it adds that file and keeps everything you changed.
- The README shows how to use a scene in Astro, with and without `ClientRouter`.

## 0.1.0

The first version.

- Six scenes drawn in code: `skyline`, `voyage`, `observatory`, `waterwheel`, `compass`, `sundial`.
- `mount()`, with a skip button, a still version for reduced motion, right to left, and `destroy()`.
- `kit.js`, the drawing parts for scenes of your own.
- `scroll-scenes add <scene>`, which copies a scene into your project and keeps files you have changed.
- TypeScript types.

Until 1.0.0 a new middle number can change how things are called. It will say so here.
