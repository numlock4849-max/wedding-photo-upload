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
    .select("slug, upload_open, created_at")
    .eq("slug", slug)
    .maybeSingle();

  if (error) return bad(500, error.message);

  // 이벤트가 없으면 닫힘 기본값으로 내려줌
  const event = data ?? { slug, upload_open: false, created_at: null };

  return NextResponse.json({ ok: true, event });
}