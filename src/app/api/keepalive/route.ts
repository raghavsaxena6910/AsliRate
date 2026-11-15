import { connection } from "next/server";
import { adminClient } from "@/lib/supabase/admin";

/**
 * Called once a day by Vercel Cron (see vercel.json). Supabase pauses a free
 * project after about a week with no database activity, which breaks login.
 * One tiny read a day keeps it awake. Returns ok/not ok only, never data.
 */
export async function GET() {
  await connection();
  try {
    const { error } = await adminClient().from("subscriptions").select("user_id", { count: "exact", head: true });
    if (error) throw new Error(error.message);
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Keepalive failed", err);
    return Response.json({ ok: false }, { status: 503 });
  }
}
