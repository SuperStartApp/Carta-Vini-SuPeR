import { adminSession } from "../../../../lib/supabase";
import { serviceUuid } from "../../../../lib/service";

const privateHeaders = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET(request: Request) {
  const fail = (status: number, message: string) => new Response(message, { status, headers: privateHeaders });
  const session = await adminSession();
  if (!session) return fail(403, "Accesso riservato agli amministratori SuPeR.");
  const params = new URL(request.url).searchParams;
  const restaurant = params.get("restaurant");
  if (!restaurant || !serviceUuid.test(restaurant)) return fail(400, "Seleziona un ristorante.");

  const { data, error } = await session.db.rpc("swm_newsletter_export", { target_restaurant: restaurant });
  if (error) return fail(500, "Esportazione non riuscita.");
  if (!data) return fail(404, "Ristorante non trovato.");
  const { slug, emails } = data as { slug: string; emails: string[] };
  const plain = params.get("format") === "text";
  const encoder = new TextEncoder();
  let offset = 0;
  const body = new ReadableStream<Uint8Array>({
    start(controller) {
      if (!plain) controller.enqueue(encoder.encode("Email\r\n"));
    },
    pull(controller) {
      const chunk = emails.slice(offset, offset + 512);
      if (!chunk.length) {
        controller.close();
        return;
      }
      const lines = plain
        ? (offset ? "\n" : "") + chunk.join("\n")
        : chunk.map(email => `"${email.replaceAll('"', '""')}"\r\n`).join("");
      controller.enqueue(encoder.encode(lines));
      offset += chunk.length;
    },
  });
  return new Response(body, {
    headers: plain ? { ...privateHeaders, "Content-Type": "text/plain; charset=utf-8" } : {
      ...privateHeaders,
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="newsletter-${slug.replace(/[^a-z0-9-]/g, "")}.csv"`,
    },
  });
}
