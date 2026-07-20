# Kumush sayt — zargarlik do'koni katalogi + admin panel

Zargarlik/kumush do'koni uchun ikki tilli (UZ/RU) katalog sayti. To'lovsiz — mijoz
"So'rov" qoldiradi, do'kon egasiga Telegram'ga xabar keladi. Admin paneldan
mahsulot, kategoriya, so'rov va sozlamalar boshqariladi.

## Texnologiya
- Node.js + Express
- `node:sqlite` (tashqi baza kerak emas, bitta `kumush.db` fayl)
- EJS shablonlar, multer (rasm yuklash), bcryptjs (parol), express-session

## Ishga tushirish
```bash
npm install
node server.js
```
- Sayt:  http://localhost:3000
- Admin: http://localhost:3000/admin  (login: `admin`, parol: `admin123`)

⚠️ Birinchi kirgandan keyin **Sozlamalar → Parolni o'zgartirish** dan parolni almashtiring.

## Sozlash (config.js)
- `SHOP` — do'kon nomi, telefon, manzil (admin paneldan ham o'zgartiriladi).
- `ADMIN` — dastlabki login/parol.
- `TELEGRAM.BOT_TOKEN` va `CHAT_ID` — so'rov kelganda Telegram xabar olish uchun.
  BotFather'dan token, @userinfobot'dan chat id oling. Bo'sh bo'lsa — so'rov faqat
  admin panelda ko'rinadi (xabar yuborilmaydi).

## Struktura
- `server.js` — asosiy Express ilova, til (UZ/RU) middleware
- `db.js` — SQLite jadvallar + boshlang'ich ma'lumot
- `routes/public.js` — ochiq sahifalar (katalog, mahsulot, so'rov)
- `routes/admin.js` — admin panel (auth, CRUD, rasm, sozlama)
- `views/` — EJS shablonlar (`views/admin/` — admin panel)
- `uploads/` — mahsulot rasmlari
- `telegram.js` — so'rov xabarnomasi

## Keyingi qadamlar
- [ ] Haqiqiy mahsulot rasmlari + narxlarini admin paneldan qo'shish
- [ ] Do'kon nomi/telefon/manzilni Sozlamalardan to'ldirish
- [ ] Telegram token/chat id ni config.js ga yozish
- [ ] Deploy (VPS yoki cPanel/Passenger)
