import type { Participant } from "./events.ts";
import { toLocalInput } from "./format.ts";

// Türkçe Excel dosyayı çift tıklayınca düzgün açsın diye: BOM, UTF-8'i tanıtır;
// noktalı virgül, Türkçe bölge ayarının sütun ayırıcısıdır.
const BOM = "\uFEFF";
const SEPARATOR = ";";
const NEWLINE = "\r\n";

function cell(value: string | number) {
  let text = String(value);
  // Excel =, +, - ve @ ile başlayan hücreyi formül sayar; baştaki kesme işareti onu metin yapar.
  if (/^\s*[=+\-@＝＋－＠]/.test(text)) text = `'${text}`;
  return /[";\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export const toCsv = (rows: (string | number)[][]) =>
  BOM + rows.map((row) => row.map(cell).join(SEPARATOR) + NEWLINE).join("");

/** Türkiye saatiyle "09.11.2027 10:05"; Türkçe Excel bunu tarih olarak tanır. */
function formatDateTime(date: Date) {
  const [day, time] = toLocalInput(date).split("T");
  return `${day.split("-").reverse().join(".")} ${time}`;
}

export const participantsCsv = (participants: Participant[]) =>
  toCsv([
    ["Sıra", "Ad soyad", "E-posta", "Kayıt tarihi"],
    ...participants.map((person, index) => [
      index + 1,
      person.full_name,
      person.email,
      formatDateTime(person.registered_at),
    ]),
  ]);
