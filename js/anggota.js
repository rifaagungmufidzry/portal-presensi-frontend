// Mengamankan teks sebelum ditampilkan ke HTML
function escapeHTML(value) {
    return String(value ?? "-").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function getListData(result) {
    return result?.data?.data || [];
}

function formatStatus(status) {
    const labels = {
        hadir: "Hadir",
        izin: "Izin",
        sakit: "Sakit",
        alpa: "Alpa",
        dibuka: "Dibuka",
        ditutup: "Ditutup",
        aktif: "Aktif",
        nonaktif: "Nonaktif"
    };

    return labels[String(status || "").toLowerCase()] || status || "-";
}

function statusClass(status) {
    const value = String(status || "").toLowerCase();

    if (["hadir", "dibuka", "aktif"].includes(value)) return "status-success";
    if (["izin", "sakit"].includes(value)) return "status-warning";
    if (["alpa", "nonaktif"].includes(value)) return "status-danger";
    return "status-neutral";
}


// Inisialisasi dashboard anggota
async function initializeAnggotaDashboard() {
    try {
        const result = await apiRequest("/api/me");

        if (!result.ok) {
            window.location.href = "login.html";
            return;
        }

        const user = result.data.user ||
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

        document.getElementById("profilePosition").textContent =
            user.jabatan || "Anggota";

        document.getElementById("profileRole").textContent =
            user.role || "-";

        document.getElementById("profileMemberStatus").textContent =
            formatStatus(user.status_anggota || user.status_akun);

        await Promise.all([
            loadAttendanceHistory(),
            loadActivities(),
            loadAttendanceSessions()
        ]);

    } catch (error) {
        console.error("Gagal memuat dashboard:", error);
        alert("Tidak dapat terhubung ke server.");
    }
}


// Memuat riwayat dan menghitung ringkasan presensi
async function loadAttendanceHistory() {
    const table = document.getElementById("attendanceTable");
    const message = document.getElementById("attendanceMessage");

    try {
        const result = await apiRequest("/api/presensi/saya");

        if (!result.ok) {
            table.innerHTML = `
                <tr><td colspan="6">Gagal memuat riwayat presensi.</td></tr>
            `;
            return;
        }

        const attendanceList = getListData(result);

        const counts = {
            hadir: 0,
            izin: 0,
            sakit: 0,
            alpa: 0
        };

        attendanceList.forEach(item => {
            const status = String(item.status_kehadiran || "").toLowerCase();

            if (Object.prototype.hasOwnProperty.call(counts, status)) {
                counts[status]++;
            }
        });

        document.getElementById("countHadir").textContent = counts.hadir;
        document.getElementById("countIzin").textContent = counts.izin;
        document.getElementById("countSakit").textContent = counts.sakit;
        document.getElementById("countAlpa").textContent = counts.alpa;

        const total = attendanceList.length;
        const percentage = total > 0
            ? Math.round((counts.hadir / total) * 100)
            : 0;

        document.getElementById("attendancePercentage").textContent =
            `${percentage}%`;

        document.getElementById("attendanceProgress").style.width =
            `${percentage}%`;

        if (total === 0) {
            table.innerHTML = `
                <tr><td colspan="6">Belum ada riwayat presensi.</td></tr>
            `;
            return;
        }

        table.innerHTML = attendanceList.map(item => `
            <tr>
                <td>${escapeHTML(item.tanggal)}</td>
                <td>${escapeHTML(item.nama_sesi)}</td>
                <td>${escapeHTML(item.nama_kegiatan || "Rutin")}</td>
                <td>
                    ${escapeHTML(item.waktu_mulai)}
                    -
                    ${escapeHTML(item.waktu_selesai)}
                </td>
                <td>
                    <span class="member-status ${statusClass(item.status_kehadiran)}">
                        ${escapeHTML(formatStatus(item.status_kehadiran))}
                    </span>
                </td>
                <td>${escapeHTML(item.keterangan || "-")}</td>
            </tr>
        `).join("");

    } catch (error) {
        console.error("Gagal memuat riwayat presensi:", error);

        message.textContent =
            "Terjadi kesalahan saat mengambil riwayat presensi.";

        table.innerHTML = `
            <tr><td colspan="6">Riwayat presensi tidak dapat dimuat.</td></tr>
        `;
    }
}


// Memuat daftar kegiatan organisasi
async function loadActivities() {
    const container = document.getElementById("activitiesList");

    try {
        const result = await apiRequest("/api/kegiatan");

        if (!result.ok) {
            container.innerHTML =
                '<p class="empty-state">Kegiatan belum dapat dimuat.</p>';
            return;
        }

        const activities = getListData(result);

        if (!activities.length) {
            container.innerHTML =
                '<p class="empty-state">Belum ada kegiatan organisasi.</p>';
            return;
        }

        container.innerHTML = activities.map(item => `
            <article class="member-info-card">
                <div class="member-info-heading">
                    <h3>${escapeHTML(item.nama_kegiatan)}</h3>
                    <span class="member-status status-neutral">
                        ${escapeHTML(formatStatus(item.status))}
                    </span>
                </div>
                <p>${escapeHTML(item.deskripsi || "Tidak ada deskripsi kegiatan.")}</p>
                <div class="member-info-meta">
                    <span>📅 ${escapeHTML(item.tanggal_mulai || item.tanggal || "-")}</span>
                    <span>📍 ${escapeHTML(item.lokasi || "-")}</span>
                </div>
            </article>
        `).join("");

    } catch (error) {
        console.error("Gagal memuat kegiatan:", error);
        container.innerHTML =
            '<p class="empty-state">Terjadi kesalahan saat memuat kegiatan.</p>';
    }
}


// Memuat daftar sesi presensi
async function loadAttendanceSessions() {
    const container = document.getElementById("sessionsList");

    try {
        const result = await apiRequest("/api/sesi-presensi");

        if (!result.ok) {
            container.innerHTML =
                '<p class="empty-state">Sesi presensi belum dapat dimuat.</p>';
            return;
        }

        const sessions = getListData(result);

        if (!sessions.length) {
            container.innerHTML =
                '<p class="empty-state">Belum ada sesi presensi.</p>';
            return;
        }

        container.innerHTML = sessions.map(item => `
            <article class="member-info-card">
                <div class="member-info-heading">
                    <h3>${escapeHTML(item.nama_sesi)}</h3>
                    <span class="member-status ${statusClass(item.status)}">
                        ${escapeHTML(formatStatus(item.status))}
                    </span>
                </div>
                <p>${escapeHTML(item.nama_kegiatan || "Presensi Rutin")}</p>
                <div class="member-info-meta">
                    <span>📅 ${escapeHTML(item.tanggal)}</span>
                    <span>🕒 ${escapeHTML(item.waktu_mulai)} - ${escapeHTML(item.waktu_selesai)}</span>
                </div>
            </article>
        `).join("");

    } catch (error) {
        console.error("Gagal memuat sesi presensi:", error);
        container.innerHTML =
            '<p class="empty-state">Terjadi kesalahan saat memuat sesi presensi.</p>';
    }
}


// Logout anggota
document.getElementById("logoutButton").addEventListener("click", async () => {
    await apiRequest("/api/logout", { method: "POST" });
    window.location.href = "login.html";
});


// Jalankan dashboard
initializeAnggotaDashboard();
