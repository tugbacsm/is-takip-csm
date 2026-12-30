



(function () {

    let gorevler = [];
    let calisanlar = [];
    let departmanlar = [];

    const kullanici = JSON.parse(
        sessionStorage.getItem("kullanici") || "{}"
    );

    const yonetici = kullanici.admin === true;

    
    let formAlani;
let gorevForm;
let gorevListesi;
    let gorevListeKarti;
    let gorevTakvimKarti;
let yeniGorevBtn;
let iptalBtn;
let mesajAlani;
    let gorevAra;
    let durumFiltresi;
    let kapsamFiltresi;
    let kapsamFiltreAlani;
    let calisanFiltresi;
    let calisanFiltreAlani;
    let siralamaSecimi;
    let oncelikFiltresi;
    let tarihBaslangicFiltresi;
    let tarihBitisFiltresi;
    let filtreTemizleBtn;
    let listeGorunumuBtn;
    let takvimGorunumuBtn;
    let takvimAyBasligi;
    let takvimGunleri;
    let oncekiAyBtn;
    let sonrakiAyBtn;

let gorevId;
let baslik;
let aciklama;
let ustGorevSecimi;
let calisanSecimAlani;
let departmanSecimAlani;
let tarih;
let durum;
    let oncelik;
    let goruntulenenAy = new Date();
    goruntulenenAy.setDate(1);

function elemanlariBul() {

    const idler = [
        "gorev-form-alani",
        "gorev-form",
        "gorev-listesi",
        "yeni-gorev-btn",
        "form-iptal-btn",
        "gorev-mesaj",
        "gorev-id",
        "gorev-baslik",
        "gorev-aciklama",
        "gorev-ust-gorev",
        "gorev-calisan-secimleri",
        "gorev-departman-secimleri",
        "gorev-tarih",
        "gorev-durum",
        "gorev-oncelik",
        "gorev-liste-karti",
        "gorev-takvim-karti",
        "gorev-ara",
        "gorev-filtre-durum",
        "gorev-filtre-kapsam",
        "gorev-kapsam-filtre-alani",
        "gorev-filtre-calisan",
        "gorev-calisan-filtre-alani",
        "gorev-siralama",
        "gorev-filtre-oncelik",
        "gorev-filtre-baslangic",
        "gorev-filtre-bitis",
        "gorev-filtre-temizle",
        "gorev-liste-gorunumu",
        "gorev-takvim-gorunumu",
        "takvim-ay-basligi",
        "takvim-gunleri",
        "takvim-onceki-ay",
        "takvim-sonraki-ay"
    ];

    const eksikler = idler.filter(function (id) {
        return !document.getElementById(id);
    });

    if (eksikler.length > 0) {
        console.error("Bulunamayan HTML elemanları:", eksikler);
        return false;
    }

    formAlani = document.getElementById("gorev-form-alani");
    gorevForm = document.getElementById("gorev-form");
    gorevListesi = document.getElementById("gorev-listesi");
    gorevListeKarti = document.getElementById("gorev-liste-karti");
    gorevTakvimKarti = document.getElementById("gorev-takvim-karti");
    yeniGorevBtn = document.getElementById("yeni-gorev-btn");
    iptalBtn = document.getElementById("form-iptal-btn");
    mesajAlani = document.getElementById("gorev-mesaj");
    gorevAra = document.getElementById("gorev-ara");
    durumFiltresi = document.getElementById("gorev-filtre-durum");
    kapsamFiltresi = document.getElementById("gorev-filtre-kapsam");
    kapsamFiltreAlani = document.getElementById("gorev-kapsam-filtre-alani");
    calisanFiltresi = document.getElementById("gorev-filtre-calisan");
    calisanFiltreAlani = document.getElementById("gorev-calisan-filtre-alani");
    siralamaSecimi = document.getElementById("gorev-siralama");
    oncelikFiltresi = document.getElementById("gorev-filtre-oncelik");
    tarihBaslangicFiltresi = document.getElementById("gorev-filtre-baslangic");
    tarihBitisFiltresi = document.getElementById("gorev-filtre-bitis");
    filtreTemizleBtn = document.getElementById("gorev-filtre-temizle");
    listeGorunumuBtn = document.getElementById("gorev-liste-gorunumu");
    takvimGorunumuBtn = document.getElementById("gorev-takvim-gorunumu");
    takvimAyBasligi = document.getElementById("takvim-ay-basligi");
    takvimGunleri = document.getElementById("takvim-gunleri");
    oncekiAyBtn = document.getElementById("takvim-onceki-ay");
    sonrakiAyBtn = document.getElementById("takvim-sonraki-ay");

    gorevId = document.getElementById("gorev-id");
    baslik = document.getElementById("gorev-baslik");
    aciklama = document.getElementById("gorev-aciklama");
    ustGorevSecimi = document.getElementById("gorev-ust-gorev");
    calisanSecimAlani = document.getElementById("gorev-calisan-secimleri");
    departmanSecimAlani = document.getElementById("gorev-departman-secimleri");
    tarih = document.getElementById("gorev-tarih");
    durum = document.getElementById("gorev-durum");
    oncelik = document.getElementById("gorev-oncelik");

    return true;
}
    
    function mesajGoster(metin, hata = false) {
        mesajAlani.hidden = false;
        mesajAlani.textContent = metin;

        mesajAlani.className = hata
            ? "alert alert-error"
            : "alert alert-success";
    }

    
    function formTemizle() {
        gorevForm.reset();
        gorevId.value = "";
        document.getElementById("form-baslik").textContent =
            "Yeni Görev Oluştur";
    }

    
    function formKapat() {
        formAlani.hidden = true;
        formTemizle();
    }

    function secimSatiriOlustur(grupAdi, id, metin) {
        const secimId = grupAdi + "-" + id;
        const satir = document.createElement("label");
        satir.className = "coklu-secim-satiri";
        satir.htmlFor = secimId;

        const kutu = document.createElement("input");
        kutu.type = "checkbox";
        kutu.id = secimId;
        kutu.name = grupAdi;
        kutu.value = id;

        const yazi = document.createElement("span");
        yazi.textContent = metin;

        satir.append(kutu, yazi);
        return satir;
    }

    function secilenIdleriGetir(alan) {
        return Array.from(
            alan.querySelectorAll('input[type="checkbox"]:checked')
        ).map(function (kutu) {
            return Number(kutu.value);
        });
    }

    function altGorevIdleriniBul(gorevIdDegeri) {
        const altGorevIdleri = new Set([Number(gorevIdDegeri)]);
        let yeniAltGorevBulundu = true;

        while (yeniAltGorevBulundu) {
            yeniAltGorevBulundu = false;

            gorevler.forEach(function (gorev) {
                if (
                    gorev.parent_task_id !== null &&
                    gorev.parent_task_id !== undefined &&
                    altGorevIdleri.has(Number(gorev.parent_task_id)) &&
                    !altGorevIdleri.has(Number(gorev.id))
                ) {
                    altGorevIdleri.add(Number(gorev.id));
                    yeniAltGorevBulundu = true;
                }
            });
        }

        return altGorevIdleri;
    }

    function ustGorevSecenekleriniDoldur(duzenlenenGorevId = null) {
        ustGorevSecimi.replaceChildren();

        const anaGorevSecenegi = document.createElement("option");
        anaGorevSecenegi.value = "";
        anaGorevSecenegi.textContent = "Üst görev yok";
        ustGorevSecimi.appendChild(anaGorevSecenegi);

        const secilemezGorevler = duzenlenenGorevId === null
            ? new Set()
            : altGorevIdleriniBul(duzenlenenGorevId);

        gorevler.forEach(function (gorev) {
            if (secilemezGorevler.has(Number(gorev.id))) {
                return;
            }

            const option = document.createElement("option");
            option.value = gorev.id;
            option.textContent = gorev.title;
            ustGorevSecimi.appendChild(option);
        });
    }

    
    async function calisanlariGetir() {
        const cevap = await window.api("/api/task-assignees");

        if (!cevap.ok || !cevap.veri.basarili) {
            throw new Error("Çalışanlar getirilemedi.");
        }

        calisanlar = cevap.veri.calisanlar || [];

        calisanSecimAlani.replaceChildren();
        calisanFiltresi.innerHTML =
            '<option value="">Tüm çalışanlar</option>';

        calisanlar.forEach(function (calisan) {

            const calisanAdi = calisan.first_name + " " + calisan.last_name;
            calisanSecimAlani.appendChild(
                secimSatiriOlustur("gorev-calisan", calisan.id, calisanAdi)
            );

            const filtreSecenegi = document.createElement("option");
            filtreSecenegi.value = calisan.id;
            filtreSecenegi.textContent = calisanAdi;
            calisanFiltresi.appendChild(filtreSecenegi);
        });

        const departmanCevabi = await window.api("/api/departments");

        if (!departmanCevabi.ok || !departmanCevabi.veri.basarili) {
            throw new Error("Departmanlar getirilemedi.");
        }

        departmanlar = departmanCevabi.veri.departmanlar || [];
        departmanSecimAlani.replaceChildren();

        departmanlar.forEach(function (departman) {
            departmanSecimAlani.appendChild(
                secimSatiriOlustur("gorev-departman", departman.id, departman.name)
            );
        });
    }

    
    async function gorevleriGetir() {

        gorevListesi.innerHTML = "<p>Görevler yükleniyor...</p>";

        const cevap = await window.api("/api/tasks");

        if (!cevap.ok || !cevap.veri.basarili) {
            throw new Error(
                cevap.veri.mesaj || "Görevler alınamadı."
            );
        }

        gorevler = cevap.veri.gorevler || [];
        ustGorevSecenekleriniDoldur();

        gorevleriListele();
    }

    function tarihAnahtari(tarihDegeri) {
        return tarihDegeri ? String(tarihDegeri).slice(0, 10) : "";
    }

    function filtreliGorevleriGetir() {
        const aramaMetni = gorevAra.value.trim().toLocaleLowerCase("tr-TR");
        const secilenDurum = durumFiltresi.value;
        const kapsam = kapsamFiltresi.value;
        const secilenCalisan = calisanFiltresi.value;
        const secilenOncelik = oncelikFiltresi.value;
        const baslangic = tarihBaslangicFiltresi.value;
        const bitis = tarihBitisFiltresi.value;

        const filtreliGorevler = gorevler.filter(function (gorev) {
            const baslikMetni = String(gorev.title || "").toLocaleLowerCase("tr-TR");
            const aciklamaMetni = String(gorev.description || "").toLocaleLowerCase("tr-TR");
            const gorevTarihi = tarihAnahtari(gorev.due_date);

            return (!aramaMetni ||
                    baslikMetni.includes(aramaMetni) ||
                    aciklamaMetni.includes(aramaMetni)) &&
                (!secilenDurum || gorev.status === secilenDurum) &&
                (kapsam !== "mine" ||
                    (gorev.assigned_employee_ids || [])
                        .some((id) => Number(id) === Number(kullanici.id))) &&
                (!secilenCalisan ||
                    (gorev.assigned_employee_ids || [])
                        .some((id) => String(id) === secilenCalisan)) &&
                (!secilenOncelik || (gorev.priority || "Orta") === secilenOncelik) &&
                (!baslangic || (gorevTarihi && gorevTarihi >= baslangic)) &&
                (!bitis || (gorevTarihi && gorevTarihi <= bitis));
        });

        const oncelikPuani = {
            "Yüksek": 0,
            "Orta": 1,
            "Düşük": 2
        };
        const tarihKarsilastir = function (ilkGorev, ikinciGorev) {
            const ilkTarih = tarihAnahtari(ilkGorev.due_date);
            const ikinciTarih = tarihAnahtari(ikinciGorev.due_date);

            if (!ilkTarih && !ikinciTarih) return 0;
            if (!ilkTarih) return 1;
            if (!ikinciTarih) return -1;
            return ilkTarih.localeCompare(ikinciTarih);
        };
        const oncelikKarsilastir = function (ilkGorev, ikinciGorev) {
            return (oncelikPuani[ilkGorev.priority || "Orta"] ?? 1) -
                (oncelikPuani[ikinciGorev.priority || "Orta"] ?? 1);
        };

        return filtreliGorevler.sort(function (ilkGorev, ikinciGorev) {
            if (siralamaSecimi.value === "date") {
                return tarihKarsilastir(ilkGorev, ikinciGorev) ||
                    oncelikKarsilastir(ilkGorev, ikinciGorev);
            }

            return oncelikKarsilastir(ilkGorev, ikinciGorev) ||
                tarihKarsilastir(ilkGorev, ikinciGorev);
        });
    }

    function oncelikSinifi(oncelikDegeri) {
        if (oncelikDegeri === "Yüksek") return "oncelik-yuksek";
        if (oncelikDegeri === "Düşük") return "oncelik-dusuk";
        return "oncelik-orta";
    }

    function gorevSatiriOlustur(gorev) {
        const satir = document.createElement("div");
        satir.className = "gorev-satiri";

        const bilgi = document.createElement("div");
        bilgi.className = "gorev-bilgi";

        const baslikElemani = document.createElement("h4");
        baslikElemani.textContent = gorev.title;

        const aciklamaElemani = document.createElement("p");
        aciklamaElemani.textContent =
            gorev.description || "Açıklama bulunmuyor.";

        const atananElemani = document.createElement("p");
        atananElemani.textContent =
            "Atanan çalışanlar: " + ((gorev.atananlar || []).join(", ") || "-");

        const departmanElemani = document.createElement("p");
        departmanElemani.textContent =
            "Departmanlar: " + ((gorev.departmanlar || []).join(", ") || "-");

        const ekBilgiElemanlari = [];

        if (gorev.parent_task_id) {
            const ustGorevElemani = document.createElement("p");
            ustGorevElemani.textContent =
                "Üst görev: " + (gorev.ust_gorev_basligi || "-");
            ekBilgiElemanlari.push(ustGorevElemani);
        }

        const altGorevSayisi = gorevler.filter(function (altGorev) {
            return Number(altGorev.parent_task_id) === Number(gorev.id);
        }).length;

        if (altGorevSayisi > 0) {
            const altGorevElemani = document.createElement("p");
            altGorevElemani.textContent = "Alt görev sayısı: " + altGorevSayisi;
            ekBilgiElemanlari.push(altGorevElemani);
        }

        const tarihElemani = document.createElement("p");
        const gorevTarihi = tarihAnahtari(gorev.due_date);
        tarihElemani.textContent =
            "Teslim tarihi: " +
            (gorevTarihi
                ? new Date(gorevTarihi + "T00:00:00").toLocaleDateString("tr-TR")
                : "-");

        const durumElemani = document.createElement("span");
        durumElemani.className = "gorev-durum-etiketi";
        durumElemani.textContent = gorev.status;

        const oncelikElemani = document.createElement("span");
        oncelikElemani.className =
            "gorev-oncelik-etiketi " + oncelikSinifi(gorev.priority || "Orta");
        oncelikElemani.textContent = gorev.priority || "Orta";

        bilgi.append(
            baslikElemani,
            aciklamaElemani,
            atananElemani,
            departmanElemani,
            ...ekBilgiElemanlari,
            tarihElemani,
            durumElemani,
            oncelikElemani
        );

        const islemler = document.createElement("div");
        islemler.className = "gorev-islemleri";

        const goreviDuzenleyebilir =
            yonetici || Number(gorev.assigned_by) === Number(kullanici.id);

        if (goreviDuzenleyebilir) {
            const duzenleBtn = document.createElement("button");
            duzenleBtn.textContent = "Düzenle";
            duzenleBtn.className = "gorev-duzenle";
            duzenleBtn.addEventListener("click", function () {
                gorevDuzenle(gorev);
            });

            islemler.appendChild(duzenleBtn);

            if (yonetici) {
                const silBtn = document.createElement("button");
                silBtn.textContent = "Sil";
                silBtn.className = "gorev-sil";
                silBtn.addEventListener("click", function () {
                    gorevSil(gorev.id);
                });

                islemler.appendChild(silBtn);
            }
        } else if ((gorev.assigned_employee_ids || [])
            .some((id) => Number(id) === Number(kullanici.id))) {
            const durumSecimi = document.createElement("select");

            ["Bekliyor", "Devam Ediyor", "Tamamlandı"].forEach(function (secenek) {
                const option = document.createElement("option");
                option.value = secenek;
                option.textContent = secenek;
                option.selected = secenek === gorev.status;
                durumSecimi.appendChild(option);
            });

            const kaydetBtn = document.createElement("button");
            kaydetBtn.textContent = "Durumu Güncelle";
            kaydetBtn.className = "gorev-duzenle";
            kaydetBtn.addEventListener("click", function () {
                gorevDurumuGuncelle(gorev.id, durumSecimi.value);
            });

            islemler.append(durumSecimi, kaydetBtn);
        }

        satir.appendChild(bilgi);
        if (islemler.childElementCount > 0) {
            satir.appendChild(islemler);
        }
        return satir;
    }

    function takvimiGoster(gorevlerFiltreli) {
        const yil = goruntulenenAy.getFullYear();
        const ay = goruntulenenAy.getMonth();
        const ayBaslangici = new Date(yil, ay, 1);
        const baslangicOfseti = (ayBaslangici.getDay() + 6) % 7;
        const ayGunSayisi = new Date(yil, ay + 1, 0).getDate();
        const hucreSayisi = Math.ceil((baslangicOfseti + ayGunSayisi) / 7) * 7;

        takvimAyBasligi.textContent = goruntulenenAy.toLocaleDateString("tr-TR", {
            month: "long",
            year: "numeric"
        });
        takvimGunleri.replaceChildren();

        const tariheGoreGorevler = {};
        gorevlerFiltreli.forEach(function (gorev) {
            const anahtar = tarihAnahtari(gorev.due_date);
            if (!anahtar) return;
            if (!tariheGoreGorevler[anahtar]) tariheGoreGorevler[anahtar] = [];
            tariheGoreGorevler[anahtar].push(gorev);
        });

        for (let hucre = 0; hucre < hucreSayisi; hucre += 1) {
            const gun = hucre - baslangicOfseti + 1;
            const gunHucre = document.createElement("div");
            gunHucre.className = "takvim-gun";

            if (gun < 1 || gun > ayGunSayisi) {
                gunHucre.classList.add("takvim-gun-bos");
            } else {
                const gunSayisi = document.createElement("div");
                gunSayisi.className = "takvim-gun-sayi";
                gunSayisi.textContent = gun;
                gunHucre.appendChild(gunSayisi);

                const tarihAnahtariBugun =
                    yil + "-" + String(ay + 1).padStart(2, "0") + "-" +
                    String(gun).padStart(2, "0");

                (tariheGoreGorevler[tarihAnahtariBugun] || []).forEach(function (gorev) {
                    const gorevEtiketi = document.createElement("div");
                    const gorevOnceligi = gorev.priority || "Orta";
                    gorevEtiketi.className = "takvim-gorev";

                    if (gorevOnceligi === "Yüksek") {
                        gorevEtiketi.classList.add("takvim-gorev-yuksek");
                    } else if (gorevOnceligi === "Düşük") {
                        gorevEtiketi.classList.add("takvim-gorev-dusuk");
                    }

                    const gorevBasligi = document.createElement("span");
                    gorevBasligi.textContent = gorev.title;

                    const gorevDetayi = document.createElement("small");
                    gorevDetayi.textContent =
                        gorev.status + " · " + gorevOnceligi;

                    gorevEtiketi.append(gorevBasligi, gorevDetayi);
                    gunHucre.appendChild(gorevEtiketi);
                });
            }

            takvimGunleri.appendChild(gunHucre);
        }
    }

    
    function gorevleriListele() {
        const filtreliGorevler = filtreliGorevleriGetir();
        gorevListesi.replaceChildren();

        if (gorevler.length === 0) {
            const mesaj = document.createElement("p");
            mesaj.textContent = "Henüz görev bulunmuyor.";
            gorevListesi.appendChild(mesaj);
        } else if (filtreliGorevler.length === 0) {
            const mesaj = document.createElement("p");
            mesaj.textContent = "Filtrelerle eşleşen görev bulunmuyor.";
            gorevListesi.appendChild(mesaj);
        } else {
            filtreliGorevler.forEach(function (gorev) {
                gorevListesi.appendChild(gorevSatiriOlustur(gorev));
            });
        }

        takvimiGoster(filtreliGorevler);
    }

    function olaylariBagla() {

    yeniGorevBtn.addEventListener("click", function () {
        formTemizle();
        ustGorevSecenekleriniDoldur();
        formAlani.hidden = false;
    });

    iptalBtn.addEventListener("click", formKapat);

    gorevAra.addEventListener("input", gorevleriListele);

    [
        durumFiltresi,
        kapsamFiltresi,
        calisanFiltresi,
        siralamaSecimi,
        oncelikFiltresi,
        tarihBaslangicFiltresi,
        tarihBitisFiltresi
    ].forEach(function (filtre) {
        filtre.addEventListener("change", gorevleriListele);
    });

    filtreTemizleBtn.addEventListener("click", function () {
        gorevAra.value = "";
        durumFiltresi.value = "";
        kapsamFiltresi.value = "all";
        calisanFiltresi.value = "";
        siralamaSecimi.value = "priority";
        oncelikFiltresi.value = "";
        tarihBaslangicFiltresi.value = "";
        tarihBitisFiltresi.value = "";
        gorevleriListele();
    });

    listeGorunumuBtn.addEventListener("click", function () {
        gorevListeKarti.hidden = false;
        gorevTakvimKarti.hidden = true;
        listeGorunumuBtn.classList.add("gorunum-secili");
        listeGorunumuBtn.setAttribute("aria-pressed", "true");
        takvimGorunumuBtn.classList.remove("gorunum-secili");
        takvimGorunumuBtn.setAttribute("aria-pressed", "false");
    });

    takvimGorunumuBtn.addEventListener("click", function () {
        gorevListeKarti.hidden = true;
        gorevTakvimKarti.hidden = false;
        listeGorunumuBtn.classList.remove("gorunum-secili");
        listeGorunumuBtn.setAttribute("aria-pressed", "false");
        takvimGorunumuBtn.classList.add("gorunum-secili");
        takvimGorunumuBtn.setAttribute("aria-pressed", "true");
        takvimiGoster(filtreliGorevleriGetir());
    });

    oncekiAyBtn.addEventListener("click", function () {
        goruntulenenAy.setMonth(goruntulenenAy.getMonth() - 1);
        takvimiGoster(filtreliGorevleriGetir());
    });

    sonrakiAyBtn.addEventListener("click", function () {
        goruntulenenAy.setMonth(goruntulenenAy.getMonth() + 1);
        takvimiGoster(filtreliGorevleriGetir());
    });

    gorevForm.addEventListener("submit", async function (e) {

        e.preventDefault();

        const id = gorevId.value;
        const calisanIdleri = secilenIdleriGetir(calisanSecimAlani);
        const departmanIdleri = secilenIdleriGetir(departmanSecimAlani);

        if (calisanIdleri.length === 0) {
            mesajGoster("En az bir çalışan seçmelisiniz.", true);
            return;
        }

        if (departmanIdleri.length === 0) {
            mesajGoster("En az bir departman seçmelisiniz.", true);
            return;
        }

        const veri = {
            title: baslik.value.trim(),
            description: aciklama.value.trim(),
            parent_task_id: ustGorevSecimi.value || null,
            assigned_employee_ids: calisanIdleri,
            assigned_department_ids: departmanIdleri,
            due_date: tarih.value,
            status: durum.value,
            priority: oncelik.value
        };

        try {

            const cevap = await window.api(
                id ? "/api/tasks/" + id : "/api/tasks",
                {
                    method: id ? "PUT" : "POST",
                    body: JSON.stringify(veri)
                }
            );

            if (!cevap.ok || !cevap.veri.basarili) {
                throw new Error(
                    cevap.veri.mesaj || "İşlem başarısız."
                );
            }

            mesajGoster(cevap.veri.mesaj);
            formKapat();

            await gorevleriGetir();

        } catch (hata) {
            mesajGoster(hata.message, true);
        }
    });
}

    
    function gorevDuzenle(gorev) {

        formAlani.hidden = false;

        document.getElementById("form-baslik").textContent =
            "Görevi Düzenle";

        gorevId.value = gorev.id;
        baslik.value = gorev.title;
        aciklama.value = gorev.description || "";
        ustGorevSecenekleriniDoldur(Number(gorev.id));
        ustGorevSecimi.value = gorev.parent_task_id || "";
        const atananCalisanlar = new Set(
            (gorev.assigned_employee_ids || []).map(Number)
        );
        Array.from(
            calisanSecimAlani.querySelectorAll('input[type="checkbox"]')
        ).forEach(function (kutu) {
            kutu.checked = atananCalisanlar.has(Number(kutu.value));
        });
        const gorevDepartmanlari = new Set(
            (gorev.assigned_department_ids || []).map(Number)
        );
        Array.from(
            departmanSecimAlani.querySelectorAll('input[type="checkbox"]')
        ).forEach(function (kutu) {
            kutu.checked = gorevDepartmanlari.has(Number(kutu.value));
        });

        tarih.value = tarihAnahtari(gorev.due_date);

        durum.value = gorev.status;
        oncelik.value = gorev.priority || "Orta";
    }

    
    async function gorevSil(id) {

        if (!confirm("Bu görevi silmek istediğinize emin misiniz?")) {
            return;
        }

        try {

            const cevap = await window.api("/api/tasks/" + id, {
                method: "DELETE"
            });

            if (!cevap.ok || !cevap.veri.basarili) {
                throw new Error(
                    cevap.veri.mesaj || "Görev silinemedi."
                );
            }

            mesajGoster("Görev başarıyla silindi.");

            await gorevleriGetir();

        } catch (hata) {
            mesajGoster(hata.message, true);
        }
    }

    
    async function gorevDurumuGuncelle(id, yeniDurum) {

        try {

            const cevap = await window.api("/api/tasks/" + id, {
                method: "PUT",
                body: JSON.stringify({
                    status: yeniDurum
                })
            });

            if (!cevap.ok || !cevap.veri.basarili) {
                throw new Error(
                    cevap.veri.mesaj || "Durum güncellenemedi."
                );
            }

            mesajGoster("Görev durumu güncellendi.");

            await gorevleriGetir();

        } catch (hata) {
            mesajGoster(hata.message, true);
        }
    }

    async function gorevlerBaslat() {

    if (!elemanlariBul()) {
        console.error("Görevler HTML elemanları bulunamadı!");
        return;
    }

    try {

        olaylariBagla();

        yeniGorevBtn.hidden = false;
        kapsamFiltreAlani.hidden = false;
        calisanFiltreAlani.hidden = false;

        await calisanlariGetir();

        await gorevleriGetir();

    } catch (hata) {

        console.error("Görevler sayfası hatası:", hata);

        gorevListesi.textContent =
            "Görevler yüklenemedi: " + hata.message;
    }
}

window.gorevlerBaslat = gorevlerBaslat;})();