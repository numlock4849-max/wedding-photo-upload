import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  try {
    const fd = await req.formData();

    const slug = String(fd.get("slug") || "").trim();
    const uploader_name = String(fd.get("uploader_name") || "").trim();
    const files = fd.getAll("files") as File[];

    if (!slug) {
      return NextResponse.json({ ok: false, error: "slug required" }, { status: 400 });
    }
    if (!uploader_name) {
      return NextResponse.json({ ok: false, error: "이름을 입력해줘!" }, { status: 400 });
    }
    if (!files || files.length === 0) {
      return NextResponse.json({ ok: false, error: "파일이 없어!" }, { status: 400 });
    }

    // ✅ 1) 업로드 열림/닫힘 체크 (서버에서 강제)
    const { data: ev, error: evErr } = await supabase
      .from("events")
      .select("upload_open")
      .eq("slug", slug)
      .single();

    // 이벤트가 없거나 에러면 닫힘 취급
    if (evErr || !ev || ev.upload_open !== true) {
      return NextResponse.json(
        { ok: false, error: "업로드가 닫혀있습니다" },
        { status: 403 }
      );
    }

    // ✅ 2) 파일 업로드 + DB 저장
    const saved: any[] = [];

    for (const file of files) {
      if (!(file instanceof File)) continue;

      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const safeExt = ext.replace(/[^a-z0-9]/g, "") || "jpg";

      const path = `${slug}/${Date.now()}-${Math.random().toString(36).slice(2)}.${safeExt}`;

      const { error: upErr } = await supabase.storage
        .from("guest-photos")
        .upload(path, file, { upsert: false, contentType: file.type || "image/jpeg" });

      if (upErr) {
        return NextResponse.json({ ok: false, error: upErr.message }, { status: 500 });
      }

      const { data: row, error: insErr } = await supabase
        .from("photos")
        .insert({
          slug,
          storage_path: path,
          uploader_name,
          original_name: file.name || null,
        })
        .select("*")
        .single();

      if (insErr) {
        return NextResponse.json({ ok: false, error: insErr.message }, { status: 500 });
      }

      saved.push(row);
    }

    return NextResponse.json({ ok: true, photos: saved });
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message || "server error" },
      { status: 500 }
    );
  }
}