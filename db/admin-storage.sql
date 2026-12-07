-- Supabase Storage only. Apply separately in the authorized project after review.
-- No browser upload/read policy: private files are served by authenticated server handlers.
BEGIN;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
VALUES('catalog-editorial','catalog-editorial',false,5242880,ARRAY['image/jpeg','image/png','image/webp']),
      ('catalog-published','catalog-published',true,5242880,ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT(id) DO NOTHING;
COMMIT;
