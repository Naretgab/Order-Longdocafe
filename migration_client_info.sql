-- บันทึกช่องทางที่ลูกค้าสั่งมา (เปิดในแอป LINE หรือไม่ / เป็นเพื่อนแล้วหรือยัง ฯลฯ) ไว้ไล่สาเหตุข้อความ LINE ไม่เข้า
alter table public.orders add column if not exists client_info jsonb;
