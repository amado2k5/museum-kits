export interface Page { url: string; title: string; passages: { heading: string; anchor: string; text: string }[] }
export interface Settings {
  name?: string; about?: string; lang?: string; url?: string; kind?: "markdown"; links?: "clean" | "file";
  /** About how long a passage may be, in words; 110 if left out. */
  words?: number;
  stop?: string[]; spellings?: Record<string, string>; same?: string[][]; light?: string[]; ignore?: string[]; exclude?: string[]; examples?: string[]; labels?: Record<string, string>;
}
/** The files of the index, by name. Write them anywhere the engine can load them from. */
export function makeIndex(pages: Page[], settings?: Settings): Record<string, string>;
/** Reads the folder `source` and writes the index into `out`. If `out` is inside `source`, name it in `exclude`. */
export function buildIndex(settings: Settings & { source: string; out: string }): { pages: number; passages: number; bytes: number; files: number; skipped: string[] };
/** A `load` for createEngine that reads the files of makeIndex. */
export function memory(files: Record<string, string>): (file: string) => Promise<any>;
