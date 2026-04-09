import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';

const DB_FILE = path.join(process.cwd(), 'database.sqlite');

export async function initDb() {
  const db = await open({
    filename: DB_FILE,
    driver: sqlite3.Database
  });

  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT,
      email TEXT UNIQUE,
      password TEXT,
      role TEXT DEFAULT 'user',
      amount REAL DEFAULT 0.0,
      profile_photo TEXT
    );

    CREATE TABLE IF NOT EXISTS releases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      song_name TEXT,
      singer TEXT,
      lyricist TEXT,
      music_director TEXT,
      label TEXT,
      c_line TEXT,
      p_line TEXT,
      release_year TEXT,
      meta_id TEXT,
      artwork_path TEXT,
      track_path TEXT,
      status TEXT DEFAULT 'Pending',
      isrc_code TEXT,
      upc_code TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS yt_claims (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      yt_link TEXT,
      status TEXT DEFAULT 'Pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS oac_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      artist_name TEXT,
      topic_links TEXT,
      yt_channel TEXT,
      status TEXT DEFAULT 'Pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );

    CREATE TABLE IF NOT EXISTS mcn_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      yt_channel TEXT,
      status TEXT DEFAULT 'Pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id)
    );
  `);

  // Seed Admin
  const adminExists = await db.get('SELECT * FROM users WHERE email = ?', ['surajprince.singer@gmail.com']);
  if (!adminExists) {
    const adminHash = await bcrypt.hash('Suraj@#12345', 10);
    await db.run(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['Admin', 'surajprince.singer@gmail.com', adminHash, 'admin']
    );
  }

  // Seed User
  const userExists = await db.get('SELECT * FROM users WHERE email = ?', ['vartika7269@gmail.com']);
  if (!userExists) {
    const userHash = await bcrypt.hash('Suraj@#12345', 10);
    await db.run(
      'INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)',
      ['Vartika', 'vartika7269@gmail.com', userHash, 'user']
    );
  }

  return db;
}
