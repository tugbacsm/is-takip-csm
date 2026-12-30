





const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

const ornekKisiler = [
    
    ["Ayşe", "Yılmaz", "admin@sirket.com", "0532 111 11 11", "Yönetici", "admin123"],
    ["Mehmet", "Demir", "mehmet@sirket.com", "0533 222 22 22", "Yazılım", "calisan123"],
    ["Zeynep", "Kaya", "zeynep@sirket.com", "0534 333 33 33", "İnsan Kaynakları", "calisan123"],
];

async function calistir() {
    const db = await mysql.createConnection({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
    });

    for (const [ad, soyad, eposta, telefon, departman, sifre] of ornekKisiler) {
        const hash = await bcrypt.hash(sifre, 10);

        
        await db.query(
            `INSERT INTO employees (first_name, last_name, email, phone, department_id, password_hash)
             VALUES (?, ?, ?, ?, (SELECT id FROM departments WHERE name = ?), ?)
             ON DUPLICATE KEY UPDATE
               first_name = VALUES(first_name), last_name = VALUES(last_name), phone = VALUES(phone),
               department_id = VALUES(department_id), password_hash = VALUES(password_hash)`,
            [ad, soyad, eposta, telefon, departman, hash]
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