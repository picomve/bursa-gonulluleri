import type { EventRow } from "./events.ts";
import { toLocalInput } from "./format.ts";

export type EventFilter = {
  /** Başlıkta ve buluşma yerinde aranan metin. */
  ara: string;
  /** Yalnızca yeri olan etkinlikler. */
  yer: boolean;
  /** Türkiye saatine göre ay, "2027-11" biçiminde; seçilmediyse boş. */
  ay: string;
};

type SearchParams = Record<string, string | string[] | undefined>;
type Filterable = Pick<EventRow, "title" | "location" | "starts_at" | "capacity" | "registered">;

export const SEARCH_MAX = 100;

const tidy = (text: string) => text.trim().replace(/\s+/g, " ");

/** Türkçe kuralla küçültür: "IĞDIR" → "ığdır", "İZMİR" → "izmir". */
const fold = (text: string) => text.normalize("NFC").toLocaleLowerCase("tr-TR");

const SOFTENED: Record<string, string> = { k: "ğ", ç: "c", p: "b", t: "d" };

/**
 * Sözcüğün metinde aranacak biçimleri. Sondaki sert ünsüz ek alınca yumuşar:
 * "temizlik" araması "temizliği" sözcüğünü de bulmalıdır.
 */
function wordForms(word: string) {
  const soft = SOFTENED[word.slice(-1)];
  return soft && word.length > 2 ? [word, word.slice(0, -1) + soft] : [word];
}

/** Adres çubuğundan gelen değerleri okur; geçersiz olanları yok sayar. */
export function parseFilter(params: SearchParams): EventFilter {
  const first = (name: string) => {
    const value = params[name];
    return (Array.isArray(value) ? value[0] : value) ?? "";
  };
  const ay = first("ay");
  return {
    ara: tidy(first("ara").slice(0, SEARCH_MAX)),
    yer: first("yer") === "1",
    ay: /^\d{4}-(0[1-9]|1[0-2])$/.test(ay) ? ay : "",
  };
}

/** Filtrenin paylaşılabilir adresi; boş seçimler adrese yazılmaz. */
export function filterHref(filter: EventFilter) {
  const params = new URLSearchParams();
  const ara = tidy(filter.ara);
  if (ara) params.set("ara", ara);
  if (filter.yer) params.set("yer", "1");
  if (filter.ay) params.set("ay", filter.ay);
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

export const isFiltered = (filter: EventFilter) => filterHref(filter) !== "/";

const monthOf = (date: Date) => toLocalInput(date).slice(0, 7);

/** Aranan her sözcük başlıkta ya da buluşma yerinde geçmelidir. */
export function filterEvents<T extends Filterable>(events: T[], filter: EventFilter): T[] {
  const words = fold(filter.ara).split(/\s+/).filter(Boolean).map(wordForms);
  return events.filter((event) => {
    if (filter.yer && event.registered >= event.capacity) return false;
    if (filter.ay && monthOf(event.starts_at) !== filter.ay) return false;
    const text = fold(`${event.title}\n${event.location}`);
    return words.every((forms) => forms.some((form) => text.includes(form)));
  });
}

const monthName = new Intl.DateTimeFormat("tr-TR", { month: "long", year: "numeric", timeZone: "UTC" });

/**
 * Etkinliği olan aylar, tarih sırasıyla. Seçili ayda artık etkinlik kalmadıysa
 * da listede durur; yoksa kutu, adresteki seçimi göstermezdi.
 */
export function monthOptions(events: Pick<EventRow, "starts_at">[], selected = "") {
  const months = new Set(events.map((event) => monthOf(event.starts_at)));
  if (selected) months.add(selected);
  return [...months].sort().map((value) => ({ value, label: monthName.format(new Date(`${value}-01T00:00:00Z`)) }));
}
