import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function bad(message: string, status = 400) {
  return NextResponse.json({ ok: false, error: message }, { status });
}

export async function POST(req: Request) {
  try {
    // 1) 관리자 토큰 체크 (반드시 서버에서!)
    const token = req.headers.get("x-admin-token") || "";
    if (!process.env.ADMIN_TOKEN) {
      return bad("서버에 ADMIN_TOKEN이 설정되어 있지 않음(.env.local 확인)", 500);
    }
    if (token !== process.env.ADMIN_TOKEN) {
      return bad("관리자 비밀번호가 틀렸습니다", 401);
    }

    // 2) 바디 파싱
    const body = await req.json().catch(() => null);
    if (!body) return bad("JSON body가 비어있음");

    const { id, storage_path } = body as { id?: string; storage_path?: string };
    if (!id) return bad("id가 필요합니다");
    if (!storage_path) return bad("storage_path가 필요합니다");

    // 3) DB에서 photo row 삭제
    const { error: dbErr } = await supabase.from("photos").delete().eq("id", id);
    if (dbErr) return bad(dbErr.message || "DB 삭제 실패", 500);

    // 4) 스토리지 파일 삭제 (버킷명은 네가 쓰는 걸로! guest-photos)
    const { error: stErr } = await supabase.storage
      .from("guest-photos")
      .remove([storage_path]);

    // 스토리지 삭제는 실패해도 DB는 이미 삭제됐을 수 있으니,
    // 실패 메시지를 JSON으로 알려주되 서버가 죽지 않게 처리
    if (stErr) {
      return NextResponse.json(
        { ok: true, warning: "DB는 삭제됨. 스토리지 삭제 실패: " + stErr.message },
        { status: 200 }
      );
    }

    // ✅ 항상 JSON으로 끝내기
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (e: any) {
    // ✅ 예외도 JSON으로
    return NextResponse.json(
      { ok: false, error: e?.message || "서버 에러" },
      { status: 500 }
    );
  }
}