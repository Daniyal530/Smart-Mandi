CREATE TABLE IF NOT EXISTS farmers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mobile TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  village TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS centers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  stations INTEGER NOT NULL,
  operating_minutes INTEGER NOT NULL,
  avg_min_per_farmer INTEGER NOT NULL
);

INSERT OR IGNORE INTO centers (id, code, name, stations, operating_minutes, avg_min_per_farmer) VALUES
  (1, 'NND', 'APMC Nanded', 6, 480, 16),
  (2, 'PRB', 'APMC Parbhani', 5, 480, 18);

CREATE TABLE IF NOT EXISTS bookings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  farmer_id INTEGER NOT NULL REFERENCES farmers(id),
  center_id INTEGER NOT NULL REFERENCES centers(id),
  crop TEXT NOT NULL,
  quantity REAL NOT NULL,
  booking_date TEXT NOT NULL,
  is_walk_in INTEGER NOT NULL DEFAULT 0,
  token TEXT,
  status TEXT NOT NULL DEFAULT 'registered',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- append-only: rows are inserted, never updated or deleted (enforced in status.service.js)
CREATE TABLE IF NOT EXISTS status_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  status TEXT NOT NULL,
  officer TEXT,
  photo_url TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notifications_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id INTEGER NOT NULL REFERENCES bookings(id),
  message TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
