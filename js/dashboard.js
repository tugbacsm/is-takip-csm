




const kullaniciBilgisi = sessionStorage.getItem("kullanici");

if (!kullaniciBilgisi) {
    window.location.replace("login.html");
    throw new Error("Giriş yapılmamış");
}

let kullanici = JSON.parse(kullaniciBilgisi);


const kullaniciAdi = document.getElementById("kullanici-adi");
const menuButonlari = document.querySelectorAll(".menu-item");
const icerikAlani = document.getElementById("icerik-alani");
const sayfaBasligi = document.getElementById("sayfa-basligi");
const cikisButonu = document.getElementById("cikis-btn");


function kullaniciAdiniGoster() {
    kullaniciAdi.textContent = "Hoş geldiniz, " + kullanici.ad;
}

kullaniciAdiniGoster();


function kacis(metin) {
    return String(metin ?? "").replace(/[&<>"']/g, function (k) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[k];
    });
}

async function api(adres, secenekler = {}) {
    const cevap = await fetch(adres, {
        headers: {
            "Content-Type": "application/json"
        },
        ...secenekler
    });

    if (cevap.status === 401) {
        sessionStorage.removeItem("kullanici");
        window.location.replace("login.html");
        throw new Error("Oturum bitti");
    }

    const veri = await cevap.json();

    return {
        ok: cevap.ok,
        veri: veri
    };
}

window.api = api;
window.kacis = kacis;

async function sayfaGoster(sayfa) {

    const basliklar = {
        anasayfa: "Ana Sayfa",
        calisanlar: "Çalışanlar",
        gorevler: "Görevler"
    };

    sayfaBasligi.textContent = basliklar[sayfa] || "Ana Sayfa";
    icerikAlani.innerHTML = "<p>Yükleniyor...</p>";

    try {
        const cevap = await fetch("/html/pages/" + sayfa + ".html");

        if (!cevap.ok) {
            throw new Error("Sayfa yüklenemedi.");
        }

        const html = await cevap.text();
        icerikAlani.innerHTML = html;
        

        if (sayfa === "anasayfa" && window.anasayfaBaslat) {
            await window.anasayfaBaslat();
        }

        if (sayfa === "calisanlar" && window.calisanlarBaslat) {
            await window.calisanlarBaslat();
        }

        if (sayfa === "gorevler" && window.gorevlerBaslat) {
            await window.gorevlerBaslat();
        }
    } 
    catch (hata) {
        console.error(hata);

        icerikAlani.innerHTML = `
            <div class="alert alert-error">
                Sayfa yüklenirken bir hata oluştu.
            </div>
        `;
    }

    menuButonlari.forEach(function (buton) {
        buton.classList.toggle("active", buton.dataset.page === sayfa);
    });
}

menuButonlari.forEach(function (buton) {
    buton.addEventListener("click", function () {
        sayfaGoster(buton.dataset.page);
    });
});

cikisButonu.addEventListener("click", async function () {

    try {
        await fetch("/api/logout", {
            method: "POST"
        });
    } catch (hata) {
    }

    sessionStorage.removeItem("kullanici");
    window.location.href = "login.html";
});

sayfaGoster("anasayfa");