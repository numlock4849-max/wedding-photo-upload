import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const slug = String(searchParams.get("slug") || "").trim();
  if (!slug) return NextResponse.json({ ok: false, error: "slug required" }, { status: 400 });

  const { data, error } = await supabaseAdmin
    .from("events")
    .select("slug, upload_open")
    .eq("slug", slug)
    .maybeSingle();

  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

  // events에 없으면 자동 생성(기본 open)
  if (!data) {
    const { error: insErr } = await supabaseAdmin
      .from("events")
      .insert({ slug, upload_open: true });

    if (insErr) {
      return NextResponse.json({ ok: false, error: insErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, event: { slug, upload_open: true } });
  }

  return NextResponse.json({ ok: true, event: data });
}