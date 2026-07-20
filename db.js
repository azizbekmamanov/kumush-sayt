// SQLite baza (Node ichki node:sqlite moduli). Jadvallar + boshlang'ich ma'lumot.
const { DatabaseSync } = require("node:sqlite");
const path = require("node:path");
const bcrypt = require("bcryptjs");
const config = require("./config");

const db = new DatabaseSync(path.join(__dirname, "kumush.db"));
db.exec("PRAGMA journal_mode = WAL;");
db.exec("PRAGMA foreign_keys = ON;");

db.exec(`
CREATE TABLE IF NOT EXISTS categories (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  nom_uz  TEXT NOT NULL,
  nom_ru  TEXT NOT NULL,
  slug    TEXT UNIQUE NOT NULL,
  tartib  INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  nom_uz         TEXT NOT NULL,
  nom_ru         TEXT NOT NULL,
  kategoriya_id  INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  tavsif_uz      TEXT DEFAULT '',
  tavsif_ru      TEXT DEFAULT '',
  ogirlik_gr     REAL,
  proba          TEXT DEFAULT '925',
  narx           REAL,
  narx_korinishi TEXT DEFAULT 'aniq',   -- 'aniq' yoki 'sorang'
  mavjud         INTEGER DEFAULT 1,
  featured       INTEGER DEFAULT 0,
  yaratilgan     TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS product_images (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id  INTEGER REFERENCES products(id) ON DELETE CASCADE,
  fayl        TEXT NOT NULL,
  tartib      INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS inquiries (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id  INTEGER REFERENCES products(id) ON DELETE SET NULL,
  ism         TEXT NOT NULL,
  telefon     TEXT NOT NULL,
  xabar       TEXT DEFAULT '',
  korilgan    INTEGER DEFAULT 0,
  sana        TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admins (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  login     TEXT UNIQUE NOT NULL,
  parol     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS settings (
  kalit   TEXT PRIMARY KEY,
  qiymat  TEXT
);
`);

// --- Boshlang'ich admin ---
const adminCount = db.prepare("SELECT COUNT(*) AS c FROM admins").get().c;
if (adminCount === 0) {
  const hash = bcrypt.hashSync(config.ADMIN.password, 10);
  db.prepare("INSERT INTO admins (login, parol) VALUES (?, ?)").run(config.ADMIN.login, hash);
  console.log(`[db] Admin yaratildi: login='${config.ADMIN.login}' (parolni keyin o'zgartiring)`);
}

// --- Boshlang'ich kategoriyalar ---
const catCount = db.prepare("SELECT COUNT(*) AS c FROM categories").get().c;
if (catCount === 0) {
  const cats = [
    ["Uzuklar", "Кольца", "uzuk"],
    ["Sirg'alar", "Серьги", "sirga"],
    ["Bilaguzuklar", "Браслеты", "bilaguzuk"],
    ["Zanjirlar", "Цепочки", "zanjir"],
    ["Kulonlar", "Кулоны", "kulon"],
    ["To'plamlar", "Комплекты", "toplam"],
  ];
  const ins = db.prepare("INSERT INTO categories (nom_uz, nom_ru, slug, tartib) VALUES (?, ?, ?, ?)");
  cats.forEach((c, i) => ins.run(c[0], c[1], c[2], i));
  console.log("[db] Boshlang'ich kategoriyalar qo'shildi");
}

// --- Boshlang'ich sozlamalar ---
const defaults = {
  shop_name: config.SHOP.name,
  shop_phone: config.SHOP.phone,
  shop_address: config.SHOP.address,
  shop_hours: config.SHOP.hours,
  shop_telegram: config.SHOP.telegram,
  shop_instagram: config.SHOP.instagram,
  kumush_gramm: "",
};
const setStmt = db.prepare("INSERT OR IGNORE INTO settings (kalit, qiymat) VALUES (?, ?)");
for (const [k, v] of Object.entries(defaults)) setStmt.run(k, v);

// --- Migratsiya: products.hero ustuni (bosh sahifa slayd-shou uchun) ---
const prodCols = db.prepare("PRAGMA table_info(products)").all().map((c) => c.name);
if (!prodCols.includes("hero")) {
  db.exec("ALTER TABLE products ADD COLUMN hero INTEGER DEFAULT 0");
  console.log("[db] products.hero ustuni qo'shildi");
}

module.exports = db;
