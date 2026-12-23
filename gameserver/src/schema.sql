CREATE TABLE IF NOT EXISTS maps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name VARCHAR(255) NOT NULL,
    data TEXT UNIQUE NOT NULL,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS tournaments (
    code TEXT PRIMARY KEY,
    data TEXT NOT NULL
);

-- Values an admin changed, as a JSON object per mode.
CREATE TABLE IF NOT EXISTS settings (
    mode INTEGER PRIMARY KEY,
    data TEXT NOT NULL
);

-- Saved ways to run a tournament, as JSON.
CREATE TABLE IF NOT EXISTS presets (
    name TEXT PRIMARY KEY,
    data TEXT NOT NULL
);
