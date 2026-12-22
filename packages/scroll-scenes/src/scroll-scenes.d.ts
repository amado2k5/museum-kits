import type { Scene, Colors } from "./scene.js";
export type { Scene, Slot, Stage, Layer, Colors } from "./scene.js";
export * as kit from "./kit.js";
export interface MountOptions {
  /** Replace some of the scene's colours. Only #rrggbb values, in the same shape as the scene's own. */
  colors?: Partial<Record<string, Colors>>;
  /** Length of the scene, in window heights. */
  pages?: number;
  /** "auto" is still for readers who ask for reduced motion; "still" is still for everyone. */
  motion?: "auto" | "still";
  /** Which moment, 0 to 1, the still version shows. */
  still?: number;
  /** The #rrggbb colour the scene ends in. The default is the page's own background. */
  background?: string;
  /** Text of the skip button. */
  skip?: string;
  /** Text of the scroll hint. */
  hint?: string;
}
export interface Mounted {
  readonly progress: number;
  /** Build again after a change of theme, direction or language. */
  refresh(): void;
  /** Remove the scene and leave the captions as they were written. */
  destroy(): void;
}
/** Turns an element into a scroll scene. Its children become the captions, in order. */
export function mount(element: Element, scene: Scene, options?: MountOptions): Mounted;
export function schedule(count: number, slots: import("./scene.js").Slot[]): import("./scene.js").Slot[];
