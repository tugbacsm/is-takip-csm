




require("dotenv").config();

const express = require("express");
const session = require("express-session");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;





const db = mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    dateStrings: true,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});





app.use(express.json());

app.use(
    session({
        secret: process.env.SESSION_SECRET || "gelistirme-icin-gizli-anahtar",
        resave: false,
        saveUninitialized: false,
        cookie: {
            httpOnly: true,
            sameSite: "lax",
            maxAge: 8 * 60 * 60 * 1000
        }
    })
);


app.use("/html", express.static(path.join(__dirname, "html")));
app.use("/css", express.static(path.join(__dirname, "css")));
app.use("/js", express.static(path.join(__dirname, "js")));
app.use("/photos", express.static(path.join(__dirname, "photos")));


app.get("/", (istek, cevap) => {
    cevap.redirect("/html/login.html");
});






function girisGerekli(istek, cevap, devam) {
    if (!istek.session.kullanici) {
        return cevap.status(401).json({
            basarili: false,
            mesaj: "Giriş yapmanız gerekiyor."
        });
    }

    devam();
}


function yoneticiGerekli(istek, cevap, devam) {
    if (!istek.session.kullanici) {
        return cevap.status(401).json({
            basarili: false,
            mesaj: "Giriş yapmanız gerekiyor."
        });
    }

    if (!istek.session.kullanici.admin) {
        return cevap.status(403).json({
            basarili: false,
            mesaj: "Bu işlem için yönetici olmalısınız."
        });
    }

    devam();
}


function epostaGecerli(eposta) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(eposta);
}

function idListesiHazirla(deger) {
    if (!Array.isArray(deger)) {
        return null;
    }

    const ids = [...new Set(deger.map(Number))];

    if (ids.some((id) => !Number.isInteger(id) || id <= 0)) {
        return null;
    }

    return ids;
}

function opsiyonelIdHazirla(deger) {
    if (deger === undefined || deger === null || deger === "") {
        return { gecerli: true, id: null };
    }

    const id = Number(deger);

    return {
        gecerli: Number.isInteger(id) && id > 0,
        id
    };
}

async function gorevHiyerarsisiDonguluMu(ustGorevId, gorevId) {
    let siradakiUstGorevId = ustGorevId;
    const ziyaretEdilenler = new Set();

    while (siradakiUstGorevId !== null) {
        if (
            siradakiUstGorevId === gorevId ||
            ziyaretEdilenler.has(siradakiUstGorevId)
        ) {
            return true;
        }

        ziyaretEdilenler.add(siradakiUstGorevId);

        const [satirlar] = await db.query(
            "SELECT parent_task_id FROM tasks WHERE id = ?",
            [siradakiUstGorevId]
        );

        if (satirlar.length === 0 || satirlar[0].parent_task_id === null) {
            return false;
        }

        siradakiUstGorevId = Number(satirlar[0].parent_task_id);
    }

    return false;
}


function alanlariHazirla(govde) {
    return {
        ad: String(govde.ad ?? "").trim(),
        soyad: String(govde.soyad ?? "").trim(),
        email: String(govde.email ?? "").trim(),
        telefon: String(govde.telefon ?? "").trim(),
        yetenekler: String(govde.yetenekler ?? "").trim(),
        departmanId: Number(govde.departman_id),
        sifre: String(govde.sifre ?? "")
    };
}


function alanHatasi(c, sifreZorunlu) {
    if (!c.ad || !c.soyad || !c.email) {
        return "Ad, soyad ve e-posta zorunludur.";
    }

    if (c.ad.length > 50 || c.soyad.length > 50) {
        return "Ad ve soyad en fazla 50 karakter olabilir.";
    }

    if (c.email.length > 120 || !epostaGecerli(c.email)) {
        return "Geçerli bir e-posta adresi girin.";
    }

    if (c.telefon.length > 20) {
        return "Telefon en fazla 20 karakter olabilir.";
    }

    if (c.yetenekler.length > 500) {
        return "Yetenekler en fazla 500 karakter olabilir.";
    }

    if (!Number.isInteger(c.departmanId) || c.departmanId <= 0) {
        return "Bir departman seçin.";
    }

    if (sifreZorunlu && c.sifre.length < 6) {
        return "Şifre en az 6 karakter olmalıdır.";
    }

    if (!sifreZorunlu && c.sifre !== "" && c.sifre.length < 6) {
        return "Yeni şifre en az 6 karakter olmalıdır.";
    }

    if (c.sifre.length > 72) {
        return "Şifre en fazla 72 karakter olabilir.";
    }

    return null;
}


