# Görev Takip Uygulaması

Node.js, Express ve MySQL kullanılarak hazırlanmış görev takip uygulamasıdır.

## Gereksinimler

- Node.js
- MySQL veya XAMPP
- Git

## Kurulum

1. Projeyi klonlayın veya ZIP olarak indirip açın.

```powershell
git clone https://github.com/tugbacsm/-Takip-CSM.git
cd "./-Takip-CSM"
```

2. Bağımlılıkları yükleyin.

```powershell
npm install
```

3. [.env.example](.env.example) dosyasını kopyalayın ve kopyanın adını `.env` olarak değiştirin.

4. `.env` dosyasındaki MySQL bilgilerini kendi bilgisayarınıza göre doldurun.

```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=kendi-mysql-sifreniz
DB_NAME=is_takip
PORT=3000
SESSION_SECRET=kendi-rastgele-guvenli-anahtariniz
SEED_ADMIN_PASSWORD=gecici-yonetici-sifresi
SEED_EMPLOYEE_PASSWORD=gecici-calisan-sifresi
```

5. MySQL veya phpMyAdmin'de `database/is_takip.sql` dosyasını içe aktarın.

6. Uygulamayı çalıştırın.

```powershell
npm start
```

İsteğe bağlı olarak örnek kullanıcıları oluşturmak için:

```powershell
npm run seed
```

Örnek kullanıcılar yalnızca `SEED_ADMIN_PASSWORD` ve `SEED_EMPLOYEE_PASSWORD` değerleri tanımlandığında oluşturulur. Bu geçici şifreleri paylaşmayın ve kullanım sonrası değiştirin. `npm run seed` komutunu çalıştırmadan önce SQL dosyasının içe aktarılmış ve MySQL servisinin çalışır durumda olması gerekir.

Uygulama varsayılan olarak `http://localhost:3000` adresinde çalışır.
