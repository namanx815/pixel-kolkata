CREATE TABLE submission_limits (
  actor TEXT NOT NULL,
  scope TEXT NOT NULL,
  window INTEGER NOT NULL,
  hits INTEGER NOT NULL,
  PRIMARY KEY(actor, scope)
);
--> statement-breakpoint
CREATE INDEX limits_expiry ON submission_limits(window);
--> statement-breakpoint
CREATE TABLE memory_flags (
  memory_id TEXT NOT NULL,
  reporter TEXT NOT NULL,
  created INTEGER NOT NULL,
  PRIMARY KEY(memory_id,reporter),
  FOREIGN KEY(memory_id) REFERENCES memories(id) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE map_previews (
  id TEXT PRIMARY KEY,
  state TEXT NOT NULL,
  image BLOB NOT NULL,
  created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX preview_expiry ON map_previews(created);
--> statement-breakpoint
CREATE INDEX road_expiry ON traffic(created);
--> statement-breakpoint
CREATE INDEX feedback_expiry ON feedback(created);
