import type { Answer, Engine } from "./engine.js";
/** The element behind `<ask-site>`. Importing this file registers it. */
export interface AskSiteElement extends HTMLElement {
  readonly engine: Engine;
  ask(question: string): Promise<void>;
}
declare global {
  interface HTMLElementTagNameMap { "ask-site": AskSiteElement }
  interface HTMLElementEventMap { "ask-answer": CustomEvent<Answer> }
}
