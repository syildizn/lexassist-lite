# Prompt Tasarımı

Bu projede prompt tasarımının hedefi, cevapların yalnızca getirilen doküman parçalarına dayanması ve her önemli iddianın kaynakla bağlanmasıdır.

## OpenAI Uyumlu Sağlayıcı Sistem Mesajı

Gerçek sağlayıcı kullanıldığında sistem mesajı şu ilkelere göre kurulur:

- Asistan LexAssist Lite adlı hukuk doküman asistanıdır.
- Cevap Türkçe olmalıdır.
- Yalnızca verilen kaynak metinlere dayanmalıdır.
- Kaynaklarda olmayan bilgi uydurulmamalıdır.
- Kısa değerlendirme, dayanaklar ve sınırlılık notu içermelidir.
- Her önemli iddia `[Doküman Adı / Chunk #]` biçiminde kaynak göstermelidir.

## Kullanıcı Mesajı Şablonu

Kullanıcı sorusu ve getirilen kaynak parçalar tek mesajda birleştirilir:

```text
Soru:
{kullanıcı sorusu}

Kaynak metinler:
[Doküman Adı / Chunk #1]
{parça metni}
```

## Hazır Analiz Promptları

Dokümanları Özetle:

```text
Yüklenen dokümanları avukat bakış açısıyla kısa ve maddeli şekilde özetler misin? Önemli tarafları, yükümlülükleri ve kritik hükümleri kaynaklarıyla belirt.
```

Riskli Hükümleri Bul:

```text
Yüklenen dokümanlarda avukat açısından dikkat edilmesi gereken riskli, belirsiz veya taraflardan biri aleyhine sonuç doğurabilecek hükümler var mı? Her bulguyu önem derecesi ve kaynak bilgisiyle açıkla.
```

Son Tarih ve Yükümlülükleri Çıkar:

```text
Yüklenen dokümanlarda geçen tarihleri, bildirim sürelerini, ödeme yükümlülüklerini, cezai şartları ve tarafların yerine getirmesi gereken işleri maddeler halinde çıkar. Her maddeye kaynak ekle.
```

Fesih Şartlarını İncele:

```text
Yüklenen dokümanlarda fesih şartları, bildirim süreleri ve fesih halinde doğacak sonuçlar nasıl düzenlenmiş? Kaynak göstererek açıkla.
```

## Mock AI Sağlayıcısı

Mock AI sağlayıcısı LLM çağrısı yapmaz. Soru ile getirilen parçalar arasındaki terim örtüşmesini kullanır, en ilgili cümleleri seçer ve yapılandırılmış Türkçe cevap üretir. Bağlam yetersizse bunu açıkça belirtir.

## Kaynak Sözleşmesi

Cevaplarda kaynak gösterimi bilinçli olarak sabit tutuldu:

```text
[Doküman Adı / Chunk #2]
```

Bu biçim, arayüzdeki kaynak listesi ve AI işlem kayıtlarıyla izlenebilirlik sağlar.
