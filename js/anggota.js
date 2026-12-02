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
            "Anggota";

        await loadAttendanceHistory();

    } catch (error) {
        console.error("Gagal memuat dashboard:", error);
        alert("Tidak dapat terhubung ke server.");
    }
}


// Memuat riwayat presensi anggota
async function loadAttendanceHistory() {
    const table = document.getElementById("attendanceTable");
    const message = document.getElementById("attendanceMessage");

    try {
        const result = await apiRequest("/api/presensi/saya");

        if (!result.ok) {
            table.innerHTML = `
                <tr>
                    <td colspan="6">Gagal memuat riwayat presensi.</td>
                </tr>
            `;
            return;
        }

        const attendanceList = result.data.data || [];

        if (attendanceList.length === 0) {
            table.innerHTML = `
                <tr>
                    <td colspan="6">Belum ada riwayat presensi.</td>
                </tr>
            `;
            return;
        }

        table.innerHTML = attendanceList.map(item => `
            <tr>
                <td>${item.tanggal || "-"}</td>
                <td>${item.nama_sesi || "-"}</td>
                <td>${item.nama_kegiatan || "Rutin"}</td>
                <td>
                    ${item.waktu_mulai || "-"}
                    -
                    ${item.waktu_selesai || "-"}
                </td>
                <td>${item.status_kehadiran || "-"}</td>
                <td>${item.keterangan || "-"}</td>
            </tr>
        `).join("");

    } catch (error) {
        console.error("Gagal memuat riwayat presensi:", error);

        message.textContent =
            "Terjadi kesalahan saat mengambil riwayat presensi.";

        table.innerHTML = `
            <tr>
                <td colspan="6">Riwayat presensi tidak dapat dimuat.</td>
            </tr>
        `;
    }
}


// Logout anggota
document.getElementById("logoutButton").addEventListener(
    "click",
    async () => {
        await apiRequest("/api/logout", { method: "POST" });
        window.location.href = "login.html";
    }
);


// Jalankan dashboard
initializeAnggotaDashboard();
