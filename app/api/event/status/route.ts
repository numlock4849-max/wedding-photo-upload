import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

function bad(status: number, msg: string) {
  return NextResponse.json({ ok: false, error: msg }, { status });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = String(searchParams.get("slug") || "").trim();
  if (!slug) return bad(400, "slug required");

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const { data, error } = await supabase
    .from("events")
    .select("slug, upload_open, end_at")
    .eq("slug", slug)
    .maybeSingle();

  if (error) return bad(500, error.message);
  if (!data) {
    return NextResponse.json({ ok: true, open: false, reason: "행사 없음", upload_open: false, end_at: null });
  }

  const now = Date.now();
  const end = data.end_at ? new Date(data.end_at).getTime() : null;

  const open = Boolean(data.upload_open) && (!end || now < end);

  return NextResponse.json({
    ok: true,
    open,
    upload_open: data.upload_open,
    end_at: data.end_at,
    reason: !data.upload_open ? "관리자가 닫음" : end && now >= end ? "종료시간 지남" : "열림",
  });
}