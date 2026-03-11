
-- Update the videos bucket to allow larger file uploads (20GB)
UPDATE storage.buckets SET file_size_limit = 21474836480 WHERE id = 'videos';
