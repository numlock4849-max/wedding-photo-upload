import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function bad(status: number, msg: string) {
  return NextResponse.json({ ok: false, error: msg }, { status });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const photo_ids: string[] = Array.isArray(body?.photo_ids) ? body.photo_ids : [];
  const client_id = String(body?.client_id || "").trim();
  if (!photo_ids.length) return NextResponse.json({ ok: true, counts: {}, myLiked: {} });

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // 좋아요 목록 가져오기
  const all = await supabase
    .from("photo_likes")
    .select("photo_id, client_id")
    .in("photo_id", photo_ids);

  if (all.error) return bad(500, all.error.message);

  const counts: Record<string, number> = {};
  const myLiked: Record<string, boolean> = {};

  for (const id of photo_ids) counts[id] = 0;

  for (const r of all.data || []) {
    counts[r.photo_id] = (counts[r.photo_id] || 0) + 1;
    if (client_id && r.client_id === client_id) myLiked[r.photo_id] = true;
  }

  return NextResponse.json({ ok: true, counts, myLiked });
}