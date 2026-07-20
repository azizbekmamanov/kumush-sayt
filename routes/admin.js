const path = require("node:path");
const fs = require("node:fs");
const express = require("express");
const multer = require("multer");
const bcrypt = require("bcryptjs");
const db = require("../db");

const router = express.Router();

// --- Rasm yuklash (multer) ---
const uploadDir = path.join(__dirname, "..", "uploads");
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `p_${Date.now()}_${Math.round(Math.random() * 1e5)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (/^image\//.test(file.mimetype)) cb(null, true);
    else cb(new Error("Faqat rasm fayllari"));
  },
});

// --- Auth ---
function requireAuth(req, res, next) {
  if (req.session.admin) return next();
  res.redirect("/admin/login");
}

router.get("/login", (req, res) => {
  if (req.session.admin) return res.redirect("/admin");
  res.render("admin/login", { xato: null, layout: false });
});

router.post("/login", (req, res) => {
  const { login, parol } = req.body;
  const admin = db.prepare("SELECT * FROM admins WHERE login = ?").get(login || "");
  if (!admin || !bcrypt.compareSync(parol || "", admin.parol)) {
    return res.render("admin/login", { xato: "Login yoki parol noto'g'ri", layout: false });
  }
  req.session.admin = { id: admin.id, login: admin.login };
  res.redirect("/admin");
});

router.get("/logout", (req, res) => {
  req.session.destroy(() => res.redirect("/admin/login"));
});

// Barcha admin sahifalar auth talab qiladi
router.use(requireAuth);

// --- Dashboard ---
router.get("/", (req, res) => {
  const stats = {
    products: db.prepare("SELECT COUNT(*) c FROM products").get().c,
    categories: db.prepare("SELECT COUNT(*) c FROM categories").get().c,
    inquiries: db.prepare("SELECT COUNT(*) c FROM inquiries").get().c,
    yangi: db.prepare("SELECT COUNT(*) c FROM inquiries WHERE korilgan = 0").get().c,
  };
  res.render("admin/dashboard", { stats });
});

// --- Mahsulotlar ro'yxati ---
router.get("/products", (req, res) => {
  const products = db
    .prepare(
      `SELECT p.*, c.nom_uz AS kat_nom,
        (SELECT fayl FROM product_images WHERE product_id = p.id ORDER BY tartib, id LIMIT 1) AS rasm
       FROM products p LEFT JOIN categories c ON c.id = p.kategoriya_id
       ORDER BY p.yaratilgan DESC`
    )
    .all();
  res.render("admin/products", { products });
});

// --- Yangi / tahrirlash formasi ---
router.get("/products/new", (req, res) => {
  const categories = db.prepare("SELECT * FROM categories ORDER BY tartib, id").all();
  res.render("admin/product_form", { p: null, images: [], categories });
});

router.get("/products/:id/edit", (req, res) => {
  const p = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id);
  if (!p) return res.redirect("/admin/products");
  const images = db
    .prepare("SELECT * FROM product_images WHERE product_id = ? ORDER BY tartib, id")
    .all(p.id);
  const categories = db.prepare("SELECT * FROM categories ORDER BY tartib, id").all();
  res.render("admin/product_form", { p, images, categories });
});

// --- Saqlash (yangi yoki mavjud) ---
router.post("/products/save", upload.array("rasmlar", 8), (req, res) => {
  const b = req.body;
  const narx = b.narx_korinishi === "aniq" && b.narx ? Number(b.narx) : null;
  const data = [
    b.nom_uz, b.nom_ru || b.nom_uz, b.kategoriya_id || null,
    b.tavsif_uz || "", b.tavsif_ru || "",
    b.ogirlik_gr ? Number(b.ogirlik_gr) : null, b.proba || "925",
    narx, b.narx_korinishi || "aniq",
    b.mavjud ? 1 : 0, b.featured ? 1 : 0, b.hero ? 1 : 0,
  ];

  let productId;
  if (b.id) {
    db.prepare(
      `UPDATE products SET nom_uz=?, nom_ru=?, kategoriya_id=?, tavsif_uz=?, tavsif_ru=?,
       ogirlik_gr=?, proba=?, narx=?, narx_korinishi=?, mavjud=?, featured=?, hero=? WHERE id=?`
    ).run(...data, b.id);
    productId = Number(b.id);
  } else {
    const r = db.prepare(
      `INSERT INTO products (nom_uz, nom_ru, kategoriya_id, tavsif_uz, tavsif_ru,
       ogirlik_gr, proba, narx, narx_korinishi, mavjud, featured, hero)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(...data);
    productId = r.lastInsertRowid;
  }

  if (req.files && req.files.length) {
    const ins = db.prepare("INSERT INTO product_images (product_id, fayl, tartib) VALUES (?, ?, ?)");
    req.files.forEach((f, i) => ins.run(productId, f.filename, i));
  }
  res.redirect("/admin/products");
});

