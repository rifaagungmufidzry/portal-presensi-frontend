const kegiatanForm = document.getElementById("kegiatanForm");
const kegiatanTable = document.getElementById("kegiatanTable");
const kegiatanMessage = document.getElementById("kegiatanMessage");
const kegiatanSaveButton = document.getElementById("kegiatanSaveButton");
const kegiatanCancelButton = document.getElementById("kegiatanCancelButton");

function escapeKegiatanHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function showKegiatanMessage(message, success = false) {
    kegiatanMessage.textContent = message;
    kegiatanMessage.style.color = success ? "green" : "red";
}

function resetKegiatanForm() {
    kegiatanForm.reset();
    document.getElementById("kegiatanId").value = "";
    kegiatanSaveButton.textContent = "Simpan Kegiatan";
    kegiatanMessage.textContent = "";
}

function formatTanggal(tanggal) {
    if (!tanggal) return "-";

    const parts = String(tanggal).slice(0, 10).split("-");
    if (parts.length !== 3) return tanggal;

    return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

async function loadKegiatan() {
    kegiatanTable.innerHTML = `
        <tr><td colspan="6">Memuat kegiatan...</td></tr>
    `;

    try {
        const result = await apiRequest("/api/kegiatan");

        if (!result.ok) {
            kegiatanTable.innerHTML = `
                <tr><td colspan="6">Gagal memuat kegiatan.</td></tr>
            `;
            return;
        }

        const kegiatanList = result.data.data || [];

        if (kegiatanList.length === 0) {
            kegiatanTable.innerHTML = `
                <tr><td colspan="6">Belum ada kegiatan.</td></tr>
            `;
            return;
        }

        kegiatanTable.innerHTML = kegiatanList.map(item => `
            <tr>
                <td>${escapeKegiatanHTML(item.nama_kegiatan)}</td>
                <td>
                    ${formatTanggal(item.tanggal_mulai)}
                    -
                    ${formatTanggal(item.tanggal_selesai)}
                </td>
                <td>
                    ${escapeKegiatanHTML(item.waktu_mulai || "-")}
                    -
                    ${escapeKegiatanHTML(item.waktu_selesai || "-")}
                </td>
                <td>${escapeKegiatanHTML(item.lokasi || "-")}</td>
                <td>${escapeKegiatanHTML(item.status)}</td>
                <td>
                    <button type="button"
                        class="edit-button"
                        onclick="editKegiatan(${Number(item.id)})">
                        Edit
                    </button>

                    <button type="button"
                        class="edit-button"
                        onclick="archiveKegiatan(${Number(item.id)})">
                        Arsipkan
                    </button>
                </td>
            </tr>
        `).join("");

    } catch (error) {
        console.error("Gagal memuat kegiatan:", error);

        kegiatanTable.innerHTML = `
            <tr><td colspan="6">Tidak dapat terhubung ke server.</td></tr>
        `;
    }
}


// Memuat daftar kegiatan yang diarsipkan
async function loadArsipKegiatan() {
    const table = document.getElementById("kegiatanArsipTable");
    table.innerHTML = '<tr><td colspan="6">Memuat arsip...</td></tr>';

    try {
        const result = await apiRequest("/api/kegiatan/arsip");

        if (!result.ok) {
            table.innerHTML = '<tr><td colspan="6">Gagal memuat arsip.</td></tr>';
            showKegiatanMessage(result.data.message || "Gagal memuat arsip.");
            return;
        }

        const items = result.data.data || [];
        if (!items.length) {
            table.innerHTML = '<tr><td colspan="6">Belum ada kegiatan yang diarsipkan.</td></tr>';
            return;
        }

        table.innerHTML = items.map(item => `
            <tr>
                <td>${escapeKegiatanHTML(item.nama_kegiatan)}</td>
                <td>${formatTanggal(item.tanggal_mulai)} - ${formatTanggal(item.tanggal_selesai)}</td>
                <td>${escapeKegiatanHTML(item.waktu_mulai || "-")} - ${escapeKegiatanHTML(item.waktu_selesai || "-")}</td>
                <td>${escapeKegiatanHTML(item.lokasi || "-")}</td>
                <td>${escapeKegiatanHTML(item.status)}</td>
                <td>
                    <button type="button" class="edit-button"
                        onclick="restoreKegiatan(${Number(item.id)})">
                        Pulihkan
                    </button>
                </td>
            </tr>
        `).join("");
    } catch (error) {
        console.error("Gagal memuat arsip:", error);
        table.innerHTML = '<tr><td colspan="6">Tidak dapat terhubung ke server.</td></tr>';
    }
}


// Mengarsipkan kegiatan
async function archiveKegiatan(id) {
    if (!confirm("Arsipkan kegiatan ini? Sesi dan riwayat presensinya tetap disimpan.")) return;

    try {
        const result = await apiRequest(`/api/kegiatan/${id}/arsip`, {
            method: "POST"
        });

        if (!result.ok) {
            showKegiatanMessage(result.data.message || "Gagal mengarsipkan kegiatan.");
            return;
        }

        showKegiatanMessage("Kegiatan berhasil diarsipkan.", true);
        await loadKegiatan();
    } catch (error) {
        console.error("Gagal mengarsipkan kegiatan:", error);
        showKegiatanMessage("Tidak dapat terhubung ke server.");
    }
}


// Memulihkan kegiatan
async function restoreKegiatan(id) {
    if (!confirm("Pulihkan kegiatan ini ke daftar kegiatan aktif?")) return;

    try {
        const result = await apiRequest(`/api/kegiatan/${id}/pulihkan`, {
            method: "POST"
        });

        if (!result.ok) {
            showKegiatanMessage(result.data.message || "Gagal memulihkan kegiatan.");
            return;
        }

        showKegiatanMessage("Kegiatan berhasil dipulihkan.", true);
        await loadArsipKegiatan();
        await loadKegiatan();
    } catch (error) {
        console.error("Gagal memulihkan kegiatan:", error);
        showKegiatanMessage("Tidak dapat terhubung ke server.");
    }
}


// Menambahkan atau memperbarui kegiatan
kegiatanForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const id = document.getElementById("kegiatanId").value;

    const data = {
        nama_kegiatan: document.getElementById("namaKegiatan").value.trim(),
        deskripsi: document.getElementById("deskripsiKegiatan").value.trim(),
        tanggal_mulai: document.getElementById("tanggalMulai").value,
        tanggal_selesai: document.getElementById("tanggalSelesai").value,
        waktu_mulai: document.getElementById("waktuMulai").value || null,
        waktu_selesai: document.getElementById("waktuSelesai").value || null,
        lokasi: document.getElementById("lokasiKegiatan").value.trim(),
        status: document.getElementById("statusKegiatan").value
    };

    kegiatanSaveButton.disabled = true;
    kegiatanSaveButton.textContent = "Menyimpan...";

    try {
        const result = await apiRequest(
            id ? `/api/kegiatan/${id}` : "/api/kegiatan",
            {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(data)
            }
        );

        if (!result.ok) {
            showKegiatanMessage(
                result.data.message || "Gagal menyimpan kegiatan."
            );
            return;
        }

        showKegiatanMessage(
            result.data.message || "Kegiatan berhasil disimpan.",
            true
        );

        resetKegiatanForm();
        await loadKegiatan();

    } catch (error) {
        console.error("Gagal menyimpan kegiatan:", error);
        showKegiatanMessage("Tidak dapat terhubung ke server.");
    } finally {
        kegiatanSaveButton.disabled = false;
        kegiatanSaveButton.textContent = "Simpan Kegiatan";
    }
});


