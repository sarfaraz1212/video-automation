-- A reel's length in seconds, read once from its video file (not an API call), so watch time can be shown as a share of it.
ALTER TABLE ig_media ADD COLUMN duration_s REAL;
