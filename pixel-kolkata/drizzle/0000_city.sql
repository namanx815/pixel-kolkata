CREATE TABLE visitors (
    visitor TEXT PRIMARY KEY,
    last_seen INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX visitors_presence ON visitors(last_seen);
--> statement-breakpoint
CREATE TABLE memories (
    id TEXT PRIMARY KEY,
    author TEXT NOT NULL,
    message TEXT NOT NULL CHECK (length(message) BETWEEN 1 AND 360),
    place TEXT NOT NULL CHECK (length(place) BETWEEN 1 AND 80),
    x INTEGER NOT NULL CHECK (abs(x) <= 12000),
    y INTEGER NOT NULL CHECK (abs(y) <= 12000),
    created INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX memories_timeline ON memories(created DESC, id DESC);
--> statement-breakpoint
CREATE TABLE traffic (
    author TEXT PRIMARY KEY,
    condition TEXT NOT NULL CHECK (condition IN ('Slow traffic','Standstill','Road closed','Moving freely')),
    x INTEGER NOT NULL CHECK (abs(x)<=12000),
    y INTEGER NOT NULL CHECK (abs(y)<=12000),
    created INTEGER NOT NULL
);
