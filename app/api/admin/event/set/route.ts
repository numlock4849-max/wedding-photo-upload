// app/api/admin/event/set/route.ts
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

function bad(status: number, msg: string) {
  return NextResponse.json({ ok: false, error: msg }, { status });
}

export async function POST(req: Request) {
  const token = req.headers.get("x-admin-token") || "";
  const expected = process.env.ADMIN_TOKEN || "";

  if (!expected) return bad(500, "서버에 ADMIN_TOKEN이 설정되지 않았어");
  if (!token || token !== expected) return bad(401, "관리자 비밀번호가 틀렸습니다");

  const body = await req.json().catch(() => null);
  const slug = String(body?.slug || "").trim();
  const upload_open = Boolean(body?.upload_open);

  if (!slug) return bad(400, "slug required");

  const supabase = getSupabaseAdmin();

  const { error } = await supabase
    .from("events")
    .upsert({ slug, upload_open }, { onConflict: "slug" });

  if (error) return bad(500, error.message);

  return NextResponse.json({ ok: true });
}