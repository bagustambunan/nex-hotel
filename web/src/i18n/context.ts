import { createContext, useContext } from "react";
import type { Lang, T } from "./translate";

type I18n = { lang: Lang; setLang: (lang: Lang) => void; t: T };

export const I18nContext = createContext<I18n | null>(null);

export function useI18n() {
  const value = useContext(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <I18nProvider>");
  return value;
}
