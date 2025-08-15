import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, '..', 'fitbook.db');
const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

export function init() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      passwordHash TEXT NOT NULL,
      goal TEXT DEFAULT 'general',
      skill_level TEXT DEFAULT 'beginner',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS trainers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      bio TEXT,
      specialties TEXT,
      rating REAL DEFAULT 5.0
    );
    CREATE TABLE IF NOT EXISTS classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      trainer_id INTEGER NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      capacity INTEGER NOT NULL,
      price INTEGER NOT NULL,
      level TEXT DEFAULT 'beginner',
      goal TEXT DEFAULT 'general',
      FOREIGN KEY (trainer_id) REFERENCES trainers(id)
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      class_id INTEGER NOT NULL,
      status TEXT DEFAULT 'confirmed',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (class_id) REFERENCES classes(id),
      UNIQUE(user_id, class_id)
    );
  `);

  const seeded = db.prepare('SELECT COUNT(*) as c FROM trainers').get().c;
  if (!seeded) {
    const p = bcrypt.hashSync('demo123', 10);
    db.prepare('INSERT INTO users (name, email, passwordHash, goal, skill_level) VALUES (?,?,?,?,?)')
      .run('Demo User','demo@fitbook.app', p, 'weightloss','beginner');
    const t = db.prepare('INSERT INTO trainers (name,bio,specialties,rating) VALUES (?,?,?,?)');
    t.run('Aisha Khan','HIIT and mobility coach','hiit,mobility,weightloss',4.8);
    t.run('Rohit Sharma','Strength and conditioning','strength,hypertrophy',4.7);
    t.run('Meera Iyer','Yoga & mindfulness','yoga,flexibility,stress',4.9);
    const c = db.prepare('INSERT INTO classes (title,description,trainer_id,start_time,end_time,capacity,price,level,goal) VALUES (?,?,?,?,?,?,?,?,?)');
    const now = new Date(); const addH = h => new Date(now.getTime()+h*3600*1000).toISOString();
    c.run('Morning Power Yoga','Energizing flow to start your day',3,addH(24),addH(25),12,299,'beginner','flexibility');
    c.run('Evening HIIT Blast','Intervals for fat loss',1,addH(30),addH(31),15,349,'intermediate','weightloss');
    c.run('Strength 101','Full-body strength fundamentals',2,addH(48),addH(49),10,399,'beginner','strength');
  }
}
export default db;