const GOREV_DURUMLARI = [
    "Bekliyor",
    "Devam Ediyor",
    "Tamamlandı"
];
const GOREV_ONCELIKLERI = [
    "Düşük",
    "Orta",
    "Yüksek"
];





app.post("/api/login", async (istek, cevap) => {
    try {
        const { email, password } = istek.body;

        if (!email || !password) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "E-posta ve şifre gerekli."
            });
        }

        const [satirlar] = await db.query(
            `SELECT
                e.id,
                e.first_name,
                e.last_name,
                e.department_id,
                e.password_hash,
                d.name AS departman
             FROM employees e
             JOIN departments d ON d.id = e.department_id
             WHERE e.email = ?`,
            [email]
        );

        const kisi = satirlar[0];

        const sifreDogru =
            kisi && await bcrypt.compare(password, kisi.password_hash);

        if (!sifreDogru) {
            return cevap.status(401).json({
                basarili: false,
                mesaj: "E-posta veya şifre hatalı."
            });
        }

        const kullanici = {
            id: kisi.id,
            ad: kisi.first_name,
            soyad: kisi.last_name,
            departman_id: kisi.department_id,
            departman: kisi.departman,
            admin: kisi.departman === "Yönetici"
        };

        istek.session.kullanici = kullanici;

        cevap.json({
            basarili: true,
            kullanici
        });

    } catch (hata) {
        console.error("Giriş hatası:", hata.message);

        cevap.status(500).json({
            basarili: false,
            mesaj: "Sunucu hatası. MySQL bağlantısını kontrol edin."
        });
    }
});





app.post("/api/logout", (istek, cevap) => {
    istek.session.destroy(() => {
        cevap.clearCookie("connect.sid");
        cevap.json({ basarili: true });
    });
});





app.get("/api/departments", girisGerekli, async (istek, cevap) => {
    try {
        const [satirlar] = await db.query(
            "SELECT id, name FROM departments ORDER BY name"
        );

        cevap.json({
            basarili: true,
            departmanlar: satirlar
        });

    } catch (hata) {
        console.error("Departman listesi hatası:", hata.message);

        cevap.status(500).json({
            basarili: false,
            mesaj: "Departmanlar alınamadı."
        });
    }
});






app.get("/api/employees", girisGerekli, async (istek, cevap) => {
    try {
        const [satirlar] = await db.query(
            `SELECT
                e.id,
                e.first_name,
                e.last_name,
                e.first_name AS ad,
                e.last_name AS soyad,
                e.email,
                e.phone AS telefon,
                e.skills AS yetenekler,
                e.department_id AS departman_id,
                d.name AS departman
             FROM employees e
             JOIN departments d ON d.id = e.department_id
             ORDER BY e.first_name, e.last_name`
        );

        cevap.json({
            basarili: true,
            calisanlar: satirlar
        });

    } catch (hata) {
        console.error("Çalışan listesi hatası:", hata.message);

        cevap.status(500).json({
            basarili: false,
            mesaj: "Çalışanlar alınamadı."
        });
    }
});

app.get("/api/task-assignees", girisGerekli, async (istek, cevap) => {
    try {
        const [calisanlar] = await db.query(
            `SELECT id, first_name, last_name
             FROM employees
             ORDER BY first_name, last_name`
        );

        cevap.json({
            basarili: true,
            calisanlar
        });
    } catch (hata) {
        console.error("Görev atanabilecek çalışanlar alınamadı:", hata.message);

        cevap.status(500).json({
            basarili: false,
            mesaj: "Görev atanabilecek çalışanlar alınamadı."
        });
    }
});


