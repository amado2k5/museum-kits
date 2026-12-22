export type Colors = string | Array<string | number | Colors>;
export interface Slot { from: number; to: number; at: "top" | "mid"; small?: boolean; shade?: boolean | "strong" }
export interface Layer {
  el: HTMLElement; w: number; h: number;
  /** Place the layer: x and y in stage units, scale, opacity, turn in degrees. */
  t(x: number, y: number, scale?: number, opacity?: number, turn?: number): Layer;
  /** Scale so that the layer point (cx, cy) sits at the stage point (ox, oy). */
  zoom(scale: number, cx: number, cy: number, ox: number, oy: number, opacity?: number): Layer;
  q(selector: string): Element | null;
  qa(selector: string): Element[];
}
export interface Stage {
  /** A prefix for SVG ids, different for every mounted scene. */
  uid: string; id: string; colors: Record<string, any>; el: HTMLElement; stage: HTMLElement;
  /** Width in stage units. The height is always 1000. */
  W: number; H: 1000; u: number; vw: number; vh: number; portrait: boolean; rtl: boolean; lang: string; pageBg: string; pageDark: boolean;
  num(n: number): string; bg(css: string): void; veil(opacity: number, color?: string): void; tone(tone: "light" | "dark"): void; count(text: string): void;
  layer(options?: { w?: number; h?: number; html?: string; flat?: boolean }): Layer;
}
export interface Scene {
  id: string; pages: number; still: number; sideways?: boolean; colors: Record<string, Colors>; captions: Slot[];
  build(stage: Stage): { update(progress: number): void };
}
declare const scene: Scene;
export default scene;