// --- Rasm o'chirish ---
router.post("/images/:id/delete", (req, res) => {
  const img = db.prepare("SELECT * FROM product_images WHERE id = ?").get(req.params.id);
  if (img) {
    try { fs.unlinkSync(path.join(uploadDir, img.fayl)); } catch {}
    db.prepare("DELETE FROM product_images WHERE id = ?").run(img.id);
  }
  res.redirect("back");
});

// --- Mahsulot o'chirish ---
router.post("/products/:id/delete", (req, res) => {
  const imgs = db.prepare("SELECT fayl FROM product_images WHERE product_id = ?").all(req.params.id);
  for (const im of imgs) { try { fs.unlinkSync(path.join(uploadDir, im.fayl)); } catch {} }
  db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
  res.redirect("/admin/products");
});

// --- Slayder (hero) boshqaruvi ---
router.get("/slider", (req, res) => {
  const rasmSub = "(SELECT fayl FROM product_images WHERE product_id = p.id ORDER BY tartib, id LIMIT 1) AS rasm";
  const hero = db
    .prepare(`SELECT p.id, p.nom_uz, ${rasmSub} FROM products p WHERE p.hero = 1 ORDER BY p.yaratilgan DESC`)
    .all();
  const boshqa = db
    .prepare(`SELECT p.id, p.nom_uz, ${rasmSub} FROM products p WHERE p.hero = 0 AND p.id IN (SELECT product_id FROM product_images) ORDER BY p.yaratilgan DESC`)
    .all();
  res.render("admin/slider", { hero, boshqa });
});

router.post("/slider/:id/toggle", (req, res) => {
  db.prepare("UPDATE products SET hero = CASE hero WHEN 1 THEN 0 ELSE 1 END WHERE id = ?").run(req.params.id);
  res.redirect("/admin/slider");
});

// --- Kategoriyalar ---
router.get("/categories", (req, res) => {
  const categories = db.prepare("SELECT * FROM categories ORDER BY tartib, id").all();
  res.render("admin/categories", { categories });
});
router.post("/categories/save", (req, res) => {
  const { id, nom_uz, nom_ru, slug, tartib } = req.body;
  if (id) {
    db.prepare("UPDATE categories SET nom_uz=?, nom_ru=?, slug=?, tartib=? WHERE id=?")
      .run(nom_uz, nom_ru || nom_uz, slug, Number(tartib) || 0, id);
  } else {
    db.prepare("INSERT INTO categories (nom_uz, nom_ru, slug, tartib) VALUES (?, ?, ?, ?)")
      .run(nom_uz, nom_ru || nom_uz, slug, Number(tartib) || 0);
  }
  res.redirect("/admin/categories");
});
router.post("/categories/:id/delete", (req, res) => {
  db.prepare("DELETE FROM categories WHERE id = ?").run(req.params.id);
  res.redirect("/admin/categories");
});

// --- So'rovlar ---
router.get("/inquiries", (req, res) => {
  const inquiries = db
    .prepare(
      `SELECT i.*, p.nom_uz AS mahsulot FROM inquiries i
       LEFT JOIN products p ON p.id = i.product_id ORDER BY i.sana DESC`
    )
    .all();
  db.prepare("UPDATE inquiries SET korilgan = 1 WHERE korilgan = 0").run();
  res.render("admin/inquiries", { inquiries });
});
router.post("/inquiries/:id/delete", (req, res) => {
  db.prepare("DELETE FROM inquiries WHERE id = ?").run(req.params.id);
  res.redirect("/admin/inquiries");
});

// --- Sozlamalar ---
router.get("/settings", (req, res) => {
  const rows = db.prepare("SELECT * FROM settings").all();
  const s = {};
  for (const r of rows) s[r.kalit] = r.qiymat;
  res.render("admin/settings", { s, ok: req.query.ok });
});
router.post("/settings", (req, res) => {
  const up = db.prepare("INSERT INTO settings (kalit, qiymat) VALUES (?, ?) ON CONFLICT(kalit) DO UPDATE SET qiymat = excluded.qiymat");
  for (const [k, v] of Object.entries(req.body)) up.run(k, v);
  res.redirect("/admin/settings?ok=1");
});

// --- Parol o'zgartirish ---
router.post("/change-password", (req, res) => {
  const { eski, yangi } = req.body;
  const admin = db.prepare("SELECT * FROM admins WHERE id = ?").get(req.session.admin.id);
  if (admin && bcrypt.compareSync(eski || "", admin.parol) && yangi) {
    db.prepare("UPDATE admins SET parol = ? WHERE id = ?").run(bcrypt.hashSync(yangi, 10), admin.id);
  }
  res.redirect("/admin/settings?ok=1");
});

module.exports = router;
