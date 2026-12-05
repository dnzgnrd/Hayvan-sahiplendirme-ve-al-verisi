# Patili Dostlar

Hayvan sahiplendirme, yakın klinik, soru-cevap ve mağaza bir arada. Oyuncu sticker arayüzüyle React + PHP + SQLite.

## Özellikler

- **Sahiplendirme:** İlan listesi ve detay (`/dostlar/:id`), başvuru, favori, paylaş
- **Mağaza:** Ürünler, indirimler, paketler ve paket detayı (`/paketler/:id`)
- **Sepet / ödeme:** Mini sepet paneli, mobil alt çubuk, toast, kupon, siparişler
- **Klinikler:** Yakın klinik listesi ve canlı açık/kapalı durumu
- **Topluluk:** Soru sor, cevap yaz, beğen
- **Hesap:** Kayıt / giriş, kendi ilanını yönetme, admin paneli

## Teknoloji

| Katman | Stack |
|--------|--------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS v3, React Router |
| Backend | PHP 8 (framework yok), SQLite (PDO) |
| Oturum | PHP session cookie (`httponly`, `SameSite=Lax`) |

## Gereksinimler

- Node.js 18+
- PHP 8+ (`pdo_sqlite`, `session` açık olmalı)

Windows / XAMPP örneği:

```text
C:\xampp\php\php.exe
```

## Kurulum

```bash
npm install
```

`server/patili.sqlite` ilk API isteğinde otomatik oluşur ve örnek verilerle dolar.

Sipariş ayarları için `server/config.php` içindeki `[BURAYA YAZ]` alanlarını doldur (kargo, IBAN, teslimat metni).

## Çalıştırma

İki terminal:

**1) Backend**

```bash
php -S localhost:8000 server/api.php
```

XAMPP:

```bash
C:\xampp\php\php.exe -S localhost:8000 server/api.php
```

**2) Frontend**

```bash
npm run dev
```

Tarayıcı: [http://localhost:5173](http://localhost:5173)  
(Port doluysa Vite bir sonrakini seçer, örn. `5174`.)

Vite, `/api` isteklerini `http://localhost:8000` adresine proxy’ler.

## Scriptler

```bash
npm run dev       # geliştirme sunucusu
npm run build     # üretim derlemesi (tsc + vite)
npm run preview   # derlenmiş çıktıyı önizle
npm run lint      # oxlint
npm run test      # vitest
```

## Klasör yapısı

```text
server/
  api.php              # router + endpoint’ler
  pricing.php          # fiyat / sepet özeti (sunucu tarafı)
  config.php           # kargo, IBAN, teslimat
  sql/                 # şema / migrasyon notları
  uploads/             # yüklenen fotoğraflar
src/
  api.ts               # tek API yardımcısı
  types.ts
  components/          # Navbar, MiniCart, HeroScene, …
  pages/               # sayfalar
  context/             # Auth, Cart, CartQuote
  hooks/
  utils/
```

## Önemli rotalar

| Yol | Sayfa |
|-----|--------|
| `/` | Ana sayfa |
| `/dostlar` | Sahiplendirme listesi |
| `/dostlar/:id` | İlan detayı |
| `/magaza` | Mağaza |
| `/paketler/:id` | Paket detayı |
| `/sepet` | Sepet |
| `/odeme` | Ödeme |
| `/klinikler` | Klinikler |
| `/sorular` | Soru-cevap |
| `/giris` | Giriş / kayıt |
| `/yonetim` | Admin (yalnızca admin) |

## API özeti

| Method | Yol | Açıklama |
|--------|-----|----------|
| GET | `/api/me` | Oturum |
| POST | `/api/register` / `/api/login` / `/api/logout` | Auth |
| GET | `/api/pets` | İlan listesi |
| GET | `/api/pets/{id}` | İlan detayı + benzerler |
| POST | `/api/pets` | İlan ekle |
| DELETE | `/api/pets/{id}` | Kendi ilanını sil |
| POST | `/api/pets/{id}/apply` | Başvuru |
| GET | `/api/products` | Ürünler |
| GET | `/api/bundles` | Aktif paketler |
| GET | `/api/bundles/{id}` | Paket detayı |
| POST | `/api/cart/quote` | Sepet özeti (fiyat sunucuda) |
| POST | `/api/orders` | Sipariş oluştur |
| GET | `/api/orders` / `/api/orders/{id}` | Siparişler |
| GET | `/api/clinics` | Klinikler |
| GET | `/api/questions` | Sorular |
| GET | `/api/stats` | Ana sayfa sayaçları |

Tam liste `server/api.php` içinde.

## Yönetici yapmak

Arayüzden kendini admin yapamazsın. Kayıt sonrası:

```bash
sqlite3 server/patili.sqlite "UPDATE users SET role='admin' WHERE email='SENIN@EMAIL.com';"
```

veya PHP ile:

```bash
C:\xampp\php\php.exe -r "$p=new PDO('sqlite:server/patili.sqlite'); $p->exec(\"UPDATE users SET role='admin' WHERE email='SENIN@EMAIL.com'\");"
```

## Notlar

- `server/patili.sqlite` ve yüklenen dosyalar `.gitignore`’da; repoya gitmez.
- Fiyatlar kuruş (tam sayı) cinsinden; istemci fiyatına güvenilmez.
- İlan detay API’si sahip e-posta / telefon / kullanıcı id döndürmez.

## Lisans

Özel proje — istediğin gibi kullan / uyarla.
