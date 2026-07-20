const express = require("express");
const db = require("../db");
const { notify } = require("../telegram");

const router = express.Router();

// Mahsulot uchun rasmlarni biriktirib qaytaruvchi yordamchi
function withImages(products) {
  const imgStmt = db.prepare(
    "SELECT fayl FROM product_images WHERE product_id = ? ORDER BY tartib, id"
  );
  for (const p of products) {
    p.images = imgStmt.all(p.id).map((r) => r.fayl);
  }
  return products;
}

// --- Bosh sahifa ---
router.get("/", (req, res) => {
  // Hero slaydlari: avval "hero" belgili, bo'lmasa "featured", bo'lmasa oxirgilar.
  // Faqat rasmi bor mahsulotlar.
  function heroQuery(where) {
    return withImages(
      db.prepare(
        `SELECT * FROM products WHERE ${where} AND mavjud = 1
         AND id IN (SELECT product_id FROM product_images)
         ORDER BY yaratilgan DESC LIMIT 5`
      ).all()
    );
  }
  let hero = heroQuery("hero = 1");
  if (!hero.length) hero = heroQuery("featured = 1");
  if (!hero.length) hero = heroQuery("1 = 1");

  const featured = withImages(
    db.prepare(
      "SELECT * FROM products WHERE featured = 1 AND mavjud = 1 ORDER BY yaratilgan DESC LIMIT 8"
    ).all()
  );
  const latest = withImages(
    db.prepare(
      "SELECT * FROM products WHERE mavjud = 1 ORDER BY yaratilgan DESC LIMIT 8"
    ).all()
  );
  const categories = db.prepare("SELECT * FROM categories ORDER BY tartib, id").all();
  res.render("home", { hero, featured, latest, categories, title: null });
});

// --- Katalog ---
router.get("/katalog", (req, res) => {
  const categories = db.prepare("SELECT * FROM categories ORDER BY tartib, id").all();
  const { kat, narx_min, narx_max, gr_min, gr_max } = req.query;

  let sql = "SELECT * FROM products WHERE mavjud = 1";
  const params = [];
  if (kat) { sql += " AND kategoriya_id = (SELECT id FROM categories WHERE slug = ?)"; params.push(kat); }
  if (narx_min) { sql += " AND narx >= ?"; params.push(Number(narx_min)); }
  if (narx_max) { sql += " AND narx <= ?"; params.push(Number(narx_max)); }
  if (gr_min) { sql += " AND ogirlik_gr >= ?"; params.push(Number(gr_min)); }
  if (gr_max) { sql += " AND ogirlik_gr <= ?"; params.push(Number(gr_max)); }
  sql += " ORDER BY yaratilgan DESC";

  const products = withImages(db.prepare(sql).all(...params));
  res.render("katalog", { products, categories, filter: req.query, title: null });
});

// --- Bitta mahsulot ---
router.get("/mahsulot/:id", (req, res) => {
  const p = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!p) return res.status(404).render("404");
  p.images = db
    .prepare("SELECT fayl FROM product_images WHERE product_id = ? ORDER BY tartib, id")
    .all(p.id)
    .map((r) => r.fayl);
  const category = p.kategoriya_id
    ? db.prepare("SELECT * FROM categories WHERE id = ?").get(p.kategoriya_id)
    : null;
  const oxshash = withImages(
    db.prepare(
      "SELECT * FROM products WHERE kategoriya_id = ? AND id != ? AND mavjud = 1 ORDER BY yaratilgan DESC LIMIT 4"
    ).all(p.kategoriya_id, p.id)
  );
  res.render("mahsulot", { p, category, oxshash, title: null });
});

// --- So'rov yuborish ---
router.post("/sorov", async (req, res) => {
  const { ism, telefon, xabar, product_id } = req.body;
  if (!ism || !telefon) return res.redirect("back");

  db.prepare(
    "INSERT INTO inquiries (product_id, ism, telefon, xabar) VALUES (?, ?, ?, ?)"
  ).run(product_id || null, ism.trim(), telefon.trim(), (xabar || "").trim());

  let mahsulotNomi = "—";
  if (product_id) {
    const p = db.prepare("SELECT nom_uz FROM products WHERE id = ?").get(product_id);
    if (p) mahsulotNomi = p.nom_uz;
  }
  await notify(
    `🔔 <b>Yangi so'rov!</b>\n\n` +
      `👤 Ism: ${ism}\n📞 Tel: ${telefon}\n💍 Mahsulot: ${mahsulotNomi}\n` +
      (xabar ? `✍️ Xabar: ${xabar}\n` : "")
  );

  res.render("rahmat", { title: null });
});

// --- Statik sahifalar ---
router.get("/biz-haqimizda", (req, res) => res.render("biz", { title: null }));
router.get("/aloqa", (req, res) => res.render("aloqa", { title: null }));

module.exports = router;
