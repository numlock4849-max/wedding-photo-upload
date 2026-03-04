import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: Request) {
  const { slug } = await req.json();

  const { data } = await supabase
    .from("events")
    .select("upload_open")
    .eq("slug", slug)
    .single();

  const newValue = !data?.upload_open;

  await supabase
    .from("events")
    .update({ upload_open: newValue })
    .eq("slug", slug);

  return NextResponse.json({ ok: true });
}