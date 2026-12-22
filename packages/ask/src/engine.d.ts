export interface Passage {
  title: string;
  heading: string;
  /** The page, with the heading's anchor when it has one. */
  url: string;
  text: string;
  sentences: string[];
  /** Which sentence answers best, or -1. */
  key: number;
  score: number;
}
export interface Answer {
  question: string;
  found: boolean;
  /** "high" is not a promise that the answer is right. */
  confidence: "high" | "partial" | "none";
  type: string;
  passages: Passage[];
  /** Words of the question that the site never uses. */
  unknown: string[];
  /** The closest pages, when nothing was found. */
  nearest: { title: string; url: string }[];
  /** Every page that was considered, best first. */
  ranked?: string[];
}
export interface Meta {
  format: string; version: number; index: string; name: string; about: string; lang: string; pages: number; passages: number; shards: number; per: number;
  stop?: string[]; spellings?: Record<string, string>; same?: string[][]; light?: string[]; examples?: string[]; labels?: Record<string, string>;
}
export interface Engine {
  ask(question: string, options?: { most?: number }): Promise<Answer>;
  /** Every passage of one page, in order; null when the index does not have it. */
  read(url: string): Promise<{ url: string; title: string; sections: { heading: string; text: string }[] } | null>;
  open(): Promise<Meta>;
}
/** @param load returns a file of the index, parsed: load("ask.json") */
export function createEngine(load: (file: string) => Promise<any>): Engine;
