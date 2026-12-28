import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { removeEvent } from "@/app/actions";
import { EventForm } from "@/components/event-form";
import { SubmitButton } from "@/components/form-bits";
import { Quota } from "@/components/quota";
import { getDb } from "@/lib/db";
import { getEvent, listParticipants, listWaitlist, type WaitlistEntry } from "@/lib/events";
import { toLocalInput } from "@/lib/format";
import { parseId } from "@/lib/params";
import { requireAdmin } from "@/lib/session";

export const metadata: Metadata = { title: "Etkinliği düzenle" };

function PeopleTable({ people, label }: { people: WaitlistEntry[]; label: string }) {
  return (
    <div className="max-h-112 overflow-auto rounded-md border border-cizgi bg-kagit" tabIndex={0} role="region" aria-label={label}>
      <table className="w-full text-left">
        <thead className="sticky top-0 bg-sir text-sm text-soluk">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Sıra</th>
            <th scope="col" className="px-4 py-3 font-semibold">Ad soyad</th>
            <th scope="col" className="px-4 py-3 font-semibold">E-posta</th>
          </tr>
        </thead>
        <tbody>
          {people.map((person, index) => (
            <tr key={person.id} className="border-t border-cizgi">
              <td className="px-4 py-2.5 text-soluk tabular-nums">{index + 1}</td>
              <td className="px-4 py-2.5 font-medium">{person.full_name}</td>
              <td className="px-4 py-2.5">{person.email}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default async function ManageEventPage({ params, searchParams }: PageProps<"/yonetim/[id]">) {
  await requireAdmin();
  const id = parseId((await params).id);
  const db = await getDb();
  const event = id ? await getEvent(db, id) : undefined;
  if (!event) notFound();
  const participants = await listParticipants(db, event.id);
  const waitlist = await listWaitlist(db, event.id);
  const saved = (await searchParams).kaydedildi === "1";

  return (
    <>
      <Link href="/yonetim" className="baglanti">Etkinlik yönetimi</Link>
      <h1 className="mt-6 text-4xl font-bold wrap-anywhere">{event.title}</h1>
      <div className="mt-5"><Quota capacity={event.capacity} registered={event.registered} /></div>
      {saved && (
        <p role="status" className="mt-6 max-w-2xl rounded-md border border-turkuaz/40 bg-turkuaz/10 px-4 py-3 font-medium">
          Etkinlik yayında. <Link href={`/etkinlik/${event.id}`} className="baglanti">Sayfasını gör</Link>
        </p>
      )}

      <section className="mt-12">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <h2 className="text-2xl font-bold">Katılımcılar</h2>
          {participants.length > 0 && (
            <a href={`/yonetim/${event.id}/katilimcilar`} className="dugme-acik">Listeyi indir</a>
          )}
        </div>
        {participants.length > 0 ? (
          <PeopleTable people={participants} label="Katılımcı listesi" />
        ) : (
          <p className="text-soluk">Henüz kaydolan yok.</p>
        )}
      </section>

      <section className="mt-12">
        <h2 className="mb-4 text-2xl font-bold">Yedek liste</h2>
        {waitlist.length > 0 ? (
          <PeopleTable people={waitlist} label="Yedek liste" />
        ) : (
          <p className="text-soluk">Yedekte bekleyen yok.</p>
        )}
      </section>

      <section className="mt-12">
        <h2 className="mb-5 text-2xl font-bold">Etkinlik bilgileri</h2>
        <EventForm
          eventId={event.id}
          initial={{
            title: event.title,
            description: event.description,
            location: event.location,
            starts_at: toLocalInput(event.starts_at),
            capacity: String(event.capacity),
          }}
        />
      </section>

      <details className="mt-12 max-w-2xl border-t border-cizgi pt-5">
        <summary className="min-h-11 cursor-pointer font-semibold text-mercan">Etkinliği sil</summary>
        <form action={removeEvent} className="mt-3 grid justify-items-start gap-4">
          <input type="hidden" name="event_id" value={event.id} />
          <p>Etkinlik ve {event.registered} kişinin kaydı silinir. Bu işlem geri alınamaz.</p>
          <SubmitButton className="dugme bg-mercan hover:bg-mercan/85">Kalıcı olarak sil</SubmitButton>
        </form>
      </details>
    </>
  );
}
