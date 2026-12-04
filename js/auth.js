const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");
const togglePassword = document.getElementById("togglePassword");
const passwordField = document.getElementById("password");

// Tombol tampil/sembunyikan password
if (togglePassword && passwordField) {
    togglePassword.addEventListener("click", function () {
        const sedangTersembunyi = passwordField.type === "password";

        passwordField.type = sedangTersembunyi ? "text" : "password";

        togglePassword.classList.toggle("is-visible", sedangTersembunyi);
        togglePassword.setAttribute("aria-pressed", String(sedangTersembunyi));
        togglePassword.setAttribute(
            "aria-label",
            sedangTersembunyi ? "Sembunyikan password" : "Tampilkan password"
        );
    });
}

// Memeriksa apakah pengguna sudah memiliki session
async function checkSession() {
    try {
        const response = await apiRequest("/api/me");

        if (response.ok) {
            redirectByRole(response.data);
        }
    } catch (error) {
        console.error("Gagal memeriksa session:", error);
    }
}

// Mengarahkan pengguna berdasarkan role
function redirectByRole(responseData) {
    const user =
        responseData.user ||
        responseData.data?.user ||
        responseData.data ||
        responseData;

    if (user.role === "admin") {
        window.location.href = "dashboard-admin.html";
    } else if (user.role === "anggota") {
        window.location.href = "dashboard-anggota.html";
    }
}

// Proses login
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginMessage.textContent = "";
    loginButton.disabled = true;
    loginButton.textContent = "Memproses...";

    try {
        const response = await apiRequest("/api/login", {
            method: "POST",
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        if (!response.ok) {
            loginMessage.textContent =
                response.data.message || "Email atau password salah.";

            return;
        }

        // Ambil informasi pengguna dari session
        const sessionResponse = await apiRequest("/api/me");

        if (!sessionResponse.ok) {
            loginMessage.textContent =
                "Login berhasil, tetapi session gagal diperiksa.";
            return;
        }

        redirectByRole(sessionResponse.data);

    } catch (error) {
        console.error("Login error:", error);
        loginMessage.textContent =
            "Tidak dapat terhubung ke server. Periksa koneksi backend.";
    } finally {
        loginButton.disabled = false;
        loginButton.textContent = "Masuk";
    }
});

// Jalankan pemeriksaan session ketika halaman dibuka
checkSession();
