const path = require("node:path");
const express = require("express");
const session = require("express-session");
const config = require("./config");
const db = require("./db");

const app = express();

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use(
  session({
    secret: config.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 8 }, // 8 soat
  })
);

// --- Til (uz/ru) ---
app.use((req, res, next) => {
  if (req.query.lang === "uz" || req.query.lang === "ru") {
    res.cookie("lang", req.query.lang, { maxAge: 1000 * 60 * 60 * 24 * 90 });
    req.lang = req.query.lang;
  } else {
    req.lang = req.cookies?.lang || parseCookie(req, "lang") || "uz";
  }
  res.locals.lang = req.lang;
  // t(uz, ru) — tanlangan tilga qarab qiymat qaytaradi
  res.locals.t = (uz, ru) => (req.lang === "ru" ? ru : uz);
  res.locals.settings = getSettings();
  res.locals.currentPath = req.path;
  next();
});

function parseCookie(req, name) {
  const raw = req.headers.cookie || "";
  const m = raw.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : null;
}

function getSettings() {
  const rows = db.prepare("SELECT kalit, qiymat FROM settings").all();
  const o = {};
  for (const r of rows) o[r.kalit] = r.qiymat;
  return o;
}
app.locals.getSettings = getSettings;

// --- Marshrutlar ---
app.use("/", require("./routes/public"));
app.use("/admin", require("./routes/admin"));

// 404
app.use((req, res) => {
  res.status(404).render("404");
});

app.listen(config.PORT, () => {
  console.log(`Kumush sayt: http://localhost:${config.PORT}`);
  console.log(`Admin panel:  http://localhost:${config.PORT}/admin`);
});
