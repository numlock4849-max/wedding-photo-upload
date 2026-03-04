import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";

export async function POST(req: Request) {
  try {
    const fd = await req.formData();

    const token = String(fd.get("token") || "");
    const slug = String(fd.get("slug") || "").trim();

    if (token !== process.env.ADMIN_TOKEN) {
      return NextResponse.json({ ok: false, error: "관리자 인증 실패" }, { status: 401 });
    }
    if (!slug) return NextResponse.json({ ok: false, error: "slug required" }, { status: 400 });

    // slug 검증: 소문자/숫자/하이픈만, 3~60
    if (!/^[a-z0-9-]{3,60}$/.test(slug)) {
      return NextResponse.json(
        { ok: false, error: "slug는 소문자/숫자/하이픈만 가능(3~60자)" },
        { status: 400 }
      );
    }

    const { error } = await supabaseAdmin
      .from("events")
      .upsert({ slug, upload_open: true }, { onConflict: "slug" });

    if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });

    return NextResponse.json({ ok: true, event: { slug, upload_open: true } });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e?.message || "server error" }, { status: 500 });
  }
}