// Edge Function (slug: cleanup-bills): ลบรูปบิลใน bucket "bills" ที่เก่ากว่า KEEP_DAYS วัน
// เรียกโดย pg_cron วันละครั้ง (ดู migration_bill_cleanup.sql) — ปิด Verify JWT; ฟังก์ชันนี้ลบได้เฉพาะรูปบิลเก่าเท่านั้น
import { createClient } from "npm:@supabase/supabase-js@2";

const KEEP_DAYS = 14;
const BUCKET = "bills";

Deno.serve(async () => {
  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const cutoff = Date.now() - KEEP_DAYS * 24 * 3600 * 1000;
    let deleted = 0;
    // ไฟล์เรียงเก่า→ใหม่ อ่านทีละ 500 จนเจอไฟล์ที่ยังไม่ถึงกำหนด
    for (let round = 0; round < 40; round++) {
      const { data, error } = await admin.storage.from(BUCKET)
        .list("", { limit: 500, sortBy: { column: "created_at", order: "asc" } });
      if (error) return new Response("list error: " + error.message, { status: 500 });
      const old = (data ?? []).filter((f) => f.name && f.created_at && new Date(f.created_at).getTime() < cutoff);
      if (!old.length) break;
      const { error: rmErr } = await admin.storage.from(BUCKET).remove(old.map((f) => f.name));
      if (rmErr) return new Response("remove error: " + rmErr.message, { status: 500 });
      deleted += old.length;
      if (old.length < 500) break;
    }
    console.log("cleanup-bills deleted", deleted);
    return new Response(JSON.stringify({ deleted, keep_days: KEEP_DAYS }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(String(e), { status: 500 });
  }
});
