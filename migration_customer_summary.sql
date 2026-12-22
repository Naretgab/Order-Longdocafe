-- 1) คอลัมน์บันทึกว่าส่งสรุปให้ลูกค้าตรวจสอบแล้วเมื่อไร
alter table public.orders add column if not exists summary_sent_at timestamptz;

-- 2) ให้หน้าสั่งอาหาร (anon) ขอเลขออเดอร์ของออเดอร์ที่ตัวเองเพิ่งสร้าง (ต้องรู้ uuid ซึ่งเดาไม่ได้)
create or replace function public.get_order_no(p_id uuid)
returns bigint
language sql
security definer
set search_path = public
as $$
  select order_no::bigint from public.orders
  where id = p_id and created_at > now() - interval '2 hours'
$$;
revoke all on function public.get_order_no(uuid) from public;
grant execute on function public.get_order_no(uuid) to anon, authenticated;
