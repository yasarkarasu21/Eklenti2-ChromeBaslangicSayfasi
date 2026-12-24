# Tuval — Kişisel Chrome Başlangıç Alanı

Chrome'un dayattığı standart yeni sekme sayfasını tamamen kaldırıp, **12×8 serbest yerleşimli, minimalist ve %100 tarayıcı odaklı** kişisel bir çalışma alanına dönüştüren Manifest V3 Chrome eklentisi.

## Öne Çıkan Özellikler

- **Serbest 12×8 Tuval & Boyutlandırma:** `Düzenle` (`E`) moduna geçerek her alanı ekranın istediğin yerine sürükle, sağ alt köşesinden istediğin boyuta çek.
- **Çoklu Masaüstü (Çalışma Alanları):** Sol alttan *Ana*, *İş*, *Geliştirme* gibi birden fazla bağımsız sayfa oluştur, çift tıkla adını değiştir, sağ tıkla varsayılan masaüstünü seç.
- **Spotlight Komut Paleti (`Ctrl+K`):** Açık sekmeler, Chrome yer imleri, kısayollar, geçmiş ve eklentiler arasında tek yerden anında ara.
- **Alanlar Arası Sürükle-Bırak & Sıralama:**
  - Açık sekmeleri, geçmişi veya yer imlerini tutup doğrudan **Kısayollar**, **Hızlı Linkler**, **Chrome Yer İmleri** veya **Sekme Makroları** kutularına sürükleyip bırak.
  - Aynı kutu içindeki yer imlerini, kısayolları, linkleri ve makroları sürükle-bırak ile sırala.
- **Kutucuk / Liste Seçimi:** Her kutunun sağ üstünden tek tıkla `Liste` veya `Kutucuk` görünümüne geç.
- **%100 Chrome Odaklı Alanlar:**
  - **Arama Çubuğu** (Google, GitHub, YouTube, Gemini veya doğrudan URL)
  - **Chrome Yer İmleri** (gerçek yer imlerini ara, ekle, düzenle, sil ve sırala)
  - **Kısayol Izgarası** & **Özel Link Grupları**
  - **Sekme Makroları** (tek tıkla birden fazla siteyi aynı anda aç)
  - **Açık Sekmeler** (sekme ara, geç, kapat, kopyaları tek tıkla temizle)
  - **Son Kapatılanlar**, **Son Geçmiş** & **Son İndirilenler**
  - **Chrome Eklentileri** (yüklü eklentileri doğrudan yeni sekmeden aç/kapa)
  - **Gemini Sohbet** (kendi ücretsiz Google AI Studio API anahtarınla, sürüm seçicili doğrudan sohbet)
- **Görünüm & Tema Stüdyosu:** *Obsidian*, *Sıcak Kömür*, *Derin Gece*, *Kağıt (Açık)* temaları; Sans/Mono yazı tipi; özel duvar kağıdı/logo için **Doldur / Sığdır / Tam Oturt / Özel Boyut (%8–%200)**, konum, bulanıklık, karartma ve kart saydamlığı ayarları + JSON yedekleme.

## Kurulum (Geliştirici Modu)

1. Bu depoyu indir veya klonla:
   ```bash
   git clone <repo-url>
   ```
2. Chrome'da `chrome://extensions` adresine git.
3. Sağ üstten **Geliştirici modu (Developer mode)** anahtarını aç.
4. Sol üstten **Paketlenmemiş öğe yükle (Load unpacked)** butonuna tıkla ve bu klasörü seç.
5. Yeni bir sekme (`Ctrl+T`) aç.

## Klavye Kısayolları

| Kısayol | İşlev |
| --- | --- |
| `Ctrl+K` | Hızlı Komut Paleti (Açık sekmeler, yer imleri, geçmiş, eklentiler) |
| `E` | Düzenleme Modunu aç / kapat |
| `Esc` | Açık pencereyi veya düzenleme modunu kapat |

## Gizlilik

Tüm düzenler, kısayollar, temalar ve varsa Gemini API anahtarın yalnızca kendi tarayıcında (`chrome.storage.local`) saklanır; üçüncü parti bir sunucuya veri gönderilmez.

---

Geliştiren: **[Yaşar Karasu](https://www.linkedin.com/in/yasarkarasu)**
