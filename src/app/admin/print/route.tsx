import { renderToBuffer } from "@react-pdf/renderer";
import { loadPrintWineList } from "../../../lib/print-wine-data";
import { readPrintOptions, winePrintOptions } from "../../../lib/print-wine-options";
import { PrintWineDocument } from "../../../lib/print-wine-template";
import { serviceUuid } from "../../../lib/service";
import { adminSession } from "../../../lib/supabase";

export const runtime = "nodejs";
const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function POST(request: Request) {
  const session = await adminSession();
  if (!session) return new Response("Accesso riservato agli amministratori SuPeR.", { status: 403, headers });
  const form = await request.formData().catch(() => null);
  const id = form?.get("restaurant");
  if (typeof id !== "string" || !serviceUuid.test(id)) return new Response("Ristorante non valido.", { status: 400, headers });
  const options = form && readPrintOptions(form);
  if (!options) return new Response("Seleziona almeno una sezione e verifica lingua e titoli.", { status: 400, headers });
  try {
    const data = await loadPrintWineList(id, session, options);
    if (!data) return new Response("Ristorante non trovato.", { status: 404, headers });
    if (!data.model.rows.length) return new Response("Le sezioni selezionate sono vuote o nascoste.", { status: 422, headers });
    const pdf = await renderToBuffer(<PrintWineDocument model={data.model} options={{ ...winePrintOptions, language: options.language, descriptions: options.descriptions }} />);
    if (pdf.byteLength > 4_000_000) return new Response("Il PDF supera il limite di 4 MB. Scarica le sezioni separatamente o disattiva le descrizioni.", { status: 413, headers });
    const slug = data.slug.replace(/[^a-z0-9-]/g, "") || "ristorante";
    const section = data.model.omitted.length === options.sections.length-1
      ? options.sections.find(section => !data.model.omitted.includes(section)) : "combined";
    const filename = `${section === "wines" ? "carta-vini" : `print-${section}`}-${slug}.pdf`;
    return new Response(new Uint8Array(pdf), { headers: { ...headers, "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "X-Print-Omitted": data.model.omitted.join(","), "X-Print-Logo-Skipped": data.logoSkipped ? "1" : "0",
      "X-Print-QR-Skipped": options.qr && !data.model.qr ? "1" : "0",
    } });
  } catch {
    return new Response("Generazione PDF non riuscita. Riprova o contatta SuPeR.", { status: 500, headers });
  }
}
