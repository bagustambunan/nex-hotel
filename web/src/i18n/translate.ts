import { en, type Key } from "./en";
import { th } from "./th";

export type Lang = "en" | "th";
export type Vars = Record<string, string | number>;
export type T = (key: Key, vars?: Vars) => string;

const dictionaries: Record<Lang, Record<Key, string>> = { en, th };

// "Imported {imported}" + { imported: 3 } -> "Imported 3"
export const translate = (lang: Lang, key: Key, vars?: Vars) =>
  dictionaries[lang][key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars?.[name] ?? ""));
