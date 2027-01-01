const Database = require("better-sqlite3");
const db = new Database("vault.db");

const tableQuery = `

    CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title VARCHAR(99) NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('note', 'link')),
    content TEXT,
    tag TEXT CHECK (json_valid(tag) AND json_type(tag) = 'array'),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    `;

db.exec(tableQuery);
