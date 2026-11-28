async function initializeAnggotaDashboard() {
    try {
        const result = await apiRequest("/api/me");

        if (!result.ok) {
            window.location.href = "login.html";
            return;
        }

        const user =
            result.data.user ||
            result.data.data?.user ||
            result.data.data ||
            result.data;

        if (user.role !== "anggota") {
            window.location.href = "login.html";
            return;
        }

        document.getElementById("userName").textContent =
            user.nama_lengkap || "Anggota";

        document.getElementById("profileName").textContent =
            user.nama_lengkap || "-";

        document.getElementById("profileEmail").textContent =
            user.email || "-";

        document.getElementById("profileRole").textContent =
            user.role || "-";

        document.getElementById("profileStatus").textContent =
            user.status || "-";

    } catch (error) {
        alert("Tidak dapat terhubung ke server.");
    }
}

document.getElementById("logoutButton").addEventListener(
    "click",
    async () => {
        await apiRequest("/api/logout", { method: "POST" });
        window.location.href = "login.html";
    }
);

initializeAnggotaDashboard();
