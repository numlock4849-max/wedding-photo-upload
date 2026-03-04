"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type Photo = {
  id: string;
  storage_path: string;
  uploader_name: string;
  created_at: string;
};

export default function GalleryPage() {
  const params = useParams();
  const slugRaw = (params as any)?.slug;
  const slug = Array.isArray(slugRaw) ? slugRaw[0] : slugRaw;

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);

  const base =
    process.env.NEXT_PUBLIC_SUPABASE_URL +
    "/storage/v1/object/public/guest-photos/";

  async function loadPhotos() {
    if (!slug) return;

    const res = await fetch(`/api/photos?slug=${slug}`);
    const json = await res.json();

    if (json.ok) {
      setPhotos(json.photos || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadPhotos();
  }, [slug]);

  if (loading) return <div style={{ padding: 40 }}>로딩중...</div>;

  return (
    <main style={{ maxWidth: 1000, margin: "40px auto", padding: 20 }}>
      <h1 style={{ fontSize: 28, fontWeight: 900 }}>
        📷 하객 사진 갤러리
      </h1>

      <p style={{ opacity: 0.6 }}>
        결혼식에서 찍은 사진을 자유롭게 올려주세요 💍
      </p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))",
          gap: 16,
          marginTop: 20,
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
                style={{
                  width: "100%",
                  height: 200,
                  objectFit: "cover",
                }}
              />

              <div style={{ padding: 10 }}>
                <b>{p.uploader_name || "익명"}</b>

                <div style={{ fontSize: 12, opacity: 0.6 }}>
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