app.post("/api/employees", yoneticiGerekli, async (istek, cevap) => {
    try {
        const c = alanlariHazirla(istek.body);
        const hata = alanHatasi(c, true);

        if (hata) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: hata
            });
        }

        const hash = await bcrypt.hash(c.sifre, 10);

        await db.query(
            `INSERT INTO employees
                (first_name, last_name, email, phone, skills, department_id, password_hash)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                c.ad,
                c.soyad,
                c.email,
                c.telefon || null,
                c.yetenekler || null,
                c.departmanId,
                hash
            ]
        );

        cevap.status(201).json({
            basarili: true,
            mesaj: "Çalışan eklendi."
        });

    } catch (hata) {
        if (hata.code === "ER_DUP_ENTRY") {
            return cevap.status(409).json({
                basarili: false,
                mesaj: "Bu e-posta adresi zaten kayıtlı."
            });
        }

        if (hata.code === "ER_NO_REFERENCED_ROW_2") {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Seçilen departman bulunamadı."
            });
        }

        console.error("Çalışan ekleme hatası:", hata.message);

        cevap.status(500).json({
            basarili: false,
            mesaj: "Çalışan eklenemedi."
        });
    }
});


app.put("/api/employees/:id", girisGerekli, async (istek, cevap) => {
    try {
        const id = Number(istek.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Geçersiz çalışan."
            });
        }

        const c = alanlariHazirla(istek.body);
        const benimBilgim = istek.session.kullanici;
        const kendisi = id === benimBilgim.id;

        if (!benimBilgim.admin && !kendisi) {
            return cevap.status(403).json({
                basarili: false,
                mesaj: "Başka bir çalışanın bilgilerini değiştiremezsiniz."
            });
        }

        const hata = alanHatasi(c, false);

        if (hata) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: hata
            });
        }

        const [varMi] = await db.query(
            "SELECT id, department_id FROM employees WHERE id = ?",
            [id]
        );

        if (varMi.length === 0) {
            return cevap.status(404).json({
                basarili: false,
                mesaj: "Çalışan bulunamadı."
            });
        }

        if (!benimBilgim.admin && kendisi) {
            const mevcutDepartmanId = varMi[0].department_id;

            if (c.sifre) {
                const hash = await bcrypt.hash(c.sifre, 10);
                await db.query(
                    `UPDATE employees
                     SET email = ?, phone = ?, department_id = ?, password_hash = ?
                     WHERE id = ?`,
                    [c.email, c.telefon || null, mevcutDepartmanId, hash, id]
                );
            } else {
                await db.query(
                    `UPDATE employees
                     SET email = ?, phone = ?, department_id = ?
                     WHERE id = ?`,
                    [c.email, c.telefon || null, mevcutDepartmanId, id]
                );
            }

        } else if (c.sifre) {
            const hash = await bcrypt.hash(c.sifre, 10);

            await db.query(
                `UPDATE employees
                 SET first_name = ?, last_name = ?, email = ?,
                     phone = ?, skills = ?, department_id = ?, password_hash = ?
                 WHERE id = ?`,
                [
                    c.ad,
                    c.soyad,
                    c.email,
                    c.telefon || null,
                    c.yetenekler || null,
                    c.departmanId,
                    hash,
                    id
                ]
            );

        } else {
            await db.query(
                `UPDATE employees
                 SET first_name = ?, last_name = ?, email = ?,
                     phone = ?, skills = ?, department_id = ?
                 WHERE id = ?`,
                [
                    c.ad,
                    c.soyad,
                    c.email,
                    c.telefon || null,
                    c.yetenekler || null,
                    c.departmanId,
                    id
                ]
            );
        }

        const yanit = {
            basarili: true,
            mesaj: "Çalışan güncellendi."
        };

        if (kendisi) {
            istek.session.kullanici.ad = c.ad;
            istek.session.kullanici.soyad = c.soyad;
            const [mevcutKayit] = await db.query(
                "SELECT department_id FROM employees WHERE id = ?",
                [id]
            );
            if (mevcutKayit.length > 0) {
                istek.session.kullanici.departman_id =
                    mevcutKayit[0].department_id;
            }
            const [departmanSatiri] = await db.query(
                "SELECT name FROM departments WHERE id = ?",
                [istek.session.kullanici.departman_id]
            );
            if (departmanSatiri.length > 0) {
                istek.session.kullanici.departman = departmanSatiri[0].name;
                if (benimBilgim.admin) {
                    istek.session.kullanici.admin =
                        departmanSatiri[0].name === "Yönetici";
                }
            }
            yanit.kullanici = istek.session.kullanici;
        }

        cevap.json(yanit);

    } catch (hata) {
        if (hata.code === "ER_DUP_ENTRY") {
            return cevap.status(409).json({
                basarili: false,
                mesaj: "Bu e-posta adresi başka bir çalışanda kayıtlı."
            });
        }

        if (hata.code === "ER_NO_REFERENCED_ROW_2") {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Seçilen departman bulunamadı."
            });
        }

        console.error("Çalışan güncelleme hatası:", hata.message);

        cevap.status(500).json({
            basarili: false,
            mesaj: "Çalışan güncellenemedi."
        });
    }
});


app.delete("/api/employees/:id", yoneticiGerekli, async (istek, cevap) => {
    try {
        const id = Number(istek.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Geçersiz çalışan."
            });
        }

        if (id === istek.session.kullanici.id) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Kendi hesabınızı silemezsiniz."
            });
        }

        const [sonuc] = await db.query(
            "DELETE FROM employees WHERE id = ?",
            [id]
        );

        if (sonuc.affectedRows === 0) {
            return cevap.status(404).json({
                basarili: false,
                mesaj: "Çalışan bulunamadı."
            });
        }

        cevap.json({
            basarili: true,
            mesaj: "Çalışan silindi."
        });

    } catch (hata) {
        if (hata.code === "ER_ROW_IS_REFERENCED_2") {
            return cevap.status(409).json({
                basarili: false,
                mesaj: "Bu çalışanla ilişkili görevler var. Önce görevleri silin ya da başka birine atayın."
            });
        }

        console.error("Çalışan silme hatası:", hata.message);

        cevap.status(500).json({
            basarili: false,
            mesaj: "Çalışan silinemedi."
        });
    }
});


app.get("/api/tasks", girisGerekli, async (istek, cevap) => {
    try {
        const [gorevler] = await db.query(`
            SELECT
                t.id,
                t.title,
                t.description,
                t.parent_task_id,
                ust.title AS ust_gorev_basligi,
                t.assigned_to,
                t.assigned_by,
                t.status,
                t.priority,
                t.due_date
            FROM tasks t
            LEFT JOIN tasks ust ON ust.id = t.parent_task_id
            ORDER BY
                CASE t.priority
                    WHEN 'Yüksek' THEN 0
                    WHEN 'Orta' THEN 1
                    WHEN 'Düşük' THEN 2
                    ELSE 1
                END,
                t.due_date IS NULL,
                t.due_date ASC
        `);

        const gorevHaritasi = new Map(
            gorevler.map((gorev) => [
                gorev.id,
                {
                    ...gorev,
                    assigned_employee_ids: [],
                    assigned_department_ids: [],
                    atananlar: [],
                    departmanlar: []
                }
            ])
        );

        if (gorevler.length > 0) {
            const gorevIdleri = gorevler.map((gorev) => gorev.id);
            const [atananlar] = await db.query(
                `SELECT
                    ta.task_id,
                    e.id AS employee_id,
                    CONCAT(e.first_name, ' ', e.last_name) AS employee_name
                 FROM task_assignees ta
                 JOIN employees e ON e.id = ta.employee_id
                 WHERE ta.task_id IN (?)`,
                [gorevIdleri]
            );
            const [departmanlar] = await db.query(
                `SELECT
                    td.task_id,
                    d.id AS department_id,
                    d.name AS department_name
                 FROM task_departments td
                 JOIN departments d ON d.id = td.department_id
                 WHERE td.task_id IN (?)`,
                [gorevIdleri]
            );

            atananlar.forEach((atanan) => {
                const gorev = gorevHaritasi.get(atanan.task_id);
                gorev.assigned_employee_ids.push(atanan.employee_id);
                gorev.atananlar.push(atanan.employee_name);
            });

            departmanlar.forEach((departman) => {
                const gorev = gorevHaritasi.get(departman.task_id);
                gorev.assigned_department_ids.push(departman.department_id);
                gorev.departmanlar.push(departman.department_name);
            });
        }

        cevap.json({
            basarili: true,
            gorevler: [...gorevHaritasi.values()]
        });

    } catch (hata) {
        console.error("Görev listeleme hatası:", hata.message);

        cevap.status(500).json({
            basarili: false,
            mesaj: "Görevler alınamadı."
        });
    }
});


app.post("/api/tasks", girisGerekli, async (istek, cevap) => {
    try {
        const {
            title,
            description,
            parent_task_id,
            assigned_employee_ids,
            assigned_department_ids,
            due_date,
            status,
            priority
        } = istek.body;

        const baslik = String(title ?? "").trim();
        const aciklama = String(description ?? "").trim();
        const ustGorev = opsiyonelIdHazirla(parent_task_id);
        const calisanIdleri = idListesiHazirla(assigned_employee_ids);
        const departmanIdleri = idListesiHazirla(assigned_department_ids);
        const durum = status || "Bekliyor";
        const oncelik = priority || "Orta";

        if (!baslik) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Görev başlığı zorunludur."
            });
        }

        if (baslik.length > 150) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Görev başlığı en fazla 150 karakter olabilir."
            });
        }

        if (!ustGorev.gecerli) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Geçerli bir üst görev seçin."
            });
        }

        if (!calisanIdleri || calisanIdleri.length === 0) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "En az bir çalışan seçmelisiniz."
            });
        }

        if (!departmanIdleri || departmanIdleri.length === 0) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "En az bir departman seçmelisiniz."
            });
        }

        if (!GOREV_DURUMLARI.includes(durum)) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Geçersiz görev durumu."
            });
        }

        if (!GOREV_ONCELIKLERI.includes(oncelik)) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Geçersiz görev önceliği."
            });
        }

        const baglanti = await db.getConnection();

        try {
            await baglanti.beginTransaction();

            const [sonuc] = await baglanti.query(
                `INSERT INTO tasks
                    (title, description, parent_task_id, assigned_to, assigned_by, status, priority, due_date)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    baslik,
                    aciklama || null,
                    ustGorev.id,
                    calisanIdleri[0],
                    istek.session.kullanici.id,
                    durum,
                    oncelik,
                    due_date || null
                ]
            );

            for (const calisanId of calisanIdleri) {
                await baglanti.query(
                    "INSERT INTO task_assignees (task_id, employee_id) VALUES (?, ?)",
                    [sonuc.insertId, calisanId]
                );
            }

            for (const departmanId of departmanIdleri) {
                await baglanti.query(
                    "INSERT INTO task_departments (task_id, department_id) VALUES (?, ?)",
                    [sonuc.insertId, departmanId]
                );
            }

            await baglanti.commit();
        } catch (hata) {
            await baglanti.rollback();
            throw hata;
        } finally {
            baglanti.release();
        }

        cevap.status(201).json({
            basarili: true,
            mesaj: "Görev eklendi."
        });

    } catch (hata) {
        if (hata.code === "ER_NO_REFERENCED_ROW_2") {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Seçilen çalışan, departman veya üst görev bulunamadı."
            });
        }

        console.error("Görev ekleme hatası:", hata.message);

        cevap.status(500).json({
            basarili: false,
            mesaj: "Görev eklenemedi."
        });
    }
});


