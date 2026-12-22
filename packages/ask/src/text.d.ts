export interface Words { lang?: string; stop?: string[]; spellings?: Record<string, string> }
export function normalize(text: string): string;
export function stem(word: string): string;
/** `words` splits a text; `terms` also drops small words and endings, as the index does. */
export function reader(options?: Words): { english: boolean; words(text: string): string[]; terms(text: string): string[] };
export function hash(text: string): number;
export function sentences(text: string): string[];
