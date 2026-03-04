"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";

type Photo = {
  id: string;
  storage_path: string;
  uploader_name: string;
  original_name: string | null;
  created_at: string;
};

export default function AdminSlugPage() {
  const params = useParams();
  const slugRaw = (params as any)?.slug;
  const slug = Array.isArray(slugRaw) ? slugRaw[0] : slugRaw;

  const [token, setToken] = useState("");
  const [uploadOpen, setUploadOpen] = useState<boolean>(false);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");

  // ✅ SSR 안전: origin은 브라우저에서만 생김
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const uploadPath = useMemo(() => (slug ? `/upload/${slug}` : ""), [slug]);
  const galleryPath = useMemo(() => (slug ? `/gallery/${slug}` : ""), [slug]);

  const uploadLink = useMemo(() => {
    if (!uploadPath) return "";
    return origin ? `${origin}${uploadPath}` : uploadPath;
  }, [origin, uploadPath]);

  const galleryLink = useMemo(() => {
    if (!galleryPath) return "";
    return origin ? `${origin}${galleryPath}` : galleryPath;
  }, [origin, galleryPath]);

  // public bucket base
  const base = useMemo(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    return url ? `${url}/storage/v1/object/public/guest-photos/` : "";
  }, []);

  async function refresh() {
    if (!slug) return;

    setMsg("");

    // 업로드 상태
    const res = await fetch(`/api/admin/event/get?slug=${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    const t = await res.text();
    const j = t ? JSON.parse(t) : null;

    if (!j?.ok) {
      setMsg(j?.error || "상태 불러오기 실패");
      return;
    }
    setUploadOpen(Boolean(j.event?.upload_open));

    // 사진 목록
    const r2 = await fetch(`/api/photos?slug=${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    const t2 = await r2.text();
    const j2 = t2 ? JSON.parse(t2) : null;
    if (j2?.ok) setPhotos(j2.photos || []);
  }

  useEffect(() => {
    if (slug) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  async function setOpen(next: boolean) {
    if (!slug) return setMsg("slug required");

    setLoading(true);
    setMsg("");

    try {
      const res = await fetch("/api/admin/event/set", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": token || "",
        },
        body: JSON.stringify({ slug, upload_open: next }),
      });

      const text = await res.text();
      const json = text ? JSON.parse(text) : null;

      if (!json?.ok) {
        setMsg(json?.error || "변경 실패");
        return;
      }

      await refresh();
      setMsg(next ? "업로드 열림 ✅" : "업로드 닫힘 ✅");
    } finally {
      setLoading(false);
    }
  }

  async function onCopy(text: string, label: string) {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setMsg(`${label} 복사 완료 ✅`);
  }

  async function onDeletePhoto(p: Photo) {
    if (!confirm("이 사진을 삭제할까요?")) return;

    setLoading(true);
    setMsg("");

    try {
      const res = await fetch("/api/admin/delete", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": token || "",
        },
        body: JSON.stringify({ id: p.id, storage_path: p.storage_path }),
      });

      const text = await res.text();
      const json = text ? JSON.parse(text) : null;

      if (!json?.ok) {
        setMsg(json?.error || "삭제 실패");
        return;
      }

      await refresh();
      setMsg("삭제 완료 ✅");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{ maxWidth: 980, margin: "40px auto", padding: 16 }}>
      <h1 style={{ fontSize: 28, fontWeight: 900 }}>관리자</h1>
      <p style={{ opacity: 0.6 }}>행사: {slug || "(slug 없음)"}</p>

      <div style={{ marginTop: 14, display: "grid", gap: 10 }}>
        <input
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="관리자 비밀번호(ADMIN_TOKEN)"
          style={{ padding: 12, border: "1px solid #ddd", borderRadius: 10 }}
        />

        <div style={{ display: "grid", gap: 8, fontSize: 14 }}>
          <div>
            하객 업로드 링크:{" "}
            {uploadPath ? (
              <a href={uploadPath} target="_blank" rel="noreferrer" suppressHydrationWarning>
                {uploadLink}
              </a>
            ) : (
              "-"
            )}
            {uploadLink && (
              <button
                onClick={() => onCopy(uploadLink, "업로드 링크")}
                style={{
                  marginLeft: 10,
                  padding: "6px 10px",
                  borderRadius: 10,
                  border: "1px solid #ddd",
                  fontWeight: 800,
                }}
              >
                복사
              </button>
            )}
          </div>

          <div>
            갤러리 링크:{" "}
            {galleryPath ? (
              <a href={galleryPath} target="_blank" rel="noreferrer" suppressHydrationWarning>
                {galleryLink}
              </a>
            ) : (
              "-"
            )}
            {galleryLink && (
              <button
                onClick={() => onCopy(galleryLink, "갤러리 링크")}
                style={{
                  marginLeft: 10,
                  padding: "6px 10px",
                  borderRadius: 10,
                  border: "1px solid #ddd",
                  fontWeight: 800,
                }}
              >
                복사
              </button>
            )}
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ fontSize: 14 }}>
            업로드 상태:{" "}
            <b style={{ color: uploadOpen ? "green" : "red" }}>
              {uploadOpen ? "열림" : "닫힘"}
            </b>
          </div>

          <button
            onClick={() => setOpen(true)}
            disabled={loading}
            style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid #ddd", fontWeight: 700 }}
          >
            업로드 열기
          </button>

          <button
            onClick={() => setOpen(false)}
            disabled={loading}
            style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid #ddd", fontWeight: 700 }}
          >
            업로드 닫기
          </button>

          <button
            onClick={refresh}
            disabled={loading}
            style={{ padding: "8px 12px", borderRadius: 10, border: "1px solid #ddd", fontWeight: 700 }}
          >
            새로고침
          </button>
        </div>

        {msg && <div style={{ fontSize: 14 }}>{msg}</div>}
      </div>

      {/* ✅ QR 영역 */}
      <div style={{ marginTop: 18, border: "1px solid #eee", borderRadius: 14, padding: 14 }}>
        <div style={{ fontWeight: 900 }}>📌 하객 업로드 QR</div>
        <div style={{ fontSize: 13, opacity: 0.7, marginTop: 4 }}>
          하객이 QR 찍고 바로 업로드 페이지로 들어갑니다.
        </div>

        {!slug ? (
          <div style={{ marginTop: 10, fontSize: 13, opacity: 0.7 }}>
            slug가 없어요. /admin/행사슬러그 로 접속했는지 확인!
          </div>
        ) : !origin ? (
          <div style={{ marginTop: 10, fontSize: 13, opacity: 0.7 }}>
            링크 생성 중...
          </div>
        ) : (
          <div style={{ marginTop: 12, display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
            <div style={{ background: "#fff", padding: 10, borderRadius: 12, border: "1px solid #eee" }}>
              <QRCodeSVG value={uploadLink} size={180} />
            </div>

            <div style={{ fontSize: 13, opacity: 0.85, lineHeight: 1.6 }}>
              <div>✅ 업로드 링크</div>
              <div style={{ wordBreak: "break-all" }}>{uploadLink}</div>
              <div style={{ marginTop: 10 }}>
                QR이 안 찍히면 위 링크를 직접 보내도 돼.
              </div>
            </div>
          </div>
        )}
      </div>

      <hr style={{ margin: "22px 0" }} />

      <h2 style={{ fontSize: 18, fontWeight: 900 }}>업로드된 사진</h2>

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
            <div key={p.id} style={{ border: "1px solid #eee", borderRadius: 12, overflow: "hidden" }}>
              <img src={url} alt="" style={{ width: "100%", height: 180, objectFit: "cover" }} />
              <div style={{ padding: 10, fontSize: 13, display: "grid", gap: 6 }}>
                <div>
                  <b>{p.uploader_name || "익명"}</b>
                  <div style={{ opacity: 0.6, fontSize: 12 }}>
                    {new Date(p.created_at).toLocaleString()}
                  </div>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <a
                    href={url}
                    download
                    style={{
                      padding: "6px 10px",
                      borderRadius: 10,
                      border: "1px solid #ddd",
                      fontWeight: 800,
                      textDecoration: "none",
                    }}
                  >
                    다운로드
                  </a>

                  <button
                    onClick={() => onDeletePhoto(p)}
                    disabled={loading}
                    style={{ padding: "6px 10px", borderRadius: 10, border: "1px solid #ddd", fontWeight: 900 }}
                  >
                    삭제
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}