app.put("/api/tasks/:id", girisGerekli, async (istek, cevap) => {
    try {
        const id = Number(istek.params.id);
        const kullanici = istek.session.kullanici;

        if (!Number.isInteger(id) || id <= 0) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Geçersiz görev."
            });
        }

        const [gorevSatirlari] = await db.query(
            "SELECT * FROM tasks WHERE id = ?",
            [id]
        );

        if (gorevSatirlari.length === 0) {
            return cevap.status(404).json({
                basarili: false,
                mesaj: "Görev bulunamadı."
            });
        }

        const mevcutGorev = gorevSatirlari[0];

        const goreviAtayan = Number(mevcutGorev.assigned_by) === Number(kullanici.id);

        
        if (kullanici.admin || goreviAtayan) {
            const {
                title,
                description,
                parent_task_id,
                assigned_employee_ids,
                assigned_department_ids,
                due_date,
                status,
                priority
            } = istek.body;

            const baslik = String(title ?? "").trim();
            const aciklama = String(description ?? "").trim();
            const ustGorev = opsiyonelIdHazirla(parent_task_id);
            const calisanIdleri = idListesiHazirla(assigned_employee_ids);
            const departmanIdleri = idListesiHazirla(assigned_department_ids);
            const oncelik = priority || mevcutGorev.priority || "Orta";

            if (!baslik) {
                return cevap.status(400).json({
                    basarili: false,
                    mesaj: "Görev başlığı zorunludur."
                });
            }

            if (baslik.length > 150) {
                return cevap.status(400).json({
                    basarili: false,
                    mesaj: "Görev başlığı en fazla 150 karakter olabilir."
                });
            }

            if (!ustGorev.gecerli) {
                return cevap.status(400).json({
                    basarili: false,
                    mesaj: "Geçerli bir üst görev seçin."
                });
            }

            if (
                ustGorev.id !== null &&
                await gorevHiyerarsisiDonguluMu(ustGorev.id, id)
            ) {
                return cevap.status(400).json({
                    basarili: false,
                    mesaj: "Bir görev kendisinin veya alt görevinin üst görevi olamaz."
                });
            }

            if (!calisanIdleri || calisanIdleri.length === 0) {
                return cevap.status(400).json({
                    basarili: false,
                    mesaj: "En az bir çalışan seçmelisiniz."
                });
            }

            if (!departmanIdleri || departmanIdleri.length === 0) {
                return cevap.status(400).json({
                    basarili: false,
                    mesaj: "En az bir departman seçmelisiniz."
                });
            }

            if (!GOREV_DURUMLARI.includes(status)) {
                return cevap.status(400).json({
                    basarili: false,
                    mesaj: "Geçersiz görev durumu."
                });
            }

            if (!GOREV_ONCELIKLERI.includes(oncelik)) {
                return cevap.status(400).json({
                    basarili: false,
                    mesaj: "Geçersiz görev önceliği."
                });
            }

            const baglanti = await db.getConnection();

            try {
                await baglanti.beginTransaction();
                await baglanti.query(
                    `UPDATE tasks
                     SET title = ?, description = ?, parent_task_id = ?, assigned_to = ?,
                         status = ?, priority = ?, due_date = ?
                     WHERE id = ?`,
                    [
                        baslik,
                        aciklama || null,
                        ustGorev.id,
                        calisanIdleri[0],
                        status,
                        oncelik,
                        due_date || null,
                        id
                    ]
                );
                await baglanti.query(
                    "DELETE FROM task_assignees WHERE task_id = ?",
                    [id]
                );
                await baglanti.query(
                    "DELETE FROM task_departments WHERE task_id = ?",
                    [id]
                );

                for (const calisanId of calisanIdleri) {
                    await baglanti.query(
                        "INSERT INTO task_assignees (task_id, employee_id) VALUES (?, ?)",
                        [id, calisanId]
                    );
                }

                for (const departmanId of departmanIdleri) {
                    await baglanti.query(
                        "INSERT INTO task_departments (task_id, department_id) VALUES (?, ?)",
                        [id, departmanId]
                    );
                }

                await baglanti.commit();
            } catch (hata) {
                await baglanti.rollback();
                throw hata;
            } finally {
                baglanti.release();
            }

            return cevap.json({
                basarili: true,
                mesaj: "Görev güncellendi."
            });
        }

        
        const [atanmaKayitlari] = await db.query(
            "SELECT 1 FROM task_assignees WHERE task_id = ? AND employee_id = ?",
            [id, kullanici.id]
        );

        if (atanmaKayitlari.length === 0) {
            return cevap.status(403).json({
                basarili: false,
                mesaj: "Bu görevi güncelleme yetkiniz yok."
            });
        }

        const yeniDurum = istek.body.status;

        if (!GOREV_DURUMLARI.includes(yeniDurum)) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Geçersiz görev durumu."
            });
        }

        await db.query(
            "UPDATE tasks SET status = ? WHERE id = ?",
            [yeniDurum, id]
        );

        cevap.json({
            basarili: true,
            mesaj: "Görev durumu güncellendi."
        });

    } catch (hata) {
        if (hata.code === "ER_NO_REFERENCED_ROW_2") {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Seçilen çalışan, departman veya üst görev bulunamadı."
            });
        }

        console.error("Görev güncelleme hatası:", hata.message);

        cevap.status(500).json({
            basarili: false,
            mesaj: "Görev güncellenemedi."
        });
    }
});


