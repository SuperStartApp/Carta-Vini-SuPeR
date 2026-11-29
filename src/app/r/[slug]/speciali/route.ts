import { readPublicSpecials } from "../../../../lib/public-special-data";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const occasion = new URL(request.url).searchParams.get("occasione") ?? undefined;
  const headers = { "Cache-Control": "no-store" };
  try {
    const data = await readPublicSpecials(slug, occasion);
    if (!data || !data.occasion) return Response.json(null, { status: 404, headers });
    return Response.json(data, { headers });
  } catch {
    return Response.json(null, { status: 503, headers });
  }
}
