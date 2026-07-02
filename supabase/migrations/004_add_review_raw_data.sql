-- Add raw_data to reviews
ALTER TABLE reviews
ADD COLUMN IF NOT EXISTS raw_data JSONB;