app.delete("/api/tasks/:id", yoneticiGerekli, async (istek, cevap) => {
    try {
        const id = Number(istek.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return cevap.status(400).json({
                basarili: false,
                mesaj: "Geçersiz görev."
            });
        }

        const [sonuc] = await db.query(
            "DELETE FROM tasks WHERE id = ?",
            [id]
        );

        if (sonuc.affectedRows === 0) {
            return cevap.status(404).json({
                basarili: false,
                mesaj: "Görev bulunamadı."
            });
        }

        cevap.json({
            basarili: true,
            mesaj: "Görev silindi."
        });

    } catch (hata) {
        console.error("Görev silme hatası:", hata.message);

        cevap.status(500).json({
            basarili: false,
            mesaj: "Görev silinemedi."
        });
    }
});






app.get("/api/dashboard", girisGerekli, async (istek, cevap) => {
    cevap.set("Cache-Control", "no-store");

    try {
        const kullanici = istek.session.kullanici;
        const sadeceKendiGorevleri =
            !kullanici.admin || istek.query.kapsam === "mine";

        
        const [calisanSayisi] = await db.query(
            "SELECT COUNT(*) AS toplam FROM employees"
        );

        let yetenekKosulu = "";
        const yetenekParametreleri = [];

        if (!kullanici.admin) {
            yetenekKosulu = " AND id = ?";
            yetenekParametreleri.push(kullanici.id);
        }

        const [calisanYetenekleri] = await db.query(
            `SELECT first_name AS ad, last_name AS soyad, skills AS yetenekler
             FROM employees
             WHERE skills IS NOT NULL AND TRIM(skills) <> ''
             ${yetenekKosulu}
             ORDER BY first_name, last_name`,
            yetenekParametreleri
        );

        
        let kosul = "";
        const parametreler = [];

        if (sadeceKendiGorevleri) {
            kosul = ` WHERE EXISTS (
                SELECT 1
                FROM task_assignees ta
                WHERE ta.task_id = tasks.id AND ta.employee_id = ?
            )`;
            parametreler.push(kullanici.id);
        }

        
        const [gorevSayilari] = await db.query(
            `SELECT
                COUNT(*) AS toplam,
                COALESCE(SUM(status = 'Bekliyor'), 0) AS bekleyen,
                COALESCE(SUM(status = 'Devam Ediyor'), 0) AS devamEden,
                COALESCE(SUM(status = 'Tamamlandı'), 0) AS tamamlanan,
                COALESCE(SUM(
                    due_date < CURDATE()
                    AND status != 'Tamamlandı'
                ), 0) AS geciken
             FROM tasks
             ${kosul}`,
            parametreler
        );

        
        let yaklasanKosul = " WHERE t.status <> 'Tamamlandı'";
        const yaklasanParametreler = [];

        if (sadeceKendiGorevleri) {
            yaklasanKosul += ` AND EXISTS (
                SELECT 1
                FROM task_assignees ta
                WHERE ta.task_id = t.id AND ta.employee_id = ?
            )`;
            yaklasanParametreler.push(kullanici.id);
        }

        const [yaklasanGorevler] = await db.query(
            `SELECT
                t.title AS baslik,
                t.status AS durum,
                t.due_date AS bitisTarihi,
                (
                    SELECT GROUP_CONCAT(
                        CONCAT(e.first_name, ' ', e.last_name)
                        ORDER BY e.first_name, e.last_name
                        SEPARATOR ', '
                    )
                    FROM task_assignees ta
                    JOIN employees e ON e.id = ta.employee_id
                    WHERE ta.task_id = t.id
                ) AS atanan
             FROM tasks t
             ${yaklasanKosul}
             ORDER BY
                t.due_date IS NULL,
                t.due_date ASC
             LIMIT 5`,
            yaklasanParametreler
        );

        const gorev = gorevSayilari[0];

        cevap.json({
            basarili: true,
            toplamCalisan: calisanSayisi[0].toplam,
            toplamGorev: gorev.toplam,
            bekleyen: gorev.bekleyen,
            devamEden: gorev.devamEden,
            tamamlanan: gorev.tamamlanan,
            geciken: gorev.geciken,
            yaklasanGorevler,
            calisanYetenekleri
        });

    } catch (hata) {
        console.error("Ana sayfa verileri hatası:", hata.message);

        cevap.status(500).json({
            basarili: false,
            mesaj: "Ana sayfa verileri alınamadı."
        });
    }
});





