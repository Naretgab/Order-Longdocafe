-- ส่งบิลให้ลูกค้าทาง LINE: คอลัมน์บันทึกเวลา + bucket เก็บรูปบิล (public เพื่อให้ LINE ดึงรูปได้ ชื่อไฟล์เดาไม่ได้)
alter table public.orders add column if not exists bill_sent_at timestamptz;

insert into storage.buckets (id, name, public) values ('bills', 'bills', true)
on conflict (id) do update set public = true;

drop policy if exists "bills_staff_insert" on storage.objects;
create policy "bills_staff_insert" on storage.objects
  for insert to authenticated with check (bucket_id = 'bills');
