# Mimari

LexAssist Lite tek bir Next.js uygulaması olarak tasarlandı. Amaç, kısa sürede kurulabilen ve yerelde çalışabilen RAG benzeri bir akışı göstermektir.

## Ana Bileşenler

- `app/page.tsx`: Türkçe kontrol panelini sunucu tarafında ilk verilerle açar.
- `components/Dashboard.tsx`: doküman yükleme, örnek doküman aktarma, sorgu kapsamı seçimi, hazır analizler, soru sorma ve sonuç panelleri.
- `app/api/documents/upload`: doküman yükleme ve parçalama.
- `app/api/documents/seed`: örnek dokümanları yerel indekse aktarma.
- `app/api/documents`: doküman listesi.
- `app/api/chat`: soru, arama ve cevap üretimi.
- `app/api/logs`: son AI işlem kayıtları.
- `lib/storage.ts`: yerel JSON dosya depolama.
- `lib/document-ingestion.ts`: TXT, MD ve DOCX metni çıkarma, PDF için kontrollü sınırlılık mesajı, kaydetme ve indeksleme.
- `lib/text-processing.ts`: metin temizleme ve parçalara ayırma.
- `lib/retrieval.ts`: basit yerel arama, hızlı analiz sorgu genişletmesi ve kaynak çeşitliliği.
- `lib/ai/providers.ts`: Mock AI sağlayıcısı ve OpenAI uyumlu sağlayıcı.

## Veri Akışı

1. Kullanıcı TXT, MD veya DOCX dosyası yükler ya da örnek dokümanları aktarır.
2. API dosyayı `data/uploads` altına kaydeder.
3. Metin çıkarılır ve yaklaşık 800-1200 karakterlik parçalara ayrılır.
4. Doküman bilgisi `data/documents.json` dosyasına yazılır.
5. Parçalar `data/chunks.json` dosyasına yazılır.
6. Kullanıcı soru sorar veya hazır analiz butonlarından birini kullanır.
7. Varsayılan olarak tüm dokümanlar aranır; kullanıcı seçili doküman kapsamı verdiyse yalnızca bu dokümanların parçaları skorlanır.
8. Yerel arama ilgili parçaları skorlar; hızlı analizlerde daha geniş limit ve belge başına basit çeşitlilik uygulanır.
9. AI sağlayıcı bu parçalarla Türkçe ve kaynaklı cevap üretir.
10. İşlem kapsam bilgisiyle birlikte `data/ai-logs.json` dosyasına kaydedilir.

## Sorgu Kapsamı

`POST /api/chat` isteği opsiyonel `documentIds` alanı alır. Bu alan gönderilmezse veya boşsa sistem tüm indekslenmiş dokümanları arar. Dolu gönderildiğinde yalnızca listedeki dokümanlara ait chunk kayıtları retrieval aşamasına girer. Manuel sorular ve hazır analizler aynı kapsam sözleşmesini kullanır. AI log kayıtlarında kapsam türü, seçili doküman sayısı, getirilen parça sayısı, benzersiz kaynak doküman sayısı ve kaynak doküman adları tutulur.

## Dosya Formatları

TXT ve MD dosyaları doğrudan metin olarak okunur. DOCX dosyaları için `mammoth` ile temel metin çıkarma denenir. PDF dosyaları seçilebilir; ancak bu MVP'de PDF metin çıkarma sınırlıdır ve kontrollü Türkçe hata mesajı gösterilir.

## Depolama Yaklaşımı

Harici veritabanı kullanılmadı. Bu karar, case kapsamını hızlı ve düşük maliyetli tutmak için verildi. Yerel JSON depolama üretim seviyesi eşzamanlılık sağlamaz; ancak MVP demosu için şeffaf ve taşınabilirdir.

## AI Sağlayıcı Seçimi

Varsayılan davranış güvenlidir: `AI_PROVIDER=mock` ise veya `AI_API_KEY` boşsa dış çağrı yapılmaz. Yalnızca `AI_PROVIDER=openai-compatible` ve dolu `AI_API_KEY` birlikte olduğunda sunucu tarafında gerçek sağlayıcıya istek atılır.

## Güvenlik Sınırları

API anahtarı sadece sunucu ortam değişkenlerinden okunur. Frontend hiçbir zaman anahtarı görmez. Bu uygulamada kimlik doğrulama olmadığı için gerçek müşteri dokümanlarıyla kullanılmamalıdır.
