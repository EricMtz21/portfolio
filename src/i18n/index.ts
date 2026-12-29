import { es } from "./es";
import { en } from "./en";
import type { Dictionary } from "./types";

export const locales = ["es", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "es";

const dictionaries: Record<Locale, Dictionary> = { es, en };

export function getDict(locale: string | undefined): Dictionary {
  return dictionaries[(locale as Locale) ?? defaultLocale] ?? dictionaries[defaultLocale];
}

export type { Dictionary, Profile, Project, UiStrings, Mode, Mood } from "./types";
