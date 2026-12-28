import Link from "next/link";
import { EventFilter } from "@/components/event-filter";
import { EventList } from "@/components/event-list";
import { Quota } from "@/components/quota";
import { getDb } from "@/lib/db";
import { listPastEvents, listUpcomingEvents } from "@/lib/events";
import { filterEvents, isFiltered, monthOptions, parseFilter } from "@/lib/filtre";
import { formatLong, formatTime } from "@/lib/format";
import { getUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const filter = parseFilter(await searchParams);
  const db = await getDb();
  const [upcoming, past, user] = await Promise.all([listUpcomingEvents(db), listPastEvents(db), getUser()]);
  // Öne çıkan: yeri olan en yakın etkinlik.
  const next = upcoming.find((event) => event.registered < event.capacity);
  const found = filterEvents(upcoming, filter);

  return (
    <>
      <section className="grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-12">
        <div>
          <h1 className="text-4xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
            Bursa için birkaç saatin var mı?
          </h1>
          <p className="mt-5 max-w-md text-lg text-soluk">
            Fidan dikiyor, sokak hayvanlarını besliyor, çay kıyısını temizliyoruz. Bir etkinlik seç,
            yerini ayır, gel.
          </p>
          {!user && (
            <Link href="/uye-ol" className="dugme mt-6">Üye ol</Link>
          )}
        </div>
        {next && (
          <article className="rounded-lg bg-cini p-6 text-white sm:p-8">
            <p className="text-buz">Yeri olan en yakın etkinlik</p>
            <h2 className="mt-2 text-3xl leading-tight font-bold wrap-anywhere">{next.title}</h2>
            <p className="mt-3">
              {formatLong(next.starts_at)}, {formatTime(next.starts_at)}
              <br />
              {next.location}
            </p>
            <div className="mt-6">
              <Quota capacity={next.capacity} registered={next.registered} onDark />
            </div>
            <Link
              href={`/etkinlik/${next.id}`}
              className="mt-6 inline-flex min-h-11 items-center rounded-md bg-white px-5 py-2.5 font-semibold text-cini hover:bg-buz focus-visible:outline-white"
            >
              Etkinliğe bak
            </Link>
          </article>
        )}
      </section>

      <section className="mt-16">
        <h2 className="mb-5 text-2xl font-bold">Yaklaşan etkinlikler</h2>
        {upcoming.length > 0 ? (
          <>
            <EventFilter filter={filter} months={monthOptions(upcoming, filter.ay)} />
            <div role="status">
              {isFiltered(filter) && (
                <p className={found.length > 0 ? "mb-4 text-soluk" : "border-y border-cizgi py-8"}>
                  {found.length > 0 ? `${found.length} etkinlik bulundu.` : "Aramana uyan etkinlik yok."}{" "}
                  <Link href="/" scroll={false} className="baglanti">Filtreleri temizle</Link>
                </p>
              )}
            </div>
            {found.length > 0 && <EventList events={found} />}
          </>
        ) : (
          <p className="border-y border-cizgi py-8 text-soluk">
            Şu an ilan edilmiş etkinlik yok. Yeni etkinlikler burada görünecek.
          </p>
        )}
      </section>

      {past.length > 0 && (
        <section className="mt-16">
          <h2 className="mb-5 text-2xl font-bold">Geçmiş etkinlikler</h2>
          <EventList events={past} past />
        </section>
      )}
    </>
  );
}
