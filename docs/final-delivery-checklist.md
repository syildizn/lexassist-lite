# Final Teslim Kontrol Listesi

Bu belge, LexAssist Lite projesini GitHub teslimi öncesinde temiz ve doğrulanmış hale getirmek için hazırlanmıştır.

## Kurulum ve Otomatik Kontroller

1. Bağımlılıkları kur:

```bash
npm install
```

2. Lint kontrolünü çalıştır:

```bash
npm run lint
```

3. Production build kontrolünü çalıştır:

```bash
npm run build
```

## Temiz Demo Verisi

Runtime verisini sıfırla:

```bash
npm run reset-demo
```

Bu komut:

- `data/documents.json` dosyasını `[]` yapar.
- `data/chunks.json` dosyasını `[]` yapar.
- `data/ai-logs.json` dosyasını `[]` yapar.
- `data/uploads` içeriğini `.gitkeep` hariç temizler.

Örnek demo dokümanlarını yükle:

```bash
npm run seed
```

## Yerel Çalıştırma

Geliştirme sunucusunu başlat:

```bash
npm run dev
```

Tarayıcıda şu adresi aç:

```text
http://localhost:3000
```

## Manuel Test Senaryoları

- **Örnek dokümanlar**: Arayüzde **Örnek Dokümanları Yükle** butonunun veya `npm run seed` komutunun örnek dokümanları listeye eklediğini kontrol et.
- **Tüm dokümanlar**: Sorgu kapsamını **Tüm dokümanlar** yap ve “Tüm dokümanlarda geçen fesih şartlarını karşılaştır.” sorusunu sor.
- **Seçili dokümanlar**: İki doküman seç, kapsamı **Seçili dokümanlar** yap ve kaynakların yalnızca seçilen dokümanlardan geldiğini kontrol et.
- **Hazır analiz**: **Riskli Hükümleri Bul** veya **Fesih Şartlarını İncele** butonunu kullan; cevapta kaynak gösterimi ve AI işlem kaydı oluştuğunu kontrol et.
- **Dosya yükleme**: Küçük bir TXT veya MD doküman yükle, listede göründüğünü ve soru-cevap akışında kullanılabildiğini doğrula.
- **DOCX**: Basit metin içeren DOCX dosyasında temel metin çıkarma akışını kontrol et.
- **PDF sınırlılığı**: PDF yüklemeyi dene; uygulamanın kontrollü Türkçe sınırlılık mesajı verdiğini ve çökmediğini doğrula.

## GitHub Teslim Notları

- `.env.local` dosyasını commit etme.
- Gerçek API anahtarı commit etme.
- `data/*.json` runtime dosyalarını commit etme.
- `data/uploads` altındaki yüklenen dosyaları commit etme.
- `sample-documents` altındaki üç demo doküman kurgusaldır ve commit edilebilir.
- Push öncesinde `npm run reset-demo` çalıştırıp çalışma alanında kişisel/test dosyası kalmadığını kontrol et.

## Bilinen Sınırlılıklar

- PDF desteği demo kapsamında sınırlıdır; OCR yoktur.
- Kimlik doğrulama yoktur.
- Harici veritabanı, PostgreSQL, pgvector veya Redis yoktur.
- Retrieval basit yerel skorlamaya dayanır; embedding tabanlı semantik arama yoktur.
- Cevaplar hukuki görüş yerine geçmez; yalnızca yüklenen dokümanlardan getirilen bağlama dayanır.
