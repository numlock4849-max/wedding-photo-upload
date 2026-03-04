"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

type Photo = {
  id: string;
  storage_path: string;
  uploader_name: string;
  original_name: string | null;
  created_at: string;
};

export default function EventPage() {
  const params = useParams();
  const slugRaw = (params as any)?.slug;
  const slug = Array.isArray(slugRaw) ? slugRaw[0] : slugRaw; // string | undefined

  const [name, setName] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  const base = useMemo(() => {
    return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/guest-photos/`;
  }, []);

  async function refresh() {
    if (!slug) return; // ✅ slug 없으면 실행 X
    const res = await fetch(`/api/photos?slug=${encodeURIComponent(slug)}`);
    const json = await res.json();
    if (json.ok) setPhotos(json.photos);
    else setMsg(json.error || "목록 불러오기 실패");
  }

  useEffect(() => {
    if (!slug) return; // ✅ slug 없으면 실행 X
    refresh();
  }, [slug]);

  async function onUpload() {
    setMsg("");
    if (!slug) return setMsg("주소에 slug가 없어. /upload/행사slug 로 들어가야 해");
    if (!name.trim()) return setMsg("이름을 적어줘!");
    if (!files || files.length === 0) return setMsg("사진을 선택해줘!");

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("slug", slug); // ✅ string
      fd.append("uploader_name", name.trim()); // ✅ 서버 키와 통일
      Array.from(files).forEach((f) => fd.append("files", f));

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();
      if (!json.ok) return setMsg(json.error || "업로드 실패");

      setName("");
      setFiles(null);
      await refresh();
      setMsg("업로드 완료!");
    } finally {
      setLoading(false);
    }
  }

  const [open, setOpen] = useState(false);
  const [activeUrl, setActiveUrl] = useState("");

  return (
    <main style={{ maxWidth: 980, margin: "40px auto", padding: 16 }}>
      <h1 style={{ fontSize: 26, fontWeight: 800 }}>하객 사진 업로드</h1>
      <p style={{ opacity: 0.7 }}>행사: {slug || "(slug 없음)"}</p>

      <div style={{ display: "grid", gap: 10, marginTop: 16 }}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="이름 (누가 업로드했는지)"
          style={{ padding: 12, border: "1px solid #ddd", borderRadius: 10 }}
        />
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={(e) => setFiles(e.target.files)}
        />
        <button
          onClick={onUpload}
          disabled={loading}
          style={{
            padding: 12,
            borderRadius: 10,
            border: "1px solid #ddd",
            fontWeight: 700,
          }}
        >
          {loading ? "업로드 중..." : "업로드"}
        </button>
        {msg && <div style={{ fontSize: 14 }}>{msg}</div>}
      </div>

      <hr style={{ margin: "24px 0" }} />

      <h2 style={{ fontSize: 18, fontWeight: 800 }}>갤러리</h2>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))",
          gap: 12,
          marginTop: 12,
        }}
      >
        {photos.map((p) => {
          const url = base + p.storage_path;
          return (
            <button
              key={p.id}
              onClick={() => {
                setActiveUrl(url);
                setOpen(true);
              }}
              style={{
                textAlign: "left",
                padding: 0,
                border: "none",
                background: "transparent",
                cursor: "pointer",
              }}
            >
              <div style={{ border: "1px solid #eee", borderRadius: 12, overflow: "hidden" }}>
                <img src={url} alt="" style={{ width: "100%", height: 180, objectFit: "cover" }} />
              </div>
              <div style={{ marginTop: 8, fontSize: 13 }}>
                <b>{p.uploader_name || "익명"}</b>
                <div style={{ opacity: 0.6, fontSize: 12 }}>
                  {new Date(p.created_at).toLocaleString()}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {open && (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: 900, width: "100%" }}>
            <div style={{ background: "#fff", borderRadius: 14, overflow: "hidden" }}>
              <img src={activeUrl} alt="" style={{ width: "100%", height: "auto" }} />
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", padding: 10 }}>
                <a href={activeUrl} target="_blank" rel="noreferrer" style={{ padding: "8px 12px" }}>
                  새 탭
                </a>
                <button onClick={() => setOpen(false)} style={{ padding: "8px 12px" }}>
                  닫기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}