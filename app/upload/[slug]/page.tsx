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

export default function UploadSlugPage() {
  const params = useParams();
  const slugRaw = (params as any)?.slug;
  const slug = Array.isArray(slugRaw) ? slugRaw[0] : slugRaw;

  const [name, setName] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);

  const [uploadOpen, setUploadOpen] = useState<boolean>(false);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  // public 버킷 URL (bucket: guest-photos)
  const base = useMemo(() => {
    return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/guest-photos/`;
  }, []);

  async function refresh() {
    if (!slug) return;

    setMsg("");

    // ✅ 업로드 상태 조회
    const r1 = await fetch(`/api/admin/event/get?slug=${encodeURIComponent(slug)}`);
    const j1 = await r1.json();
    if (j1.ok) {
      setUploadOpen(Boolean(j1.event?.upload_open));
    } else {
      // 이벤트가 없으면 닫힘 취급
      setUploadOpen(false);
    }

    // ✅ 사진 목록 조회
    const r2 = await fetch(`/api/photos?slug=${encodeURIComponent(slug)}`);
    const j2 = await r2.json();
    if (j2.ok) setPhotos(j2.photos || []);
  }

  useEffect(() => {
    if (slug) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  async function onUpload() {
    if (!slug) return setMsg("slug required");
    if (!uploadOpen) return setMsg("현재 업로드가 닫혀있습니다.");
    if (!name.trim()) return setMsg("이름을 입력해줘!");
    if (!files || files.length === 0) return setMsg("파일을 선택해줘!");

    setLoading(true);
    setMsg("");

    try {
      const fd = new FormData();
      fd.append("slug", slug);
      fd.append("uploader_name", name.trim());
      for (const f of Array.from(files)) fd.append("files", f);

      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const json = await res.json();

      if (!json.ok) {
        setMsg(json.error || "업로드 실패");
        return;
      }

      setMsg("업로드 완료 ✅");
      setFiles(null);

      // input value 초기화(브라우저마다 필요)
      const input = document.getElementById("file-input") as HTMLInputElement | null;
      if (input) input.value = "";

      await refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 980, margin: "40px auto", padding: 16 }}>
      <h1 style={{ fontSize: 28, fontWeight: 900 }}>하객 사진 업로드</h1>
      <p style={{ opacity: 0.6 }}>행사: {slug || "(slug 없음)"}</p>

      {/* 상태 배너 */}
      <div
        style={{
          marginTop: 12,
          padding: 12,
          borderRadius: 12,
          border: "1px solid #eee",
          background: uploadOpen ? "rgba(0,128,0,0.06)" : "rgba(255,0,0,0.06)",
          fontSize: 14,
          fontWeight: 800,
        }}
      >
        업로드 상태:{" "}
        <span style={{ color: uploadOpen ? "green" : "red" }}>
          {uploadOpen ? "열림 ✅" : "닫힘 ⛔️"}
        </span>
        {!uploadOpen && (
          <div style={{ marginTop: 6, fontWeight: 600, opacity: 0.85 }}>
            지금은 업로드가 닫혀있어요. 관리자에게 열어달라고 요청해주세요.
          </div>
        )}
      </div>

      {/* 업로드 폼 */}
      <div style={{ marginTop: 14, display: "grid", gap: 10, maxWidth: 520 }}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="이름"
          style={{ padding: 12, border: "1px solid #ddd", borderRadius: 10 }}
          disabled={!uploadOpen || loading}
        />

        <input
          id="file-input"
          type="file"
          multiple
          accept="image/*"
          onChange={(e) => setFiles(e.target.files)}
          disabled={!uploadOpen || loading}
        />

        <button
          onClick={onUpload}
          disabled={!uploadOpen || loading}
          style={{
            padding: "10px 12px",
            borderRadius: 12,
            border: "1px solid #ddd",
            fontWeight: 900,
            cursor: !uploadOpen || loading ? "not-allowed" : "pointer",
            opacity: !uploadOpen || loading ? 0.6 : 1,
          }}
        >
          {loading ? "업로드 중..." : "업로드"}
        </button>

        <button
          onClick={refresh}
          disabled={loading}
          style={{
            padding: "10px 12px",
            borderRadius: 12,
            border: "1px solid #ddd",
            fontWeight: 900,
          }}
        >
          새로고침
        </button>

        {msg && <div style={{ fontSize: 14 }}>{msg}</div>}
      </div>

      <hr style={{ margin: "22px 0" }} />

      <h2 style={{ fontSize: 18, fontWeight: 900 }}>갤러리</h2>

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
            <div
              key={p.id}
              style={{
                border: "1px solid #eee",
                borderRadius: 12,
                overflow: "hidden",
              }}
            >
              <img
                src={url}
                alt=""
                style={{ width: "100%", height: 180, objectFit: "cover" }}
                loading="lazy"
              />
              <div style={{ padding: 10, fontSize: 13 }}>
                <b>{p.uploader_name || "익명"}</b>
                <div style={{ opacity: 0.6, fontSize: 12 }}>
                  {new Date(p.created_at).toLocaleString()}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}