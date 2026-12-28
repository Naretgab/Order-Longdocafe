-- ให้พนักงานที่ล็อกอิน (authenticated) สร้างออเดอร์จากหน้า BAR ได้แม้ร้านปิดรับออเดอร์ออนไลน์อยู่
create policy orders_staff_insert on public.orders
  for insert to authenticated
  with check (status = 'new' and jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 100);
