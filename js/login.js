








const API_ADRESI = "http://localhost:3000";


const form = document.getElementById("login-form");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const errorBox = document.getElementById("error-message");


function showMessage(text, type) {
    errorBox.textContent = text;
    errorBox.className = "alert " + (type === "success" ? "alert-success" : "alert-error");
    errorBox.hidden = false;
}

function hideMessage() {
    errorBox.hidden = true;
}


function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}


form.addEventListener("submit", async function (event) {
    event.preventDefault(); 
    hideMessage();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    
    if (email === "" || password === "") {
        showMessage("Lütfen e-posta ve şifrenizi girin.", "error");
        return;
    }

    if (!isValidEmail(email)) {
        showMessage("Lütfen geçerli bir e-posta adresi girin.", "error");
        emailInput.focus();
        return;
    }

    
    try {
        const response = await fetch(API_ADRESI + "/api/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: email, password: password }),
        });

        const data = await response.json(); 

        
        if (!data.basarili) {
            showMessage(data.mesaj, "error"); 
            return;
        }

        
        sessionStorage.setItem("kullanici", JSON.stringify(data.kullanici));
        window.location.href = "dashboard.html";

        
    } catch (error) {
        showMessage("Sunucuya ulaşılamadı. Sunucunun çalıştığından emin olun.", "error");
    }
});
