"use client";

import { useEffect, useState } from "react";

type EventRow = {
  slug: string;
  upload_open: boolean;
  created_at: string;
};

export default function AdminHomePage() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [slug, setSlug] = useState("");
  const [msg, setMsg] = useState("");

  async function refresh() {
    setMsg("");
    const res = await fetch("/api/admin/events");
    const json = await res.json();
    if (json.ok) setEvents(json.events);
    else setMsg(json.error || "불러오기 실패");
  }

  useEffect(() => {
    refresh();
  }, []);

  async function createEvent() {
    setMsg("");
    const s = slug.trim();
    if (!s) return setMsg("slug를 입력해줘");

    const res = await fetch("/api/admin/event/set", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: s, upload_open: true }),
    });
    const json = await res.json();
    if (!json.ok) return setMsg(json.error || "생성 실패");

    setSlug("");
    await refresh();
    setMsg("✅ 생성됨");
  }

  return (
    <main style={{ maxWidth: 980, margin: "40px auto", padding: 16 }}>
      <h1 style={{ fontSize: 28, fontWeight: 900 }}>관리자</h1>
      <p style={{ opacity: 0.6 }}>/admin 이벤트 목록</p>

      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <input
          value={slug}
          onChange={(e) => setSlug(e.target.value)}
          placeholder="새 행사 slug (예: 2026-04-30-kimlee)"
          style={{ padding: 10, flex: 1, border: "1px solid #ddd", borderRadius: 10 }}
        />
        <button
          onClick={createEvent}
          style={{ padding: "10px 14px", border: "1px solid #ddd", borderRadius: 10 }}
        >
          행사 생성
        </button>
      </div>

      {msg && <div style={{ marginTop: 10 }}>{msg}</div>}

      <hr style={{ margin: "24px 0" }} />

      <div style={{ display: "grid", gap: 12 }}>
        {events.map((e) => (
          <div
            key={e.slug}
            style={{
              border: "1px solid #eee",
              borderRadius: 12,
              padding: 14,
              display: "grid",
              gap: 8,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div style={{ fontWeight: 900, fontSize: 18 }}>{e.slug}</div>
                <div style={{ opacity: 0.6, fontSize: 12 }}>
                  {new Date(e.created_at).toLocaleString()}
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ fontWeight: 800 }}>
                  {e.upload_open ? "✅ 업로드 가능" : "⛔ 업로드 마감"}
                </span>
                <a
                  href={`/admin/${e.slug}`}
                  style={{ padding: "8px 10px", border: "1px solid #ddd", borderRadius: 10 }}
                >
                  관리
                </a>
                <a
                  href={`/upload/${e.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ padding: "8px 10px", border: "1px solid #ddd", borderRadius: 10 }}
                >
                  업로드
                </a>
                <a
                  href={`/e/${e.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  style={{ padding: "8px 10px", border: "1px solid #ddd", borderRadius: 10 }}
                >
                  갤러리
                </a>
              </div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}