



async function anasayfaBaslat() {
    const kullanici = JSON.parse(
        sessionStorage.getItem("kullanici") || "{}"
    );

    const tarih = new Date();
    const gun = tarih.toLocaleDateString("tr-TR", { day: "numeric" });
    const ay = tarih.toLocaleDateString("tr-TR", { month: "long" }).toLocaleUpperCase("tr-TR");
    const yil = tarih.getFullYear();
    const haftaGunu = tarih.toLocaleDateString("tr-TR", { weekday: "long" }).toLocaleUpperCase("tr-TR");

    const tarihEl = document.getElementById("bugunun-tarihi");
    const baslikEl = document.getElementById("hosgeldin-baslik");
    const aciklamaEl = document.getElementById("hosgeldin-aciklama");
    const kapsamAlani = document.getElementById("anasayfa-gorev-kapsami-alani");
    const kapsamSecimi = document.getElementById("anasayfa-gorev-kapsami");

    if (tarihEl) tarihEl.textContent = `${gun} ${ay} ${yil} ${haftaGunu}`;
    if (baslikEl) baslikEl.textContent = "Merhaba, " + (kullanici.ad || "");
    if (aciklamaEl) {
        aciklamaEl.textContent =
            (kullanici.departman || "") + " · Ekibinizin görev durumuna buradan göz atabilirsiniz.";
    }

    if (kapsamAlani && kapsamSecimi) {
        kapsamAlani.hidden = kullanici.admin !== true;

        if (kullanici.admin === true) {
            kapsamSecimi.addEventListener("change", istatistikleriGetir);
        }
    }

    await istatistikleriGetir();
}

async function istatistikleriGetir() {
    try {
        const kapsamSecimi = document.getElementById("anasayfa-gorev-kapsami");
        const kapsamAlani = document.getElementById("anasayfa-gorev-kapsami-alani");
        const sorgu = kapsamSecimi && kapsamAlani && !kapsamAlani.hidden &&
            kapsamSecimi.value === "mine"
            ? "?kapsam=mine"
            : "";
        const sonuc = await api("/api/dashboard" + sorgu, { cache: "no-store" });

        if (!sonuc.ok) {
            throw new Error("Veriler alınamadı.");
        }

        const veri = sonuc.veri;

        document.getElementById("toplam-calisan").textContent = veri.toplamCalisan ?? 0;
        document.getElementById("bekleyen-gorev").textContent = veri.bekleyen ?? 0;
        document.getElementById("devam-gorev").textContent = veri.devamEden ?? 0;
        document.getElementById("tamamlanan-gorev").textContent = veri.tamamlanan ?? 0;
        document.getElementById("geciken-gorev").textContent = veri.geciken ?? 0;

        const toplam = Number(veri.toplamGorev) || 0;
        const tamamlanan = Number(veri.tamamlanan) || 0;
        const yuzde = toplam > 0 ? Math.round((tamamlanan / toplam) * 100) : 0;

        document.getElementById("ilerleme-metni").textContent =
            `${tamamlanan} / ${toplam} görev tamamlandı`;
        document.getElementById("ilerleme-yuzdesi").textContent = `%${yuzde}`;
        document.getElementById("ilerleme-dolgu").style.width = `${yuzde}%`;

        yaklasanGorevleriGoster(veri.yaklasanGorevler);
        calisanYetenekleriniGoster(veri.calisanYetenekleri);

    } catch (hata) {
        if (hata.message === "Oturum bitti") return;

        const mesaj = document.getElementById("anasayfa-mesaj");
        if (mesaj) {
            mesaj.textContent =
                "Ana sayfa verileri yüklenemedi. Sunucu bağlantısını kontrol edin.";
            mesaj.className = "alert alert-error";
            mesaj.hidden = false;
        }
    }
}

function calisanYetenekleriniGoster(calisanlar) {
    const alan = document.getElementById("calisan-yetenekleri");
    if (!alan) return;

    alan.replaceChildren();

    if (!calisanlar || calisanlar.length === 0) {
        const mesaj = document.createElement("p");
        mesaj.className = "bos-mesaj";
        mesaj.textContent =
            "Henüz yetenek bilgisi girilmemiş. Çalışanlar sayfasından ekleyebilirsiniz.";
        alan.appendChild(mesaj);
        return;
    }

    const liste = document.createElement("div");
    liste.className = "yetenek-listesi";

    calisanlar.forEach(function (calisan) {
        const kart = document.createElement("div");
        kart.className = "yetenek-kisi";

        const ad = document.createElement("strong");
        ad.className = "yetenek-kisi-adi";
        ad.textContent = calisan.ad + " " + calisan.soyad;

        const yetenekler = document.createElement("p");
        yetenekler.className = "yetenek-kisi-bilgisi";
        yetenekler.textContent = calisan.yetenekler;

        kart.append(ad, yetenekler);
        liste.appendChild(kart);
    });

    alan.appendChild(liste);
}

function gecikmisMi(gorev) {
    if (!gorev.bitisTarihi || gorev.durum === "Tamamlandı") return false;
    const bitis = new Date(gorev.bitisTarihi);
    const bugun = new Date();
    bugun.setHours(0, 0, 0, 0);
    bitis.setHours(0, 0, 0, 0);
    return bitis < bugun;
}

function yaklasanGorevleriGoster(gorevler) {
    const alan = document.getElementById("yaklasan-gorevler");
    if (!alan) return;

    if (!gorevler || gorevler.length === 0) {
        alan.innerHTML = '<p class="bos-mesaj">Yaklaşan görev bulunmuyor.</p>';
        return;
    }

    alan.innerHTML = gorevler.map(function (gorev) {
        const gecikti = gecikmisMi(gorev);
        const tarihMetni = gorev.bitisTarihi
            ? new Date(gorev.bitisTarihi).toLocaleDateString("tr-TR")
            : "-";

        return `
            <div class="yaklasan-satir">
                <div>
                    <div class="yaklasan-baslik">${kacis(gorev.baslik)}</div>
                    <div class="yaklasan-alt">
                        ${kacis(gorev.atanan || "-")} · ${kacis(gorev.durum)}
                    </div>
                </div>
                <div class="yaklasan-tarih">
                    ${tarihMetni}
                    ${gecikti ? '<span class="etiket-gecikti">Gecikti</span>' : ""}
                </div>
            </div>
        `;
    }).join("");
}

window.anasayfaBaslat = anasayfaBaslat;