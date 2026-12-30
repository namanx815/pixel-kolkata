CREATE TABLE feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  author TEXT NOT NULL,
  x INTEGER NOT NULL CHECK(abs(x)<=12000),
  y INTEGER NOT NULL CHECK(abs(y)<=12000),
  note TEXT NOT NULL CHECK(length(note) BETWEEN 1 AND 450),
  created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX feedback_rate ON feedback(author,created);
--> statement-breakpoint
CREATE INDEX memories_rate ON memories(author,created);
