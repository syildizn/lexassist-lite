# AI Destekli Geliştirme Kaydı

Bu doküman, case geliştirme sırasında alınan ürün ve mühendislik kararlarını özetler.

## Kapsam Kararı

İlk hedef üretim seviyesi hukuk otomasyonu değil, çalışan ve değerlendirilebilir bir MVP oldu. Bu nedenle kimlik doğrulama, harici veritabanı, OCR ve entegrasyonlar kapsam dışında bırakıldı.

## RAG Yaklaşımı

Tam vektör veritabanı yerine yerel JSON dosyaları ve basit anahtar kelime skorlama kullanıldı. Bu tercih kurulum maliyetini düşürür, ancak semantik arama kalitesini sınırlar.

## AI Sağlayıcı Kararı

Uygulamanın API anahtarı olmadan çalışması önemliydi. Bu nedenle yerel deneme sağlayıcısı varsayılan yapıldı. Gerçek LLM sağlayıcıları için OpenAI uyumlu arayüz tasarlandı.

## İzlenebilirlik

Her soru, kullanılan kaynaklar, sağlayıcı, model, gecikme ve sınırlı bağlam bilgisi `data/ai-logs.json` dosyasına kaydedilir. Bu kayıtlar hem arayüzde hem de dosya seviyesinde incelenebilir.

## Bilinen Riskler

Yerel JSON depolama eşzamanlı çok kullanıcılı senaryolar için uygun değildir. Basit arama, hukuki metinlerde bağlamı her zaman doğru yakalayamayabilir. Cevaplar hukuki görüş olarak kullanılmamalıdır.
