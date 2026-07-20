// Instagram'dan yuklangan 13 rasmni katalogga joylash (bir martalik skript).
const fs = require("node:fs");
const path = require("node:path");
const db = require("./db");

const SRC = "/home/azizbek/Downloads";
const UP = path.join(__dirname, "uploads");

// [fayl, kategoriya_id, nom_uz, nom_ru, featured]
// Kategoriyalar: 1=Uzuklar 2=Sirg'alar 3=Bilaguzuklar 4=Zanjirlar 5=Kulonlar 6=To'plamlar
const items = [
  ["734816615_18140115223517392_8123130681745171758_n.jpg", 1, "Kumush solitaire uzuk", "Серебряное кольцо-солитер", 0],
  ["726987744_18135672877517392_6632384444406783830_n.jpg", 1, "Kumush halo uzuk", "Серебряное кольцо halo", 0],
  ["729437812_1013366934382114_3484275977242209952_n.jpg", 1, "Kumush halo uzuk (kvadrat)", "Серебряное кольцо halo", 0],
  ["728912099_18135681997517392_3194554284818851875_n.jpg", 1, "Kumush pear uzuk", "Серебряное кольцо (груша)", 0],
  ["726987740_18135682039517392_5318701580306249183_n.jpg", 1, "Kumush pear uch toshli uzuk", "Серебряное кольцо с тремя камнями", 1],
  ["742695415_18140448901517392_2139812229957429681_n.jpg", 2, "Kumush halo sirg'a", "Серебряные серьги halo", 1],
  ["730748798_18137790613517392_8372412232725659322_n.jpg", 2, "Kumush osma sirg'a", "Серебряные серьги подвесные", 0],
  ["728893158_27085818754379361_4954935655526232548_n.jpg", 3, "Kumush gulli bilaguzuk", "Серебряный браслет с цветком", 0],
  ["728315268_1370860074922937_2162390574955030990_n.jpg", 3, "Kumush nozik bilaguzuk", "Серебряный браслет тонкий", 0],
  ["726988147_1747226276412434_6949039944614699188_n.jpg", 3, "Kumush zanjirli bilaguzuk", "Серебряный браслет-цепочка", 0],
  ["742711610_18140723839517392_48023149677082779_n.jpg", 5, "Kumush halo kulon", "Серебряный кулон halo", 1],
  ["734815636_18140115223517392_8123130681745171758_n.jpg", 5, "Kumush kulon zanjir bilan", "Серебряный кулон с цепочкой", 0],
  ["727940099_1487964325861647_8387104582401948396_n.jpg", 6, "Kumush to'plam (uzuk + kulon)", "Серебряный комплект (кольцо + кулон)", 1],
];

// 734815636 fayl nomini to'g'rilash (ba'zi fayllar boshqacha suffiks bilan)
const insP = db.prepare(
  `INSERT INTO products (nom_uz, nom_ru, kategoriya_id, proba, narx_korinishi, mavjud, featured)
   VALUES (?, ?, ?, '925', 'sorang', 1, ?)`
);
const insImg = db.prepare("INSERT INTO product_images (product_id, fayl, tartib) VALUES (?, ?, 0)");

let ok = 0, skip = 0;
for (const [fayl, kat, nomUz, nomRu, feat] of items) {
  const src = path.join(SRC, fayl);
  if (!fs.existsSync(src)) {
    console.log("⏭️  topilmadi:", fayl);
    skip++;
    continue;
  }
  const ext = path.extname(fayl);
  const yangi = `p_${Date.now()}_${Math.round(Math.random() * 1e5)}${ext}`;
  fs.copyFileSync(src, path.join(UP, yangi));
  const r = insP.run(nomUz, nomRu, kat, feat);
  insImg.run(r.lastInsertRowid, yangi);
  ok++;
  console.log(`✅ ${nomUz}`);
}
console.log(`\nJami: ${ok} qo'shildi, ${skip} tashlab yuborildi.`);
