import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function bad(status: number, msg: string) {
  return NextResponse.json({ ok: false, error: msg }, { status });
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const photo_id = String(body?.photo_id || "").trim();
  const client_id = String(body?.client_id || "").trim();
  if (!photo_id) return bad(400, "photo_id required");
  if (!client_id) return bad(400, "client_id required");

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // 이미 좋아요 했는지 확인
  const exists = await supabase
    .from("photo_likes")
    .select("id")
    .eq("photo_id", photo_id)
    .eq("client_id", client_id)
    .maybeSingle();

  let liked = false;

  if (exists.data?.id) {
    await supabase.from("photo_likes").delete().eq("id", exists.data.id);
    liked = false;
  } else {
    const ins = await supabase.from("photo_likes").insert({ photo_id, client_id });
    if (ins.error) return bad(500, ins.error.message);
    liked = true;
  }

  const cnt = await supabase
    .from("photo_likes")
    .select("id", { count: "exact", head: true })
    .eq("photo_id", photo_id);

  return NextResponse.json({ ok: true, liked, count: cnt.count || 0 });
}