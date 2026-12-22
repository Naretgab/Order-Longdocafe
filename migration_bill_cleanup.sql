-- ตั้งเวลาลบรูปบิลที่เก่ากว่า 14 วัน: เรียกฟังก์ชัน cleanup-bills ทุกวัน 03:00 เวลาไทย (20:00 UTC)
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('cleanup-bills') where exists (select 1 from cron.job where jobname = 'cleanup-bills');
select cron.schedule(
  'cleanup-bills',
  '0 20 * * *',
  $$ select net.http_post(
       url := 'https://hidijpovftoklydqhxvr.supabase.co/functions/v1/cleanup-bills',
       headers := '{"Content-Type":"application/json"}'::jsonb,
       body := '{}'::jsonb
     ); $$
);
