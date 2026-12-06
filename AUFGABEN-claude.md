# AUFGABEN — Claude için devir notu

Bu dosya, Claude Code oturumunda devralınacak işleri tutar. Sohbet geçmişi
yok sayılarak yazıldı: buradaki her iş, hiçbir önceki konuşmayı bilmeyen bir
oturumun tek başına yapabileceği kadar ayrıntılı olmalı. Yeni iş eklerken
aynı disiplini koru.

Kullanıcıyla iletişim Türkçe, kod ve arayüz Almanca (bkz. `CLAUDE.md`).

---

## ★ Tagesfaden  ·  02.12.2026  ·  CANLI (önizleme)  ·  öncelik: sonraki adımlar

**Karar (ilho):** Üyenin her gün kullanacağı ürün. "Heute" sayfasında Gefühlskompass
satırının hemen altında "Tagesfaden — was war heute?" satırı. Kod: `app/src/Tagesfaden.jsx`,
durum `prefs.tagesfaden` içinde (`eintraege`, `privat`, `schwester`).

**Yapıldı:**
- Akşam girişi → ilho iki cümleyle yansıtır, bir soru, tema kelimesi, yarın için "Faden" (JSON, `askLuma`).
- **Privat-Modus** (düğmenin altında şalter): giriş KI'ye gitmez, Themen-Schwester için sayılmaz.
- **Themen-Schwester** yalnız onay ekranından sonra (kutu işaretlenmeden düğme kapalı). KI'ye
  yalnız tema kelimeleri gider, metin gitmez.
- Eşleşme şimdilik **iki KI ajanı** (Mira = üye adına, Lene = uydurma örnek üye) arasında dört
  ayrı çağrı; sonra üye Lene ile yazabilir. Her yerde "KI-Vorschau" etiketi var — kaldırma:
  kimse KI'yi gerçek bir kadın sanmamalı.
- Kırmızı sinyalde (`screenSafety`) KI çağrısı yapılmaz, yardım numaraları açılır.

**AÇIK:**
1. Gerçek üye–üye eşleşmesi: yeni tablo (`faden_themen`, `faden_paare`) + RLS + onay kaydı;
   hukuki kontrol (DSGVO, hassas veri) önce.
