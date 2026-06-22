# Maliyet Analizi

LexAssist Lite düşük maliyetli bir case MVP olarak tasarlandı.

## Varsayılan Maliyet

Varsayılan yerel deneme sağlayıcısı dış API çağrısı yapmaz. Bu modda LLM maliyeti yoktur. Geliştirici yalnızca kendi makinesindeki çalışma maliyetini üstlenir.

## Gerçek LLM Maliyeti

`AI_PROVIDER=openai-compatible` ve `AI_API_KEY` verildiğinde maliyet kullanılan sağlayıcının token fiyatlarına bağlıdır. Uygulama yalnızca en ilgili 5 parçayı göndererek bağlamı sınırlı tutar.

## Altyapı Maliyeti

Harici veritabanı, Redis veya vektör arama servisi kullanılmadığı için ek altyapı maliyeti yoktur. Docker ile tek container olarak çalıştırılabilir.

## Maliyet Kontrolü İçin Öneriler

- Parça sayısını sınırlı tutmak.
- Çok uzun dokümanlarda daha iyi ön eleme yapmak.
- Ücretli sağlayıcıda düşük maliyetli model seçmek.
- Gereksiz tekrar sorguları azaltmak için ileride cevap önbelleği eklemek.
