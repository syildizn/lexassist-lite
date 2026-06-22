# Sınırlılıklar

Bu proje bilinçli olarak dar kapsamlı tutuldu.

## Teknik Sınırlılıklar

- TXT ve MD dosyaları desteklenir.
- DOCX için temel metin çıkarma denenir; karmaşık biçimlendirme, tablo ve gömülü görseller garanti edilmez.
- PDF dosyaları seçilebilir; ancak bu MVP'de PDF metin çıkarma sınırlıdır ve kontrollü Türkçe hata mesajı gösterilir.
- OCR yoktur.
- Yerel JSON depolama eşzamanlı yazma yarışlarını çözmez.
- Arama semantik değil, anahtar kelime örtüşmesine dayalıdır.
- Doküman silme veya yeniden indeksleme henüz yoktur.

## Ürün Sınırlılıkları

- Kimlik doğrulama yoktur.
- Kullanıcı ve rol yönetimi yoktur.
- UYAP, takvim, e-posta ve dava takip entegrasyonları yoktur.
- Cevaplar hukuki görüş ya da avukat denetimi yerine geçmez.

## Güvenlik Sınırlılıkları

Uygulama demo ve case amaçlıdır. Gerçek müvekkil verileriyle kullanılmadan önce kimlik doğrulama, yetkilendirme, şifreleme, denetim kayıtları ve veri saklama politikaları eklenmelidir.
