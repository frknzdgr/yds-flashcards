# YDS Kelime Kartları

## Dizin ağacı
    yds/
    ├─ .github/workflows/deploy.yml   GitHub Pages yayını
    ├─ public/                        uygulama ikonları
    ├─ src/
    │  ├─ main.tsx, index.css
    │  ├─ App.tsx        ana ekran
    │  ├─ Study.tsx      çalışma ekranı
    │  ├─ Forms.tsx      kart ekleme, içe aktarma, giriş
    │  ├─ data.ts        veri modeli, tekrar aralıkları
    │  └─ useStore.ts    localStorage + Supabase eşitleme
    ├─ index.html, vite.config.ts, tsconfig.json
    ├─ tailwind.config.js, postcss.config.js, package.json
    ├─ supabase.sql, .env.example, .gitignore

## 1. Yerelde çalıştırma (Node 20+)
    npm install
    npm run dev
Env değişkeni olmadan localStorage ile çalışır.

## 2. Supabase
1. supabase.com > New project (Free). Veritabanı şifresini saklayın.
2. SQL Editor > New query > supabase.sql içeriğini yapıştırın > Run.
3. Project Settings > API (API Keys) bölümünden Project URL ile anon / publishable anahtarı kopyalayın.
   service_role / secret anahtarını ASLA uygulamaya koymayın.
4. .env.example dosyasını .env adıyla kopyalayıp iki değeri doldurun; `npm run dev` yeniden başlatın.
5. Authentication > URL Configuration > Site URL: yayın adresiniz (onay e-postası buraya döner).
6. Uygulamada sağ üstteki "Giriş yapılmadı" > Hesap oluştur. Diğer cihazda aynı hesapla giriş yapın.
7. Hesabınızı açtıktan sonra Authentication ayarlarından yeni kayıtları kapatabilirsiniz.

## 3A. Vercel ile yayın
1. Projeyi GitHub'a yükleyin (aşağıdaki komutlar).
2. vercel.com > Add New > Project > depoyu seçin (Framework: Vite).
3. Environment Variables: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY > Deploy.

## 3B. GitHub Pages ile yayın
1. Boş bir depo açın, proje klasöründe:

       git init -b main
       git add .
       git commit -m "ilk sürüm"
       git remote add origin https://github.com/KULLANICI/DEPO.git
       git push -u origin main

2. Settings > Secrets and variables > Actions: iki VITE_ değişkenini secret olarak ekleyin.
3. Settings > Pages > Source: GitHub Actions.
4. Actions > Deploy > Run workflow. Adres: https://KULLANICI.github.io/DEPO/
(Ücretsiz planda Pages için depo herkese açık olmalıdır.)

## 4. Telefona kurma
- iPhone: Safari'de adresi açın > Paylaş > Ana Ekrana Ekle.
- Android: Chrome > menü > Uygulamayı yükle / Ana ekrana ekle.
Kurduktan sonra uygulamanın içinden tekrar giriş yapın.

## Bilinmesi gerekenler
- Aralıklar: Bilemedim 10 dk (oturumda 3 kart sonra), Zorlandım 1 gün (oturumda bir kez daha), Kolay 1, 3, 7, 14, 30, 60 gün (kutuya göre).
- Aynı dosyayı iki kez yüklemek kartları iki kez ekler. Silme ve dışa aktarma yoktur.
- Giriş yapmadan veriler yalnızca o tarayıcıdadır; tarayıcı verisi silinirse kaybolur.
- Yerelden eklenen kartlar ilk girişte otomatik buluta gider.
- Ücretsiz Supabase projeleri yaklaşık 1 hafta kullanılmazsa duraklatılabilir; panelden yeniden başlatın.
