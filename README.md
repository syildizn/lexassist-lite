# LexAssist Lite

LexAssist Lite, hukukçular için hazırlanmış hafif bir doküman asistanı vaka çalışması MVP'sidir. Kullanıcı TXT, MD veya DOCX dokümanı yükler, doğal dilde soru sorar ve cevapları ilgili doküman parçalarına bağlı kaynaklarla birlikte görür. PDF dosyaları seçilebilir, ancak bu MVP'de kontrollü sınırlılık mesajı gösterilir.

## Projenin Amacı

Bu proje tam kapsamlı bir hukuk otomasyon platformu değildir. Amaç; ürün düşüncesi, izlenebilir AI akışı, RAG tarzı yerel doküman araması, düşük maliyetli mimari ve temel DevOps hazırlığını kısa sürede çalışan bir uygulama üzerinden göstermektir.

Bu proje varsayılan olarak herhangi bir ücretli LLM API anahtarı gerektirmeden Mock AI modu ile çalışır. Gerçek LLM kullanımı için OpenAI-compatible API sağlayıcısı `.env.local` üzerinden yapılandırılabilir.

## Hızlı Demo Senaryosu

1. Bağımlılıkları kurun:

```bash
npm install
```

2. Uygulamayı başlatın:

```bash
npm run dev
```

3. Tarayıcıda `http://localhost:3000` adresini açın.
4. **Örnek Dokümanları Yükle** butonuna tıklayın.
5. **Hazır Analizler** bölümünden **Fesih Şartlarını İncele** veya **Riskli Hükümleri Bul** butonunu kullanın.
6. Sistem kaynaklı cevap üretir ve işlemi son AI kayıtları paneline ekler.

Deneme soruları:

- Bu dokümanlarda fesih şartları nelerdir?
- Bildirim süreleri nasıl düzenlenmiş?
- Tarafların ödeme yükümlülükleri nelerdir?
- Riskli hükümler var mı?

Alternatif olarak örnek dokümanları terminalden yüklemek için:

```bash
npm run seed
```

## Case Yorumumuz

Vaka bilerek belirsiz bırakıldığı için kapsam küçük tutuldu: kimlik doğrulama, harici veritabanı, OCR, takvim, e-posta, UYAP ve üretim seviyesinde yetkilendirme eklenmedi. Bunun yerine iş görüşmesinde değerli görülecek ana akış uçtan uca çalışır hale getirildi:

- Doküman yükleme
- Metin çıkarma
- Parçalama
- Yerel arama
- Kaynaklı cevap üretimi
- Hazır hukuki analiz aksiyonları
- AI işlem kayıtları
- Docker ve CI hazırlığı

## Özellikler

- TXT, MD ve DOCX doküman yükleme
- Yerel JSON dosya depolama ve `data/uploads` altında dosya saklama
- Basit parça bazlı yerel arama
- Tüm dokümanlar veya seçili dokümanlar üzerinde sorgu kapsamı
- Hazır hukuki analiz butonları
- Kaynak gösteren Türkçe cevap paneli
- Mock AI modu ve opsiyonel OpenAI uyumlu sağlayıcı
- AI işlem kayıtları ve temel izlenebilirlik
- Docker ve GitHub Actions CI hazırlığı

## Mimari Kararlar

- Next.js App Router ve TypeScript kullanıldı.
- API rotaları `app/api` altında sunucu tarafında çalışır.
- Veriler yerel JSON dosyalarında tutulur.
- Yüklenen dosyalar `data/uploads` altında saklanır.
- Varsayılan AI sağlayıcısı Mock AI modudur; API anahtarı gerekmez.
- Gerçek LLM kullanımı için OpenAI uyumlu sohbet tamamlama sağlayıcısı opsiyonel olarak tasarlandı.
- API anahtarı hiçbir zaman istemciye gönderilmez.

## Gereksinimler

- Node.js 22 önerilir.
- npm 10 veya üzeri önerilir.

## Normal Çalıştırma

```bash
npm install
npm run dev
```

