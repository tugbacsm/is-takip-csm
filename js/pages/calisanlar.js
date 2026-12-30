



(function () {

    let departmanlar = [];
    let calisanlar = [];
    let duzenlenenId = null;
    let kullanici = JSON.parse(
        sessionStorage.getItem("kullanici") || "{}"
    );
    const yoneticiMi = kullanici.admin === true;

    
    async function calisanlarBaslat() {
        try {
            kullanici = JSON.parse(
                sessionStorage.getItem("kullanici") || "{}"
            );

            const dSonuc = await window.api("/api/departments");
            const cSonuc = await window.api("/api/employees");

            if (!dSonuc.ok || !cSonuc.ok) {
                mesajGoster("Çalışanlar yüklenemedi.", "error");
                return;
            }

            departmanlar = dSonuc.veri.departmanlar;
            calisanlar = cSonuc.veri.calisanlar;

            departmanlariDoldur();
            tabloyuGoster();
            olaylariBagla();

            const yeniCalisanButonu = document.getElementById("yeni-calisan-btn");
            if (yeniCalisanButonu) {
                yeniCalisanButonu.hidden = !yoneticiMi;
            }

        } catch (hata) {
            console.error("Çalışanlar yüklenirken hata:", hata);

            if (hata.message !== "Oturum bitti") {
                mesajGoster("Çalışanlar yüklenemedi.", "error");
            }
        }
    }

    
    function departmanlariDoldur() {
        const secim = document.getElementById("cf-departman");

        if (!secim) return;

        secim.innerHTML = '<option value="">Departman seçin</option>';

        departmanlar.forEach(function (d) {
            secim.innerHTML += `
                <option value="${d.id}">
                    ${window.kacis(d.name)}
                </option>
            `;
        });
    }

    
    function tabloyuGoster() {
        const govde = document.getElementById("calisan-tablo-govde");

        if (!govde) return;

        govde.innerHTML = calisanlar.map(function (c) {
            const kendiSatiri = Number(c.id) === Number(kullanici.id);
            const islemler = yoneticiMi
                ? `
                    <button class="btn-kucuk" data-islem="duzenle" data-id="${c.id}">
                        Düzenle
                    </button>
                    <button class="btn-kucuk btn-tehlike" data-islem="sil" data-id="${c.id}">
                        Sil
                    </button>
                `
                : kendiSatiri
                    ? `
                        <button class="btn-kucuk" data-islem="duzenle" data-id="${c.id}">
                            Düzenle
                        </button>
                    `
                    : "-";

            return `
                <tr>
                    <td>${window.kacis(c.ad)} ${window.kacis(c.soyad)}</td>
                    <td>${window.kacis(c.email)}</td>
                    <td>${window.kacis(c.telefon || "-")}</td>
                    <td>${window.kacis(c.yetenekler || "-")}</td>
                    <td>${window.kacis(c.departman)}</td>
                    <td class="tablo-islem">
                        ${islemler}
                    </td>
                </tr>
            `;
        }).join("");

        if (calisanlar.length === 0) {
            govde.innerHTML = `
                <tr>
                    <td colspan="6">Henüz çalışan bulunmuyor.</td>
                </tr>
            `;
        }
    }

    
    function mesajGoster(metin, tur) {
        const kutu = document.getElementById("calisan-mesaj");

        if (!kutu) return;

        kutu.textContent = metin;
        kutu.className = "alert " +
            (tur === "success" ? "alert-success" : "alert-error");

        kutu.hidden = false;
    }

    
    function formuAc(calisan = null) {
        const form = document.getElementById("calisan-form");

        duzenlenenId = calisan ? calisan.id : null;
        const kendiKaydi =
            calisan && Number(calisan.id) === Number(kullanici.id);
        const tamYetki = yoneticiMi;
        const adInput = document.getElementById("cf-ad");
        const soyadInput = document.getElementById("cf-soyad");
        const yetenekInput = document.getElementById("cf-yetenekler");

        document.getElementById("form-baslik").textContent =
            calisan ? "Çalışanı Düzenle" : "Yeni Çalışan";

        document.getElementById("cf-ad").value =
            calisan ? calisan.ad : "";

        document.getElementById("cf-soyad").value =
            calisan ? calisan.soyad : "";

        document.getElementById("cf-email").value =
            calisan ? calisan.email : "";

        document.getElementById("cf-telefon").value =
            calisan ? calisan.telefon || "" : "";

        document.getElementById("cf-yetenekler").value =
            calisan ? calisan.yetenekler || "" : "";

        document.getElementById("cf-departman").value =
            calisan ? calisan.departman_id : "";

        document.getElementById("cf-sifre").value = "";

        document.getElementById("cf-sifre-etiket").textContent =
            calisan
                ? "Yeni şifre (değiştirmek istemiyorsanız boş bırakın)"
                : "Şifre (en az 6 karakter)";

        adInput.disabled = !tamYetki;
        soyadInput.disabled = !tamYetki;
        yetenekInput.disabled = !tamYetki;

        document.getElementById("cf-email").disabled =
            !tamYetki && !kendiKaydi;
        document.getElementById("cf-telefon").disabled =
            !tamYetki && !kendiKaydi;
        document.getElementById("cf-departman").disabled = !tamYetki;
        document.getElementById("cf-sifre").disabled =
            !tamYetki && !kendiKaydi;

        document.getElementById("calisan-mesaj").hidden = true;

        form.hidden = false;

        document.getElementById("cf-ad").focus();
    }

    
    function formuKapat() {
        document.getElementById("calisan-form").hidden = true;
        duzenlenenId = null;
    }

    
    function olaylariBagla() {
        const form = document.getElementById("calisan-form");

        document.getElementById("yeni-calisan-btn")
            .addEventListener("click", function () {
                formuAc();
            });

        document.getElementById("form-iptal")
            .addEventListener("click", formuKapat);

        
        document.getElementById("calisan-tablo")
            .addEventListener("click", async function (olay) {
                const buton = olay.target.closest("button[data-islem]");

                if (!buton) return;

                const id = Number(buton.dataset.id);

                const calisan = calisanlar.find(function (c) {
                    return Number(c.id) === id;
                });

                if (!calisan) return;

                if (buton.dataset.islem === "duzenle") {
                    formuAc(calisan);
                }

                if (buton.dataset.islem === "sil") {
                    if (!confirm(calisan.ad + " " + calisan.soyad + " silinsin mi?")) {
                        return;
                    }

                    try {
                        const sonuc = await window.api("/api/employees/" + id, {
                            method: "DELETE"
                        });

                        if (!sonuc.ok) {
                            mesajGoster(sonuc.veri.mesaj, "error");
                            return;
                        }

                        await calisanlariYenile();
                        mesajGoster(sonuc.veri.mesaj, "success");

                    } catch (hata) {
                        console.error("Silme hatası:", hata);

                        if (hata.message !== "Oturum bitti") {
                            mesajGoster("Sunucuya ulaşılamadı.", "error");
                        }
                    }
                }
            });

        
        form.addEventListener("submit", async function (olay) {
            olay.preventDefault();

            const gonderilecek = {
                ad: document.getElementById("cf-ad").value.trim(),
                soyad: document.getElementById("cf-soyad").value.trim(),
                email: document.getElementById("cf-email").value.trim(),
                telefon: document.getElementById("cf-telefon").value.trim(),
                yetenekler: document.getElementById("cf-yetenekler").value.trim(),
                departman_id: document.getElementById("cf-departman").value,
                sifre: document.getElementById("cf-sifre").value
            };

            if (
                !gonderilecek.ad ||
                !gonderilecek.soyad ||
                !gonderilecek.email ||
                !gonderilecek.departman_id
            ) {
                mesajGoster("Lütfen zorunlu alanları doldurun.", "error");
                return;
            }

            if (!duzenlenenId && gonderilecek.sifre.length < 6) {
                mesajGoster("Şifre en az 6 karakter olmalıdır.", "error");
                return;
            }

            const duzenleme = duzenlenenId !== null;

            const adres = duzenleme
                ? "/api/employees/" + duzenlenenId
                : "/api/employees";

            const yontem = duzenleme ? "PUT" : "POST";

            try {
                const sonuc = await window.api(adres, {
                    method: yontem,
                    body: JSON.stringify(gonderilecek)
                });

                if (!sonuc.ok) {
                    mesajGoster(sonuc.veri.mesaj, "error");
                    return;
                }

                if (sonuc.veri.kullanici) {
                    const yeniKullanici = sonuc.veri.kullanici;

                    sessionStorage.setItem(
                        "kullanici",
                        JSON.stringify(yeniKullanici)
                    );

                    document.getElementById("kullanici-adi").textContent =
                        "Hoş geldiniz, " + yeniKullanici.ad;
                }

                formuKapat();
                await calisanlariYenile();

                mesajGoster(sonuc.veri.mesaj, "success");

            } catch (hata) {
                console.error("Kaydetme hatası:", hata);

                if (hata.message !== "Oturum bitti") {
                    mesajGoster("Sunucuya ulaşılamadı.", "error");
                }
            }
        });
    }

    
    async function calisanlariYenile() {
        const sonuc = await window.api("/api/employees");

        if (!sonuc.ok) {
            mesajGoster("Çalışan listesi yenilenemedi.", "error");
            return;
        }

        calisanlar = sonuc.veri.calisanlar;
        tabloyuGoster();
    }

    
    window.calisanlarBaslat = calisanlarBaslat;

})();