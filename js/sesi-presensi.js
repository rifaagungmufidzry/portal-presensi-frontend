const sesiForm = document.getElementById("sesiForm");
const sesiTable = document.getElementById("sesiTable");
const sesiMessage = document.getElementById("sesiMessage");

const jenisSesi = document.getElementById("jenisSesi");
const kegiatanGroup = document.getElementById("kegiatanGroup");
const pilihKegiatan = document.getElementById("pilihKegiatan");

const sesiSaveButton = document.getElementById("sesiSaveButton");

let daftarKegiatan = [];


// Menampilkan pesan
function showSesiMessage(message, success = false) {
    sesiMessage.textContent = message;
    sesiMessage.style.color = success ? "green" : "red";
}


// Mengamankan teks sebelum ditampilkan ke HTML
function escapeSesiHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// Mengatur pilihan kegiatan
function updateJenisSesi() {
    const isKegiatan = jenisSesi.value === "kegiatan";

    kegiatanGroup.hidden = !isKegiatan;
    pilihKegiatan.required = isKegiatan;
}

jenisSesi.addEventListener("change", updateJenisSesi);


// Memuat pilihan kegiatan
async function loadPilihanKegiatan() {
    const result = await apiRequest("/api/kegiatan");

    if (!result.ok) {
        showSesiMessage("Gagal mengambil daftar kegiatan.");
        return false;
    }

    daftarKegiatan = result.data.data || [];

    pilihKegiatan.innerHTML = `
        <option value="">Pilih kegiatan</option>
        ${daftarKegiatan.map(item => `
            <option value="${Number(item.id)}">
                ${escapeSesiHTML(item.nama_kegiatan)}
            </option>
        `).join("")}
    `;

    return true;
}


// Memuat daftar sesi
async function loadSesiPresensi() {
    sesiTable.innerHTML = `
        <tr><td colspan="7">Memuat sesi presensi...</td></tr>
    `;

    try {
        const result = await apiRequest("/api/sesi-presensi");

        if (!result.ok) {
            sesiTable.innerHTML = `
                <tr><td colspan="7">Gagal memuat sesi presensi.</td></tr>
            `;
            return;
        }

        const daftarSesi = result.data.data || [];

        if (daftarSesi.length === 0) {
            sesiTable.innerHTML = `
                <tr><td colspan="7">Belum ada sesi presensi.</td></tr>
            `;
            return;
        }

        sesiTable.innerHTML = daftarSesi.map(item => {
            const statusDibuka = item.status === "dibuka";

            return `
                <tr>
                    <td>${escapeSesiHTML(item.nama_sesi)}</td>

                    <td>${escapeSesiHTML(item.jenis)}</td>

                    <td>
                        ${escapeSesiHTML(item.nama_kegiatan || "-")}
                    </td>

                    <td>${escapeSesiHTML(item.tanggal)}</td>

                    <td>
                        ${escapeSesiHTML(item.waktu_mulai || "-")}
                        -
                        ${escapeSesiHTML(item.waktu_selesai || "-")}
                    </td>

                    <td>${escapeSesiHTML(item.status)}</td>

                    <td>
                        <button type="button"
                            class="edit-button"
                            onclick="editSesi(${Number(item.id)})"
                            ${statusDibuka ? "disabled" : ""}>
                            Edit
                        </button>

                        <button type="button"
                            class="status-button ${statusDibuka ? "close-session-button" : "open-session-button"}"
                            onclick="ubahStatusSesi(${Number(item.id)}, '${statusDibuka ? "ditutup" : "dibuka"}')">
                            ${statusDibuka ? "Tutup" : "Buka"}
                        </button>

                        <button type="button"
                            class="delete-button"
                            onclick="deleteSesi(${Number(item.id)})">
                            Hapus
                        </button>
                    </td>
                </tr>
            `;
        }).join("");

    } catch (error) {
        console.error("Gagal memuat sesi:", error);

        sesiTable.innerHTML = `
            <tr><td colspan="7">Tidak dapat terhubung ke server.</td></tr>
        `;
    }
}


// Reset form
function resetSesiForm() {
    sesiForm.reset();

    document.getElementById("sesiId").value = "";

    sesiSaveButton.textContent = "Buat Sesi";

    updateJenisSesi();
    showSesiMessage("");
}