Uygulama varsayılan olarak `http://localhost:3000` adresinde çalışır.

## Docker ile Çalıştırma

```bash
docker compose up --build
```

Docker Compose, `./data` klasörünü konteyner içindeki `/app/data` yoluna volume olarak bağlar. Böylece yüklenen dokümanlar ve JSON depolama kalıcı olur.

## .env.local Yapılandırması

`.env.example` dosyası:

```env
AI_PROVIDER=mock
AI_BASE_URL=
AI_API_KEY=
AI_MODEL=
```

Yerel geliştirme için:

```bash
cp .env.example .env.local
```

Windows PowerShell için:

```powershell
Copy-Item .env.example .env.local
```

## Ücretsiz Mock AI Modu

`AI_PROVIDER=mock` olduğunda veya `AI_API_KEY` boş bırakıldığında dış API çağrısı yapılmaz. Uygulama yine çalışır ve getirilen doküman parçalarına dayalı yapılandırılmış Türkçe cevap üretir.

## Opsiyonel Gerçek LLM Modu

OpenAI uyumlu bir sağlayıcı için:

```env
AI_PROVIDER=openai-compatible
AI_BASE_URL=https://api.example.com/v1
AI_API_KEY=buraya_sadece_sunucuda_kullanilacak_anahtar
AI_MODEL=secili-model
```

Bu yapı DeepSeek, OpenRouter, Qwen uyumlu uçlar veya şirket içi OpenAI uyumlu API'ler için kullanılabilir. `AI_BASE_URL` değeri `/chat/completions` yolunu içermiyorsa uygulama bunu otomatik ekler.

## API Key Güvenliği

- API anahtarı yalnızca ortam değişkenlerinden okunur.
- Anahtar frontend koduna gömülmez.
- Anahtar API cevaplarında dönülmez.
- `.env.local` dosyası git dışında bırakılmıştır.

## Desteklenen Dosya Formatları

- TXT: destekleniyor.
- MD: destekleniyor.
- DOCX: temel metin çıkarma destekleniyor.
- PDF: demo kapsamında sınırlı destek; TXT/MD/DOCX önerilir.

## Hazır Analizler

Arayüzde dört hızlı analiz aksiyonu vardır:

- Dokümanları Özetle
- Riskli Hükümleri Bul
- Son Tarih ve Yükümlülükleri Çıkar
- Fesih Şartlarını İncele

Bu butonlar ilgili Türkçe promptu doğrudan chat akışına gönderir. Cevap paneli AI sağlayıcısını, işlem süresini, getirilen kaynak sayısını ve açılabilir kaynak parçalarını gösterir.

## Çoklu Doküman Sorgulama

LexAssist Lite varsayılan olarak tüm indekslenmiş dokümanlarda arama yapar. Bir avukat aynı dosyaya ait kira sözleşmesi, hizmet sözleşmesi, dava özeti veya ek protokol gibi birden fazla doküman yüklediğinde soru tüm doküman havuzunda değerlendirilir.

Kullanıcı isterse **Sorgu Kapsamı** bölümünden **Seçili dokümanlar** moduna geçerek aramayı yalnızca işaretlediği dokümanlarla sınırlayabilir. Bu özellik, aynı uygulamada farklı dava dosyalarına veya farklı müvekkil konularına ait dokümanlar birlikte durduğunda kullanışlıdır.

Manuel sorular ve **Hazır Analizler** butonları aynı sorgu kapsamını kullanır. **Tüm dokümanlar** modu tam yerel indekste arama yapar; **Seçili dokümanlar** modu yalnızca seçilen doküman parçalarını tarar. Hazır analizlerde bir dokümanın tüm kaynakları domine etmesini azaltmak için basit kaynak çeşitliliği uygulanır.

Örnek çoklu doküman soruları:

- Tüm dokümanlarda geçen fesih şartlarını karşılaştır.
- Bu dosyadaki ödeme yükümlülüklerini ve gecikme cezalarını çıkar.
- Birden fazla dokümanda geçen bildirim süreleri tutarlı mı?
- Seçili dokümanlara göre avukatın dikkat etmesi gereken riskler nelerdir?

