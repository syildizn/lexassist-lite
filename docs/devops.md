# DevOps

LexAssist Lite yerelde ve Docker ile çalışacak şekilde hazırlandı.

## Yerel Geliştirme

```bash
npm install
npm run dev
```

Uygulama `http://localhost:3000` adresinde açılır.

## Hızlı Demo Verisi

Temiz demo durumuna dönmek için:

```bash
npm run reset-demo
```

Arayüzdeki **Örnek Dokümanları Yükle** butonu örnek hukuk metinlerini yerel indekse aktarır. Aynı işlem terminalden de çalıştırılabilir:

```bash
npm run seed
```

## Kalite Kontrolleri

```bash
npm run lint
npm run build
```

Lint ve production build GitHub Actions içinde de çalışır.

## Docker

```bash
docker compose up --build
```

Compose dosyası `./data` klasörünü `/app/data` olarak bağlar. Bu sayede yüklenen dosyalar ve JSON depolama konteyner yeniden başlasa da korunur.

## Ortam Değişkenleri

Yerel geliştirmede `.env.local`, Docker Compose için `.env` kullanılabilir. API anahtarları repoya eklenmemelidir.

## CI

`.github/workflows/ci.yml` şu adımları çalıştırır:

- Kodu alır.
- Node.js 22 kurar.
- `npm ci` ile bağımlılıkları kurar.
- `npm run lint` çalıştırır.
- `npm run build` çalıştırır.
