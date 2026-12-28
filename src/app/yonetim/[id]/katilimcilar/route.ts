import { notFound } from "next/navigation";
import { participantsCsv } from "@/lib/csv";
import { getDb } from "@/lib/db";
import { getEvent, listParticipants } from "@/lib/events";
import { parseId } from "@/lib/params";
import { requireAdmin } from "@/lib/session";

/** Katılımcı listesini CSV olarak indirir. Başkan olmayanlar listeye ulaşmadan yönlendirilir. */
export async function GET(_: Request, { params }: RouteContext<"/yonetim/[id]/katilimcilar">) {
  await requireAdmin();
  const id = parseId((await params).id);
  const db = await getDb();
  const event = id ? await getEvent(db, id) : undefined;
  if (!event) notFound();

  return new Response(participantsCsv(await listParticipants(db, event.id)), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="katilimcilar-${event.id}.csv"`,
      // Kişisel veri içerir: tarayıcı ya da ara sunucu saklamasın.
      "Cache-Control": "private, no-store",
    },
  });
}