// Mengisi form untuk mengedit kegiatan
async function editKegiatan(id) {
    try {
        const result = await apiRequest(`/api/kegiatan/${id}`);

        if (!result.ok) {
            showKegiatanMessage(
                result.data.message || "Gagal mengambil data kegiatan."
            );
            return;
        }

        const item = result.data.data;

        document.getElementById("kegiatanId").value = item.id;
        document.getElementById("namaKegiatan").value = item.nama_kegiatan || "";
        document.getElementById("deskripsiKegiatan").value = item.deskripsi || "";
        document.getElementById("tanggalMulai").value =
            String(item.tanggal_mulai || "").slice(0, 10);
        document.getElementById("tanggalSelesai").value =
            String(item.tanggal_selesai || "").slice(0, 10);
        document.getElementById("waktuMulai").value =
            String(item.waktu_mulai || "").slice(0, 5);
        document.getElementById("waktuSelesai").value =
            String(item.waktu_selesai || "").slice(0, 5);
        document.getElementById("lokasiKegiatan").value = item.lokasi || "";
        document.getElementById("statusKegiatan").value = item.status;

        kegiatanSaveButton.textContent = "Perbarui Kegiatan";
        kegiatanForm.scrollIntoView({ behavior: "smooth" });

    } catch (error) {
        console.error("Gagal mengambil kegiatan:", error);
        showKegiatanMessage("Tidak dapat terhubung ke server.");
    }
}


// Menghapus kegiatan
async function deleteKegiatan(id) {
    const yakin = confirm(
        "Yakin ingin menghapus kegiatan ini?"
    );

    if (!yakin) return;

    try {
        const result = await apiRequest(`/api/kegiatan/${id}`, {
            method: "DELETE"
        });

        if (!result.ok) {
            showKegiatanMessage(
                result.data.message ||
                "Kegiatan gagal dihapus. Mungkin masih terhubung dengan sesi presensi."
            );
            return;
        }

        showKegiatanMessage(
            result.data.message || "Kegiatan berhasil dihapus.",
            true
        );

        await loadKegiatan();

    } catch (error) {
        console.error("Gagal menghapus kegiatan:", error);
        showKegiatanMessage("Tidak dapat terhubung ke server.");
    }
}


// Tombol batal
kegiatanCancelButton.addEventListener("click", resetKegiatanForm);


// Tombol untuk membuka dan menutup daftar arsip
document.getElementById("toggleArsipButton").addEventListener("click", async function() {
    const section = document.getElementById("kegiatanArsipSection");
    section.hidden = !section.hidden;
    this.textContent = section.hidden ? "Lihat Arsip" : "Tutup Arsip";

    if (!section.hidden) {
        await loadArsipKegiatan();
    }
});


// Muat daftar kegiatan saat dashboard dibuka
loadKegiatan();
