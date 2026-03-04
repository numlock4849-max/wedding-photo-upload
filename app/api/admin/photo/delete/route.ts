import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

function bad(status: number, msg: string) {
  return NextResponse.json({ ok: false, error: msg }, { status });
}

export async function POST(req: Request) {
  try {
    // 1) 관리자 토큰 체크
    const token = req.headers.get("x-admin-token") || "";
    const expected = process.env.ADMIN_TOKEN || "";
    if (!expected) return bad(500, "서버에 ADMIN_TOKEN이 설정되지 않았어(.env.local 확인)");
    if (!token || token !== expected) return bad(401, "관리자 비밀번호가 틀렸습니다");

    // 2) body 파싱
    const body = await req.json().catch(() => null);
    const id = String(body?.id || "").trim();
    const storage_path = String(body?.storage_path || "").trim();

    if (!id) return bad(400, "id required");
    if (!storage_path) return bad(400, "storage_path required");

    // 3) Supabase service role
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    if (!url) return bad(500, "NEXT_PUBLIC_SUPABASE_URL 누락");
    if (!key) return bad(500, "SUPABASE_SERVICE_ROLE_KEY 누락");

    const supabase = createClient(url, key);

    // 4) 스토리지 파일 삭제 (버킷명: guest-photos)
    const { error: storageError } = await supabase.storage
      .from("guest-photos")
      .remove([storage_path]);

    if (storageError) return bad(500, `스토리지 삭제 실패: ${storageError.message}`);

    // 5) DB 레코드 삭제 (테이블명: photos)
    const { error: dbError } = await supabase.from("photos").delete().eq("id", id);
    if (dbError) return bad(500, `DB 삭제 실패: ${dbError.message}`);

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (e: any) {
    return bad(500, e?.message || "서버 에러");
  }
}