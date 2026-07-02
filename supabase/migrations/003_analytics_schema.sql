-- Add analytics_token to sites
ALTER TABLE sites ADD COLUMN IF NOT EXISTS analytics_token TEXT UNIQUE;

-- Create analytics_daily_stats
CREATE TABLE IF NOT EXISTS analytics_daily_stats (
    site_id UUID NOT NULL REFERENCES sites(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    pageviews INT NOT NULL DEFAULT 0,
    unique_visitors INT NOT NULL DEFAULT 0,
    sessions INT NOT NULL DEFAULT 0,
    bounce_rate NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    avg_session_duration_s INT NOT NULL DEFAULT 0,
    PRIMARY KEY (site_id, date)
);

-- Index for efficient querying by site
CREATE INDEX IF NOT EXISTS idx_analytics_daily_stats_site_date ON analytics_daily_stats(site_id, date DESC);

-- Enable RLS for analytics_daily_stats
ALTER TABLE analytics_daily_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can access daily stats of their sites"
ON analytics_daily_stats FOR ALL
USING (site_id IN (SELECT id FROM sites WHERE organization_id IN (SELECT public.get_user_orgs())));
