import { serviceVersion } from "../version";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ version: serviceVersion() }, { headers: { "Cache-Control": "no-store" } });
}
