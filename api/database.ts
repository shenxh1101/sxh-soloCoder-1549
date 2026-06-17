import Database from 'better-sqlite3'
import path from 'path'
import fs from 'fs'

const dbDir = path.resolve(process.cwd(), 'data')
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true })
}

const dbPath = path.resolve(dbDir, 'studio.db')
const db = new Database(dbPath)

db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

db.exec(`
  CREATE TABLE IF NOT EXISTS customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS id_photo_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    size TEXT NOT NULL CHECK(size IN ('one_inch', 'two_inch', 'passport')),
    background TEXT NOT NULL CHECK(background IN ('red', 'white', 'blue')),
    price REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'completed')),
    note TEXT DEFAULT '',
    photo_url TEXT DEFAULT '',
    photo_status TEXT NOT NULL DEFAULT '' CHECK(photo_status IN ('', 'email_sent', 'retake_needed', 'picked_up', 'printed')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS printing_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    size TEXT NOT NULL CHECK(size IN ('5inch', '6inch', '7inch')),
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    price REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'completed')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
  );

  CREATE TABLE IF NOT EXISTS inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    size TEXT NOT NULL UNIQUE CHECK(size IN ('5inch', '6inch', '7inch')),
    quantity INTEGER NOT NULL DEFAULT 0,
    alert_threshold INTEGER NOT NULL DEFAULT 20,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS inventory_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    size TEXT NOT NULL CHECK(size IN ('5inch', '6inch', '7inch')),
    change_type TEXT NOT NULL CHECK(change_type IN ('restock', 'print')),
    quantity INTEGER NOT NULL,
    balance_after INTEGER NOT NULL,
    related_order_id INTEGER,
    note TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS customer_followups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    followup_date DATE NOT NULL,
    content TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'completed', 'cancelled')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
  );
`)

const columns = db.prepare("PRAGMA table_info(id_photo_orders)").all() as { name: string }[]
const hasPhotoUrl = columns.some(c => c.name === 'photo_url')
if (!hasPhotoUrl) {
  db.exec('ALTER TABLE id_photo_orders ADD COLUMN photo_url TEXT DEFAULT ""')
}

const hasPhotoStatus = columns.some(c => c.name === 'photo_status')
if (!hasPhotoStatus) {
  db.exec("ALTER TABLE id_photo_orders ADD COLUMN photo_status TEXT NOT NULL DEFAULT ''")
}

const inventoryCount = db.prepare('SELECT COUNT(*) as count FROM inventory').get() as { count: number }
if (inventoryCount.count === 0) {
  const insertInventory = db.prepare(
    'INSERT INTO inventory (size, quantity, alert_threshold) VALUES (?, ?, ?)'
  )
  insertInventory.run('5inch', 100, 20)
  insertInventory.run('6inch', 100, 20)
  insertInventory.run('7inch', 50, 15)
}

export default db
