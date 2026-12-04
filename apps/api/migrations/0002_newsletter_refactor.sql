ALTER TABLE newsletter_sent RENAME COLUMN post_slug TO issue_slug;
DROP INDEX IF EXISTS idx_post_slug;
CREATE INDEX IF NOT EXISTS idx_issue_slug ON newsletter_sent(issue_slug);

ALTER TABLE newsletter_deliveries RENAME COLUMN post_slug TO issue_slug;
DROP INDEX IF EXISTS idx_deliveries_post_slug;
CREATE INDEX IF NOT EXISTS idx_deliveries_issue_slug ON newsletter_deliveries(issue_slug);

DROP TABLE IF EXISTS posts;
