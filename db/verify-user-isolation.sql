-- Transactional integration check: all users/products below are rolled back.
-- Run as the database owner on the independent Supabase project.
BEGIN;
INSERT INTO auth.users(id) VALUES
  ('10000000-0000-4000-8000-000000000001'),
  ('10000000-0000-4000-8000-000000000002');
INSERT INTO public.products(id,slug,name,image_url,store_id,category_id,original_price,current_price,destination_url,source_url,status,published_at,verified_at,expires_at)
SELECT 'qa-isolation-'||n,'qa-isolation-'||n,'Transactional QA',
  'https://example.invalid/test.png','str_amazon','eletronicos',2,1,
  'https://example.invalid/product','https://example.invalid/product',
  'published',now(),now(),now()+interval '1 day'
FROM generate_series(1,13) n;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
INSERT INTO public.profiles(user_id,full_name) VALUES ('10000000-0000-4000-8000-000000000001','QA A');
INSERT INTO public.user_favorites(user_id,product_id) VALUES ('10000000-0000-4000-8000-000000000001','qa-isolation-2');
DO $$
BEGIN
  FOR n IN 1..13 LOOP PERFORM public.record_recent_view('qa-isolation-'||n); END LOOP;
  IF (SELECT count(*) FROM public.user_recent_views) <> 12 THEN RAISE EXCEPTION 'History retention failed'; END IF;
  IF EXISTS (SELECT 1 FROM public.user_recent_views WHERE product_id='qa-isolation-1') THEN RAISE EXCEPTION 'Oldest view not removed'; END IF;
  PERFORM public.record_recent_view('qa-isolation-2');
  IF (SELECT count(*) FROM public.user_recent_views) <> 12 THEN RAISE EXCEPTION 'Duplicate history entry'; END IF;
  IF public.import_recent_views(ARRAY['qa-isolation-13','qa-isolation-12']) <> 2 THEN
    RAISE EXCEPTION 'Guest history import failed';
  END IF;
  IF (SELECT count(*) FROM public.user_recent_views) <> 12 THEN RAISE EXCEPTION 'Imported history retention failed'; END IF;
  IF (SELECT product_id FROM public.user_recent_views ORDER BY viewed_at DESC, product_id LIMIT 1)
       <> 'qa-isolation-13' THEN
    RAISE EXCEPTION 'Imported history did not become the most recent item';
  END IF;
  IF EXISTS (SELECT 1 FROM public.user_recent_views WHERE product_id='qa-isolation-1') THEN
    RAISE EXCEPTION 'Oldest imported history item not removed';
  END IF;
  PERFORM public.record_recent_view('qa-isolation-2');
  BEGIN
    INSERT INTO public.user_recent_views(user_id,product_id) VALUES ('10000000-0000-4000-8000-000000000001','qa-isolation-1');
    RAISE EXCEPTION 'Direct history insert accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    UPDATE public.user_recent_views SET viewed_at = now() + interval '1 day';
    RAISE EXCEPTION 'Direct history timestamp update accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

SELECT set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.profiles) OR EXISTS (SELECT 1 FROM public.user_favorites) OR EXISTS (SELECT 1 FROM public.user_recent_views)
    THEN RAISE EXCEPTION 'Cross-user read leak'; END IF;
  BEGIN
    INSERT INTO public.user_favorites(user_id,product_id) VALUES ('10000000-0000-4000-8000-000000000001','qa-isolation-3');
    RAISE EXCEPTION 'Cross-user insert accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.profiles(user_id,full_name) VALUES ('10000000-0000-4000-8000-000000000001','Unauthorized');
    RAISE EXCEPTION 'Cross-user profile insert accepted';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  UPDATE public.profiles SET full_name='Unauthorized';
  DELETE FROM public.user_favorites;
  DELETE FROM public.user_recent_views;
END $$;

SELECT set_config('request.jwt.claims','{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
DO $$
BEGIN
  IF (SELECT full_name FROM public.profiles) <> 'QA A' THEN RAISE EXCEPTION 'Cross-user update accepted'; END IF;
  IF (SELECT count(*) FROM public.user_favorites) <> 1 THEN RAISE EXCEPTION 'Cross-user delete accepted'; END IF;
  IF (SELECT count(*) FROM public.user_recent_views) <> 12 THEN RAISE EXCEPTION 'Cross-user history delete accepted'; END IF;
  IF (SELECT product_id FROM public.user_recent_views ORDER BY viewed_at DESC LIMIT 1) <> 'qa-isolation-2' THEN RAISE EXCEPTION 'Revisit ordering failed'; END IF;
END $$;

RESET ROLE;
DO $$
BEGIN
  IF has_table_privilege('authenticated','public.profiles','DELETE')
    OR has_table_privilege('authenticated','public.user_favorites','UPDATE')
    OR has_table_privilege('authenticated','public.profiles','TRUNCATE')
    OR has_table_privilege('authenticated','public.user_favorites','TRUNCATE')
    OR has_table_privilege('authenticated','public.user_recent_views','TRUNCATE')
    OR has_table_privilege('authenticated','public.user_recent_views','INSERT')
    OR has_table_privilege('authenticated','public.user_recent_views','UPDATE')
    OR has_table_privilege('authenticated','public.profiles','TRIGGER')
    OR has_table_privilege('authenticated','public.user_favorites','TRIGGER')
    OR has_table_privilege('authenticated','public.user_recent_views','TRIGGER')
    THEN RAISE EXCEPTION 'Unexpected broad account-table privilege'; END IF;
  IF has_table_privilege('anon','public.profiles','SELECT')
    OR has_table_privilege('anon','public.user_favorites','SELECT')
    OR has_table_privilege('anon','public.user_recent_views','SELECT')
    OR has_function_privilege('anon','public.record_recent_view(text)','EXECUTE')
    THEN RAISE EXCEPTION 'Anonymous access to private data'; END IF;
END $$;
SELECT 'passed: ownership, history limit, ordering, anonymous grants, least-privilege table grants' AS verification;
ROLLBACK;