async function veritabaniniHazirla() {
    const [yetenekSutunu] = await db.query(
        "SHOW COLUMNS FROM employees LIKE 'skills'"
    );

    if (yetenekSutunu.length === 0) {
        await db.query(
            "ALTER TABLE employees ADD COLUMN skills VARCHAR(500) NULL AFTER phone"
        );
        console.log("Çalışan yetenekleri alanı veritabanına eklendi.");
    }

    const [sutunlar] = await db.query(
        "SHOW COLUMNS FROM tasks LIKE 'priority'"
    );

    if (sutunlar.length === 0) {
        await db.query(
            "ALTER TABLE tasks ADD COLUMN priority VARCHAR(20) NOT NULL DEFAULT 'Orta' AFTER status"
        );
        console.log("Görev önceliği alanı veritabanına eklendi.");
    }

    const [atananTablosu] = await db.query(
        `SELECT 1 FROM information_schema.tables
         WHERE table_schema = DATABASE() AND table_name = 'task_assignees'`
    );

    await db.query(`
        CREATE TABLE IF NOT EXISTS task_assignees (
            task_id INT NOT NULL,
            employee_id INT NOT NULL,
            PRIMARY KEY (task_id, employee_id),
            KEY employee_id (employee_id),
            CONSTRAINT fk_task_assignees_task
                FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE CASCADE,
            CONSTRAINT fk_task_assignees_employee
                FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE CASCADE
        ) ENGINE=InnoDB
    `);

    const [departmanTablosu] = await db.query(
        `SELECT 1 FROM information_schema.tables
         WHERE table_schema = DATABASE() AND table_name = 'task_departments'`
    );

    await db.query(`
        CREATE TABLE IF NOT EXISTS task_departments (
            task_id INT NOT NULL,
            department_id INT NOT NULL,
            PRIMARY KEY (task_id, department_id),
            KEY department_id (department_id),
            CONSTRAINT fk_task_departments_task
                FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE CASCADE,
            CONSTRAINT fk_task_departments_department
                FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE CASCADE
        ) ENGINE=InnoDB
    `);

    if (atananTablosu.length === 0) {
        await db.query(
            `INSERT IGNORE INTO task_assignees (task_id, employee_id)
             SELECT id, assigned_to FROM tasks`
        );
    }

    if (departmanTablosu.length === 0) {
        await db.query(
            `INSERT IGNORE INTO task_departments (task_id, department_id)
             SELECT t.id, e.department_id
             FROM tasks t
             JOIN employees e ON e.id = t.assigned_to`
        );
    }

    const [ustGorevSutunu] = await db.query(
        "SHOW COLUMNS FROM tasks LIKE 'parent_task_id'"
    );

    if (ustGorevSutunu.length === 0) {
        await db.query(`
            ALTER TABLE tasks
            ADD COLUMN parent_task_id INT NULL,
            ADD KEY parent_task_id (parent_task_id),
            ADD CONSTRAINT fk_tasks_parent_task
                FOREIGN KEY (parent_task_id) REFERENCES tasks (id)
                ON DELETE SET NULL
        `);
        console.log("Görev üst görev ilişkisi veritabanına eklendi.");
    }
}

veritabaniniHazirla()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Sunucu çalışıyor: http://localhost:${PORT}`);
        });
    })
    .catch(async (hata) => {
        console.error("Sunucu başlatılamadı:", hata.message);
        await db.end();
        process.exitCode = 1;
    });