## Sorgu Kapsamı

- **Tüm dokümanlar**: Seçim kutuları dikkate alınmaz, tüm yerel indeks taranır.
- **Seçili dokümanlar**: Yalnızca işaretlenen dokümanların parçaları aranır.
- Seçili doküman modu açıkken hiçbir doküman işaretlenmemişse kullanıcı Türkçe uyarı görür.
- Manuel sorular ve hazır analiz butonları aynı kapsam sözleşmesini kullanır.

## AI İşlem Kayıtları ve İzlenebilirlik

Son AI işlemleri panelinde soru veya hazır analiz başlığı, sağlayıcı, sorgu kapsamı, getirilen parça sayısı, benzersiz kaynak doküman sayısı, işlem süresi ve kısa cevap önizlemesi gösterilir. Kayıtlar `data/ai-logs.json` dosyasında tutulur ve GitHub teslimi için runtime veri kabul edilerek `.gitignore` kapsamına alınır.

## Reset ve Seed Komutları

Temiz demo durumuna dönmek için:

```bash
npm run reset-demo
```

Bu komut `documents.json`, `chunks.json` ve `ai-logs.json` dosyalarını boşaltır; `data/uploads` içeriğini `.gitkeep` hariç temizler.

Örnek demo dokümanlarını terminalden yüklemek için:

```bash
npm run seed
```

Arayüzdeki **Örnek Dokümanları Yükle** butonu da aynı güvenli örnek dokümanları yerel indekse aktarır.

## API Rotaları

- `POST /api/documents/upload`: doküman yükler, metni parçalara ayırır ve yerel indekse ekler.
- `POST /api/documents/seed`: örnek dokümanları yerel indekse aktarır.
- `GET /api/documents`: yüklenen dokümanları listeler.
- `POST /api/chat`: soru alır, isteğe bağlı `documentIds` kapsam filtresi uygular, ilgili parçaları getirir ve kaynaklı cevap üretir.
- `GET /api/provider-status`: aktif AI sağlayıcı modunu API key değerini göstermeden güvenli biçimde döndürür.
- `GET /api/logs`: son AI işlem kayıtlarını döndürür.

## Sorun Giderme

- Port 3000 doluysa Windows PowerShell içinde ilgili süreci bulun ve kapatın: `netstat -ano | findstr :3000`, ardından `taskkill /PID <PID> /F`.
- `.env.local` yoksa sistem Mock AI modu ile çalışır.
- Üstteki aktif mod bilgisi sunucu tarafındaki `.env.local` yapılandırmasına göre gösterilir. `.env.local` değiştirildikten sonra `npm run dev` yeniden başlatılmalıdır. API anahtarı istemciye gönderilmez.
- API key zorunlu değildir.
- `/data` klasörü, JSON dosyaları ve `/data/uploads` klasörü otomatik oluşturulur.
- PDF metni çıkarılamazsa dosya taranmış/görsel tabanlı olabilir; TXT, MD veya DOCX formatı deneyin.

## Bilinçli Sınırlılıklar

- Kimlik doğrulama yoktur.
- PostgreSQL, pgvector, Redis veya harici arama servisi yoktur.
- OCR kapsam dışıdır.
- PDF desteği bu MVP'de sınırlıdır; uygulama kontrollü Türkçe hata mesajı gösterir.
- Cevaplar hukuki görüş yerine geçmez.
- Yerel arama basit anahtar kelime örtüşmesiyle çalışır.

## Yol Haritası

- OCR ve taranmış PDF desteği
- Daha iyi Türkçe arama skorlama
- Doküman silme ve yeniden indeksleme
- Kullanıcı bazlı yetkilendirme
- Test kapsamını genişletme
- Üretim ortamı için gözlemleme ve hata izleme

## Doğrulama

```bash
npm run lint
npm run build
```

GitHub Actions CI aynı kontrolleri çalıştıracak şekilde eklenmiştir.
