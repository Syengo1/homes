begin;

delete from public.inquiries
where id::text like '44444444-4444-4444-8444-%';

delete from public.listings
where id::text like '11111111-1111-4111-8111-%';

delete from public.social_posts
where id::text like '22222222-2222-4222-8222-%';

commit;