





const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

const departmanlar = ["Yönetici", "Yazılım", "İnsan Kaynakları", "Muhasebe", "Satış"];

const ornekKisiler = [
    ["Örnek", "Yönetici", "ornek.yonetici@example.com", "Yönetici", process.env.SEED_ADMIN_PASSWORD],
    ["Örnek", "Çalışan", "ornek.calisan@example.com", "Yazılım", process.env.SEED_EMPLOYEE_PASSWORD],
];

async function calistir() {
    if (!process.env.SEED_ADMIN_PASSWORD || !process.env.SEED_EMPLOYEE_PASSWORD) {
        throw new Error(
            "SEED_ADMIN_PASSWORD ve SEED_EMPLOYEE_PASSWORD değişkenleri .env dosyasında tanımlanmalıdır."
        );
    }

    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
    });

    for (const departman of departmanlar) {
        await db.query(
            "INSERT IGNORE INTO departments (name) VALUES (?)",
            [departman]
        );
    }

    for (const [ad, soyad, eposta, departman, sifre] of ornekKisiler) {
        const hash = await bcrypt.hash(sifre, 10);

        await db.query(
            `INSERT INTO employees (first_name, last_name, email, department_id, password_hash)
             VALUES (?, ?, ?, (SELECT id FROM departments WHERE name = ?), ?)
             ON DUPLICATE KEY UPDATE
               first_name = VALUES(first_name), last_name = VALUES(last_name),
               department_id = VALUES(department_id), password_hash = VALUES(password_hash)`,
            [ad, soyad, eposta, departman, hash]
        );
        console.log("Eklendi:", ad, soyad, "-", departman);
    }

    await db.end();
    console.log("Örnek kişiler hazır.");
}

calistir().catch((hata) => {
    console.error("Hata:", hata.message);
    process.exit(1);
});
