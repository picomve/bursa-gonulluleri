import assert from "node:assert/strict";
import { test } from "node:test";
import { participantsCsv, toCsv } from "../src/lib/csv.ts";

const person = (full_name: string, registered_at = "2027-11-09T10:05:00+03:00") => ({
  id: 7,
  full_name,
  email: "kisi@ornek.test",
  registered_at: new Date(registered_at),
});
/** Tek hücrelik dosyanın BOM ve satır sonu dışındaki içeriği. */
const cell = (value: string) => toCsv([[value]]).slice(1, -2);

test("liste başlık, sıra, ad, e-posta ve kayıt tarihiyle yazılır", () => {
  assert.equal(
    participantsCsv([person("Elif Yılmaz"), person("Mert Şahin")]),
    "\uFEFFSıra;Ad soyad;E-posta;Kayıt tarihi\r\n" +
      "1;Elif Yılmaz;kisi@ornek.test;09.11.2027 10:05\r\n" +
      "2;Mert Şahin;kisi@ornek.test;09.11.2027 10:05\r\n",
  );
});

test("dosya UTF-8 BOM ile başlar", () => {
  const bytes = new TextEncoder().encode(participantsCsv([]));
  assert.deepEqual([...bytes.slice(0, 3)], [0xef, 0xbb, 0xbf]);
});

test("kayıt tarihi Türkiye saatiyle yazılır", () => {
  // UTC'de 31 Aralık 21.30, Türkiye'de 1 Ocak 00.30.
  assert.match(participantsCsv([person("Ece Kaya", "2026-12-31T21:30:00Z")]), /;01\.01\.2027 00:30\r\n$/);
});

test("tırnak, noktalı virgül ve satır sonu kaçırılır", () => {
  assert.equal(cell('Can "Cano" Demir'), '"Can ""Cano"" Demir"');
  assert.equal(cell("Kaya; Derya"), '"Kaya; Derya"');
  assert.equal(cell("Emre\nÇelik"), '"Emre\nÇelik"');
  assert.equal(cell("Emre\r\nÇelik"), '"Emre\r\nÇelik"');
  assert.equal(cell("Ayşe Nur Öztürk"), "Ayşe Nur Öztürk");
});

test("formül gibi başlayan değerler metne çevrilir", () => {
  assert.equal(cell("=1+1"), "'=1+1");
  assert.equal(cell("+90 555"), "'+90 555");
  assert.equal(cell("-2+3"), "'-2+3");
  assert.equal(cell("@SUM(A1)"), "'@SUM(A1)");
  assert.equal(cell("\t=1+1"), "'\t=1+1");
  assert.equal(cell('=HYPERLINK("http://ornek.test";"Tıkla")'), `"'=HYPERLINK(""http://ornek.test"";""Tıkla"")"`);
});

test("içinde bu işaretler geçen sıradan değerler değişmez", () => {
  assert.equal(cell("Ayşe-Nur Kaya"), "Ayşe-Nur Kaya");
  assert.equal(cell("ad+etiket@ornek.test"), "ad+etiket@ornek.test");
});
