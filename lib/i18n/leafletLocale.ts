import {
  normalizeLeafletLocale,
  type LeafletLocale,
} from "@/lib/i18n/locale";
import { SESSION } from "@/lib/storage";

export function readSessionLocale(
  storage: Pick<Storage, "getItem"> | null | undefined = typeof sessionStorage !== "undefined"
    ? sessionStorage
    : null,
): LeafletLocale {
  if (!storage) return "ko";
  return normalizeLeafletLocale(storage.getItem(SESSION.leafletLocale));
}

export function writeSessionLocale(
  locale: LeafletLocale,
  storage: Pick<Storage, "setItem"> | null | undefined = typeof sessionStorage !== "undefined"
    ? sessionStorage
    : null,
) {
  if (!storage) return;
  storage.setItem(SESSION.leafletLocale, locale);
}
