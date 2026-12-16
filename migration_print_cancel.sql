alter table public.print_jobs drop constraint if exists print_jobs_status_check;
alter table public.print_jobs add constraint print_jobs_status_check check (status = any (array['pending','printing','printed','error','cancelled']));
