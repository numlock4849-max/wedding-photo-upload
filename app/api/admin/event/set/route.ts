import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// ✅ Supabase는 Node 런타임이 안전함
export const runtime = "nodejs";

function bad(status: number, msg: string) {
  return NextResponse.json({ ok: false, error: msg }, { status });
}

export async function POST(req: Request) {
  try {
    // ✅ 관리자 토큰 검사 (반드시 서버에서)
    const token = req.headers.get("x-admin-token") || "";
    const expected = process.env.ADMIN_TOKEN || "";

    if (!expected) return bad(500, "서버에 ADMIN_TOKEN이 설정되지 않았어(.env.local 확인)");
    if (!token || token !== expected) return bad(401, "관리자 비밀번호가 틀렸습니다");

    // ✅ body 파싱
    const body = await req.json().catch(() => null);
    if (!body) return bad(400, "JSON body가 비어있음");

    const slug = String(body?.slug || "").trim();
    const upload_open = Boolean(body?.upload_open);

    if (!slug) return bad(400, "slug required");

    // ✅ service role 로 DB 수정
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    if (!url) return bad(500, "NEXT_PUBLIC_SUPABASE_URL 누락");
    if (!key) return bad(500, "SUPABASE_SERVICE_ROLE_KEY 누락");

    const supabase = createClient(url, key);

    // events 테이블에 slug가 없으면 생성(upsert), 있으면 업데이트
    const { error } = await supabase
      .from("events")
      .upsert({ slug, upload_open }, { onConflict: "slug" });

    if (error) return bad(500, error.message);

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message || "서버 에러" },
      { status: 500 }
    );
  }
}