// Membuat atau memperbarui sesi
sesiForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const id = document.getElementById("sesiId").value;

    const jenis = jenisSesi.value;

    const data = {
        jenis: jenis,
        nama_sesi: document.getElementById("namaSesi").value.trim(),
        tanggal: document.getElementById("tanggalSesi").value,
        waktu_mulai: document.getElementById("waktuMulaiSesi").value || null,
        waktu_selesai: document.getElementById("waktuSelesaiSesi").value || null,
        kegiatan_id: jenis === "kegiatan"
            ? Number(pilihKegiatan.value)
            : null
    };

    sesiSaveButton.disabled = true;
    sesiSaveButton.textContent = "Menyimpan...";

    try {
        const result = await apiRequest(
            id ? `/api/sesi-presensi/${id}` : "/api/sesi-presensi",
            {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(data)
            }
        );

        if (!result.ok) {
            showSesiMessage(
                result.data.message || "Gagal menyimpan sesi."
            );
            return;
        }

        resetSesiForm();

        showSesiMessage(
            result.data.message || "Sesi berhasil disimpan.",
            true
        );

        await loadSesiPresensi();

    } catch (error) {
        console.error("Gagal menyimpan sesi:", error);
        showSesiMessage("Tidak dapat terhubung ke server.");
    } finally {
        sesiSaveButton.disabled = false;
        sesiSaveButton.textContent = "Buat Sesi";
    }
});


// Mengedit sesi
async function editSesi(id) {
    try {
        const result = await apiRequest(`/api/sesi-presensi/${id}`);

        if (!result.ok) {
            showSesiMessage(
                result.data.message || "Gagal mengambil data sesi."
            );
            return;
        }

        const item = result.data.data;

        if (item.status === "dibuka") {
            showSesiMessage("Tutup sesi terlebih dahulu sebelum mengedit.");
            return;
        }

        document.getElementById("sesiId").value = item.id;

        jenisSesi.value = item.jenis;
        updateJenisSesi();

        pilihKegiatan.value = item.kegiatan_id || "";

        document.getElementById("namaSesi").value =
            item.nama_sesi || "";

        document.getElementById("tanggalSesi").value =
            String(item.tanggal || "").slice(0, 10);

        document.getElementById("waktuMulaiSesi").value =
            String(item.waktu_mulai || "").slice(0, 5);

        document.getElementById("waktuSelesaiSesi").value =
            String(item.waktu_selesai || "").slice(0, 5);

        sesiSaveButton.textContent = "Perbarui Sesi";

        sesiForm.scrollIntoView({ behavior: "smooth" });

    } catch (error) {
        console.error("Gagal mengambil sesi:", error);
        showSesiMessage("Tidak dapat terhubung ke server.");
    }
}


// Membuka atau menutup sesi
async function ubahStatusSesi(id, status) {
    const tindakan = status === "dibuka" ? "membuka" : "menutup";

    if (!confirm(`Yakin ingin ${tindakan} sesi presensi ini?`)) {
        return;
    }

    try {
        const result = await apiRequest(
            `/api/sesi-presensi/${id}/status`,
            {
                method: "PATCH",
                body: JSON.stringify({ status: status })
            }
        );

        if (!result.ok) {
            showSesiMessage(
                result.data.message || "Gagal mengubah status sesi."
            );
            return;
        }

        showSesiMessage(
            result.data.message || "Status sesi berhasil diperbarui.",
            true
        );

        await loadSesiPresensi();

    } catch (error) {
        console.error("Gagal mengubah status:", error);
        showSesiMessage("Tidak dapat terhubung ke server.");
    }
}


// Menghapus sesi
async function deleteSesi(id) {
    if (!confirm("Yakin ingin menghapus sesi presensi ini?")) {
        return;
    }

    try {
        const result = await apiRequest(
            `/api/sesi-presensi/${id}`,
            { method: "DELETE" }
        );

        if (!result.ok) {
            showSesiMessage(
                result.data.message ||
                "Sesi gagal dihapus. Periksa apakah sudah memiliki data presensi."
            );
            return;
        }

        showSesiMessage(
            result.data.message || "Sesi berhasil dihapus.",
            true
        );

        await loadSesiPresensi();

    } catch (error) {
        console.error("Gagal menghapus sesi:", error);
        showSesiMessage("Tidak dapat terhubung ke server.");
    }
}


// Tombol batal
document.getElementById("sesiCancelButton")
    .addEventListener("click", resetSesiForm);


// Inisialisasi
async function initializeSesiPresensi() {
    await loadPilihanKegiatan();
    updateJenisSesi();
    await loadSesiPresensi();
}

initializeSesiPresensi();
