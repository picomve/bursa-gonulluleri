import assert from "node:assert/strict";
import { test } from "node:test";
import { filterEvents, filterHref, isFiltered, monthOptions, parseFilter } from "../src/lib/filtre.ts";

const empty = { ara: "", yer: false, ay: "" };

const event = (title: string, location: string, starts_at: string, registered = 0, capacity = 10) => ({
  title,
  location,
  starts_at: new Date(starts_at),
  registered,
  capacity,
});

const events = [
  event("Kıyı temizliği", "Nilüfer, Bursa", "2027-01-17T10:00:00+03:00", 4),
  event("Mama dağıtımı", "Osmangazi, Bursa", "2027-11-09T10:00:00+03:00", 10),
  event("Fidan dikimi", "Uludağ yamacı, Bursa", "2027-11-16T09:30:00+03:00", 9),
  event("IĞDIR buluşması", "İZMİR Caddesi", "2027-12-05T12:00:00+03:00", 0),
];
const titles = (filter: Partial<typeof empty>) =>
  filterEvents(events, { ...empty, ...filter }).map((e) => e.title);

test("filtre boşken bütün etkinlikler aynı sırayla kalır", () => {
  assert.deepEqual(filterEvents(events, empty), events);
});

test("arama başlıkta ve buluşma yerinde yapılır", () => {
  assert.deepEqual(titles({ ara: "fidan" }), ["Fidan dikimi"]);
  assert.deepEqual(titles({ ara: "osmangazi" }), ["Mama dağıtımı"]);
  assert.deepEqual(titles({ ara: "olmayan" }), []);
});

test("birden çok sözcüğün hepsi aranır, sırası önemli değildir", () => {
  assert.deepEqual(titles({ ara: "uludağ fidan" }), ["Fidan dikimi"]);
  assert.deepEqual(titles({ ara: "uludağ mama" }), []);
});

test("büyük/küçük harf farkı Türkçe harflerde de sorun olmaz", () => {
  for (const ara of ["ığdır", "IĞDIR", "Iğdır", "izmir", "İZMİR", "İzmir"])
    assert.deepEqual(titles({ ara }), ["IĞDIR buluşması"], ara);
  assert.deepEqual(titles({ ara: "KIYI TEMİZLİĞİ" }), ["Kıyı temizliği"]);
  assert.deepEqual(titles({ ara: "NİLÜFER" }), ["Kıyı temizliği"]);
});

test("ayrık yazılmış Türkçe harfler de eşleşir", () => {
  assert.deepEqual(titles({ ara: "İzmir".normalize("NFD") }), ["IĞDIR buluşması"]);
});

test("ek alınca yumuşayan son harf aramayı bozmaz", () => {
  const softened = [
    event("Kıyı temizliği", "Bursa", "2027-01-17T10:00:00+03:00"),
    event("Ağacını dik", "Bursa", "2027-01-18T10:00:00+03:00"),
    event("Kitabını paylaş", "Bursa", "2027-01-19T10:00:00+03:00"),
  ];
  const search = (ara: string) => filterEvents(softened, { ...empty, ara }).map((e) => e.title);
  assert.deepEqual(search("temizlik"), ["Kıyı temizliği"]);
  assert.deepEqual(search("TEMİZLİK kıyı"), ["Kıyı temizliği"]);
  assert.deepEqual(search("ağaç"), ["Ağacını dik"]);
  assert.deepEqual(search("kitap"), ["Kitabını paylaş"]);
  // Yalnızca son harf esner; kısa sözcükler olduğu gibi aranır.
  assert.deepEqual(search("temizlikçi"), []);
  assert.deepEqual(search("aç"), []);
});

test("yalnızca yeri olanlar seçilince dolu etkinlikler gizlenir", () => {
  assert.deepEqual(titles({ yer: true }), ["Kıyı temizliği", "Fidan dikimi", "IĞDIR buluşması"]);
});

test("ay Türkiye saatine göre seçilir", () => {
  assert.deepEqual(titles({ ay: "2027-11" }), ["Mama dağıtımı", "Fidan dikimi"]);
  // UTC'de 30 Kasım 21.30, Türkiye'de 1 Aralık 00.30.
  const night = [event("Gece", "Bursa", "2027-11-30T21:30:00Z")];
  assert.equal(filterEvents(night, { ...empty, ay: "2027-12" }).length, 1);
  assert.equal(filterEvents(night, { ...empty, ay: "2027-11" }).length, 0);
});

test("seçimler birlikte uygulanır", () => {
  assert.deepEqual(titles({ ara: "bursa", yer: true, ay: "2027-11" }), ["Fidan dikimi"]);
});

test("adres okunur, geçersiz değerler yok sayılır", () => {
  assert.deepEqual(parseFilter({ ara: "fidan", yer: "1", ay: "2027-11" }), { ara: "fidan", yer: true, ay: "2027-11" });
  assert.deepEqual(parseFilter({}), empty);
  assert.deepEqual(parseFilter({ ara: "  ", yer: "evet", ay: "2027-13" }), empty);
  assert.deepEqual(parseFilter({ ara: ["  mama   dağıtımı ", "x"], ay: ["2027-01", "2027-02"] }), {
    ara: "mama dağıtımı",
    yer: false,
    ay: "2027-01",
  });
  assert.equal(parseFilter({ ara: "a".repeat(500) }).ara.length, 100);
});

test("adres yalnızca dolu seçimleri taşır ve geri okununca aynı filtreyi verir", () => {
  assert.equal(filterHref(empty), "/");
  assert.equal(filterHref({ ara: "fidan", yer: true, ay: "2027-11" }), "/?ara=fidan&yer=1&ay=2027-11");
  assert.equal(isFiltered(empty), false);
  assert.equal(isFiltered({ ...empty, yer: true }), true);

  const filter = { ara: "ığdır & İzmir", yer: true, ay: "2027-12" };
  const query = new URL(filterHref(filter), "http://localhost").searchParams;
  assert.deepEqual(parseFilter(Object.fromEntries(query)), filter);
});

test("ay seçenekleri tekrarsız, sıralı ve Türkçedir", () => {
  assert.deepEqual(monthOptions([...events].reverse()), [
    { value: "2027-01", label: "Ocak 2027" },
    { value: "2027-11", label: "Kasım 2027" },
    { value: "2027-12", label: "Aralık 2027" },
  ]);
});

test("adresteki ayda etkinlik kalmasa da seçenek listede durur", () => {
  assert.deepEqual(monthOptions([], "2027-03"), [{ value: "2027-03", label: "Mart 2027" }]);
});