2. Pazar "Wochenbrief" ve izinle Coachin özeti.
3. Sesli giriş (Voice Journal'daki tanıma ile).
4. Lichtpunkte'yi ekran süresine değil gerçek temasa bağla.

## ★ Lichtpunkte & Challenges  ·  24.11.2026  ·  DEVAM EDİYOR

**Tek kaynak:** `challenge-punkte-system/` klasörü (README'den başla).
Kararlar ve açık sorular: `challenge-punkte-system/10-entscheidungen.md`.
İlk taslak Claude Docs'ta (https://claude.ai/artifact/G1eMpH4nrjvEbWbxiWd6MV).
Ad "Lichtpunkte" kalır, konseptteki sistem uygulanır (ilho, 24.11.2026).

**Adım 1 — Datenschicht (dal `claude/lichtpunkte-datenschicht`, PR açık):**
- `backend/supabase/migrations/20261124_lichtpunkte.sql`: `punkte_log`
  (FK artık `auth.users`, yalnız okuma politikası — eski politika kendine puan
  yazmaya izin veriyordu), `punkte_regeln` (`_tageslimit` 100, `_standard_max` 20,
  `_uebernahme_max` 1000), RPC'ler `punkte_vergeben`, `punkte_einloesen`,
  `punkte_uebernehmen`, `punkte_stand`. Lokal Postgres 16'da test edildi.
- `supabase.js`: `punkteVergeben`, `punkteEinloesen`, `punkteUebernehmen`
  (backend/migration yoksa `null` → uygulama lokal hesaplar).
- `App.jsx`: `addPunkte` sunucuya yazar; rastgele bonus kaldırıldı; ilk
  girişte eski stand bir kez sunucuya aktarılır; Einlösen sunucuda kontrol edilir.
- **Migration Supabase'de henüz çalıştırılmadı** — ilho onayıyla çalıştır.
  Aynı gün `challenge-punkte-system/02-punkte-regeln.md` içindeki SQL'i de
  çalıştır; yoksa 20'den büyük puanlar (Ziel erreicht 50 vb.) 20'ye düşer.

**Sıradaki adımlar (konsept, bölüm "Uygulamaya kurulum"):**
2. Gerçek seri hesabı + Pause-Tag, seviyeler (Samen → Wald), başlangıç 120 puan
   kararı (ilho'ya sor), aksiyon başına `punkte_regeln` değerleri.
3. `challenges` + `challenge_teilnahmen`, üye ekranı, Admin'den smile2go challenge'ı.
4. Koç paneli: Gold koç challenge'ı, Admin onayı.
5. Mağaza: kupon kodu, `angebote.punkte_akzeptiert` / `max_rabatt_prozent`.

---

## ★ Coach-Codes & Coach-Menü  ·  12.11.2026  ·  DEVAM EDİYOR  ·  öncelik: ilk

**Karar (ilho):** Koçlar ayrı uygulama değil, aynı uygulamayı kullanır. Kayıtta
"Ich bin Coachin" + smile2go'nun verdiği **kod** → menüde/profilde ek seçenekler
açılır (sosyal medya, klientin analizi …), Community sayfasında da. Kodlar
bizim sistemden (Admin) çıkar, kim/ne zaman kullandı takip edilir. Koç kodu
ayrı dosyalarda tutulsun (`app/src/coach/`), ileride ayrı koç uygulaması
yapılabilsin. Shop: uygulamada (Lichtpunkte ile) ve Community'de ayrı sayfa.
Uygulama zorlanırsa bir düğmeyle Community platformuna geçilsin.

**Yapıldı (main'de, canlı):**
- PR #2 — `backend/supabase/migrations/20261112_coach_codes.sql`: `coach_codes`
  tablosu, `coach_code_pruefen`, `coach_code_einloesen`, `admin_coach_code_*`,
  `coaches` üzerinde trigger (ist_coach yalnız kodla). Lokal Postgres'te test edildi.
- Kayıt formunda kod alanı, Profil'de kod alanı, `#coach` paneli yalnız koçlara,
  Admin'de "🔑 Coach-Codes" sekmesi.
- PR #3 — Geçiş: migration Supabase'de yokken sabit kod **C-02** kabul edilir
  (`supabase.js` → `FESTER_COACH_CODE`). Migration çalışınca otomatik sunucu kontrolü.

**AÇIK — sıradaki adımlar:**
1. **Migration Supabase'de çalıştırılmadı** (oturumda Supabase bağlantısı yoktu).
   SQL Editor'da `20261112_coach_codes.sql` çalıştır, test kodu ekle:
   `INSERT INTO coach_codes (code, notiz) VALUES ('C-02','Test ilho') ON CONFLICT DO NOTHING;`
   Sonra `FESTER_COACH_CODE` geçişini `supabase.js`'ten kaldır.
2. ilho'nun testi: ilhamsavran@web.de ile giriş → Profil → "Als Coachin arbeiten"
   → C-02 → "Zum Coach-Bereich" görünmeli. (17:20'de ilk deneme eski sürümle
   başarısız oldu; düzeltme sonra yayına çıktı — sonucu ilho'ya sor.)
3. **Koç menüsü:** koçta ek menü/profil seçenekleri; "Mehr" içindeki dağınık koç
   araçları (Werkstatt, Recherche, SessionIntelligenz, SessionArchiv, StimmProfil,
   CoachTwinInterview, CoachDashboard, Office) tek yerde. Yeni kod `app/src/coach/`.
   Önce tasarım önizlemesi göster, ilho onaylasın.
4. Community'de koç seçenekleri.
5. Shop: uygulamada Lichtpunkte ile, Community'de ayrı sayfa.
6. Community platformuna geçiş düğmesi.

Çalışma kuralı: `claude/*` dalı → PR → ilho onaylayınca merge (Vercel otomatik yayınlar).

---

## 0. Bu dalı `main`'e al  ·  BEKLİYOR  ·  öncelik: ilk

Dal: `claude/ajanlar-ve-proje-haritasi` (GitHub'a push edilmiş).
İçeriği: 230 ajan + `CLAUDE.md` + `AUFGABEN-claude.md` + `App.jsx.bak`
temizliği + `go` düzeltmesi. `App.jsx`'e dokunan kısmı sadece 2 satır.

Mac'te:

```bash
cd ~/Downloads/smile2go-projekt
git fetch origin claude/ajanlar-ve-proje-haritasi
git merge origin/claude/ajanlar-ve-proje-haritasi
ls .claude/agents | wc -l     # 230 yazmalı
```

Sonra `main`'e push. **Bu iş bitene kadar ajanlar ve `CLAUDE.md` hiçbir
oturumda yüklenmiyor** — birinci öncelik bu.

> Neden önemli: ajanlar Eylül 2026'da kuruldu ama birleştirilmedi. Araya
> giren 7 haftada `main`'e 37 commit atıldı, **37'si de Claude ile** — yani
> onlarca oturum ajansız ve proje haritasız koştu. Kurulum yapılıp rafta
> kalmasın.

---

## 1. App.jsx'i modüllere böl  ·  BEKLİYOR  ·  öncelik: yüksek

### Neden

`app/src/App.jsx` ~11.400 satır, 692 KB, 232 üst düzey tanım. Tamamını
okumak ~200.000 token. Bu dosyaya her dokunuşta (okuma, arama, düzenleme
doğrulaması) o maliyet ödeniyor; projede token'ın gittiği birinci yer burası.
Ayrıca tek dosyada 232 tanım, hangi bileşenin neye bağlı olduğunu görünmez
kılıyor.

### Durum — eski dalı BİRLEŞTİRME

Bu iş Eylül 2026'da bir kez yapıldı ve doğrulandı: dal
`claude/agency-agents-setup-ezcxn3`, commit `7ac48c7` — 9.572 satır → 525
satır + 23 modül, davranış birebir aynı. Ama `main`'e alınmadı; `main` o
sırada aynı dosyaya 30 commit daha attı ve iş bayatladı.

**O dalı birleştirmeye çalışma.** Git "başarılı" bir birleşim üretir ama
sonuç bozuk olur: `main`'in yeni bileşenleri (`Gemeinschaft`,
`CoachWerkstatt`, `Recherche`, `SessionArchiv`, karanlık ton…) `App.jsx`'te
kalırken aynı kodun kopyaları `screens/` altında durur. İş güncel `main`
üzerinde sıfırdan yapılacak; eski dal yalnızca referans olarak değerli.

### Yöntem — elle kesme YOK

Bu ölçekte elle kesmek güvenilmez. Kod AST'den span olarak alınıp aynen
taşınır, import'lar scope analiziyle hesaplanır. `@babel/parser` ve
`@babel/traverse` zaten `app/node_modules/` içinde (vite'ın react eklentisi
getiriyor), ek kurulum gerekmez.

**Adım 1 — bağımlılık grafiğini çıkar.** Regex kullanma: `Heute`,
`Dankbarkeit`, `Gemeinschaft` gibi bileşen adları aynı zamanda Almanca
arayüz metni olarak geçiyor; regex ikisini ayırt edemez, grafik yanlış çıkar
(bu hata bir kez yapıldı, in-degree sayıları şişti). Doğrusu: Babel ile
`Program` scope'unun `bindings`'ini al, her binding'in `referencePaths`'ini
hangi tanımın span'ına düştüğüne göre eşle. Bu yöntem gölgelemeyi (shadowing)
de doğru çözer, string ve JSXText içindeki kelimeleri saymaz.

**Adım 2 — modül planı kur.** Eylül'deki tablo şöyleydi, güncel kodda
doğrula: paylaşılan çekirdek çok küçük — `C`, `Card`, `Eyebrow`, `H`, `Btn`
50-80 yerde; geri kalan ekranlar birbirinden bağımsız. Katmanlama:

```
ui/tema.js        C (renk paleti)
ui/basis.jsx      Card Btn H Eyebrow Mikro TeilenBtn Hoerknopf Hoerspur
                  QRCode Absatz RechtSeite LogoMark NavIcon Dunkel
lib/zeit.js       dayIndex kalenderwoche mondphase wochenNummer
                  useSekundenTakt montagVon ...
lib/ki.js         askLuma + sistem promptları
                  (ILHO_SYSTEM ilho.js'te KALIR — oraya taşıma)
lib/wetter.js     open-meteo, wmoIcon
lib/farben.js     marka renk matematiği (yalnız Office kullanıyor)
daten/inhalte.js  MOTIVATION SPRUECHE AFFIRMATIONEN KURSE TRACKS BADGES
screens/*.jsx     ekran başına bir dosya
App.jsx           ROOTS TITLES IlhoApp (state ve yönlendirme)
```

Plan doğrulaması: her tanım **tam olarak bir** modüle atanmalı. Script
atanmayan veya çift atanan varsa durdurmalı.

**Adım 3 — üret.** Her tanım için `[leadingComments[0].start, node.end]`
aralığını kaynaktan aynen kes (yorumlar tanımla birlikte taşınsın), hedef
dosyaya sırayı koruyarak yaz, `export ` öneki ekle. Import'lar iki kaynaktan:
(a) orijinal `import` ifadelerinin binding'leri — hangi modülde
kullanılıyorsa oraya, yol derinliğe göre düzeltilerek (`./media` →
`../media`); (b) modüller arası tanım referansları.
**Kapsama kontrolü zorunlu:** her karakter tam bir span'a düşüyor mu,
boşluk dışında kapsanmayan kod var mı — varsa üretimi durdur.

**Adım 4 — döngü yok.** Bağımlılık tek yönlü olmalı: `screens → lib/ui/daten`.
Eylül'deki grafikte döngü yoktu; `main`'in yeni bileşenlerinde çıkabilir,
kontrol et.

### Doğrulama zinciri — dördü de geçmeden commit etme

1. **Build.** `cd app && npm run build` yeşil. Bundle boyutu bölme
   öncesiyle neredeyse aynı olmalı (Eylül'de 1.356,15 → 1.356,16 kB, 10
   bayt). Büyük sapma kod kaybettiğini veya çoğalttığını gösterir.
2. **Tanımsız referans taraması.** Bu adımı atlama — en kritik olan bu:
   eksik bir import'u esbuild global sanar, **derleme geçer**, uygulama
   çalışırken patlar. Her dosyayı Babel ile ayrıştır,
   `ReferencedIdentifier`'larda `scope.hasBinding(n, true)` false olanları
   listele; gerçek JS global'lerini (`window`, `Math`, `isFinite`, `fetch`,
   `localStorage`, …) ve küçük harfli JSX etiketlerini ayıkla. Bölme
   **sıfır** yeni tanımsız referans üretmeli. (Bölmeden önce bir kez koş,
   referans listesini al; sonra karşılaştır.)
3. **Önce/sonra A/B.** Orijinali ayrı worktree'ye al
   (`git worktree add <dizin> origin/main`), `node_modules`'ü symlink'le,
   iki ayrı portta `vite preview` ile servis et, Playwright ile üç yüzeyi
   (üye / `#coach` / `#admin`) karşılaştır: DOM düğüm sayısı ve sayfa metni
   **birebir aynı**, JS hata sayısı aynı olmalı. Chromium kurulu;
   `find /opt/pw-browsers -name chrome -type f` ile bul (sürüm klasörü
   değişiyor, yolu sabit yazma). `playwright` paketini projeye değil, geçici
   bir dizine kur — `package.json`'u kirletme.
4. **Sayım.** Tanım sayısı korunmuş mu, çift tanım var mı.

### Kurallar

- **Davranış nötr.** Bu iş kodu *taşır*, değiştirmez. Yolda bulduğun hatayı
  aynı commit'te düzeltme — ayrı commit, ayrı doğrulama.
- Bulduğun hataları bu dosyanın "Bulunan ama düzeltilmeyen" bölümüne yaz ve
  kullanıcıya söyle.
- **Uygulama canlıda** (`yedek-canli-2026-10-09` dalı var). Böyle bir
  refactor'ü kullanıcıya zamanlamasını sormadan `main`'e gönderme.
- İş büyük: tek oturumda bitmezse modülleri parça parça commit et, her
  parçada doğrulama zincirini koştur.

---

## 2. Token hijyeni — sürekli  ·  öncelik: düşük

Projede token'ın gittiği yerler, ölçülmüş hâliyle:

| Kaynak | Maliyet | Not |
|---|---|---|
| `App.jsx` tam okuma | ~200.000 token | İş 1 bunu çözüyor |
| 230 ajan açıklaması | ~14.700 token / oturum | Her oturumun sistem promptunda |
| `App.jsx.bak` | ~90.000 token | Çözüldü, silindi |

Ajan açıklamaları ajan başına ~55 token. Bölüm silmek beklendiği kadar
kazandırmıyor (49 ajan çıkarmak ~2.600 token kazandırdı). Azaltmak
gerekirse büyük bölümleri (`specialized` 59, `marketing` 36) hedefle;
yöntem `.claude/AGENTS-KURULUM.md` içinde.

`.gitignore`'da `*.bak` var — yeni yedek dosyası depoya girmesin.

---

## Bulunan ama düzeltilmeyen

(Şu an boş. Refactor sırasında rastlanan hatalar buraya yazılır,
düzeltilmeden — ayrı commit konusu.)

---

## Biten işler

- **`CoachDashboard`'daki `go` hatası** — 2026-11 düzeltildi. `go` prop
  olarak hiç geçilmiyordu; `disabled={!go}` yüzünden Frühwarnung düğmeleri
  kalıcı pasifti, `{go && …}` yüzünden ipucu metni ve `›` oku da
  görünmüyordu — yani "uyarıya tıklayınca eksiğin olduğu yere git"
  özelliği hiç çalışmamıştı. `IlhoApp` zaten `go`'ya sahipti, sadece
  bileşene geçirildi. Bileşen izole edilip Playwright ile iki durum yan yana
  doğrulandı. **Not:** `Fortschritt` aynı deseni doğru kullanıyor (`go`'yu
  alıyor) — oraya dokunmaya gerek yok.
- **Agency Agents kurulumu** — 230 ajan `.claude/agents/` altında, proje
  seviyesinde (kaynak: github.com/msitarzewski/agency-agents, MIT).
  Ayrıntı ve güncelleme komutu: `.claude/AGENTS-KURULUM.md`.
- **`App.jsx.bak` temizliği** — 364 KB ölü kod depodan çıkarıldı, her
  aramada iki sürüm karışıyordu. `*.bak` artık yoksayılıyor.
- **`CLAUDE.md`** — proje haritası. Kodu okuyarak çıkarıldı, tahminle değil.
  `App.jsx` büyüdükçe bölge listesi kayar; büyük değişiklikten sonra
  tazelenmeli.
