const pilihSesiPresensi = document.getElementById("pilihSesiPresensi");
const presensiTable = document.getElementById("presensiTable");
const presensiMessage = document.getElementById("presensiMessage");
const statusSesiTerpilih = document.getElementById("statusSesiTerpilih");

let sesiTerpilih = null;
let daftarAnggotaPresensi = [];
let dataPresensi = [];


// Mengamankan teks HTML
function escapePresensiHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}


// Menampilkan pesan
function showPresensiMessage(message, success = false) {
    presensiMessage.textContent = message;
    presensiMessage.style.color = success ? "green" : "red";
}


// Memuat pilihan sesi
async function loadPilihanSesiPresensi() {
    const result = await apiRequest("/api/sesi-presensi");

    if (!result.ok) {
        showPresensiMessage("Gagal mengambil daftar sesi.");
        return;
    }

    const daftarSesi = result.data.data || [];

    pilihSesiPresensi.innerHTML = `
        <option value="">Pilih sesi presensi</option>
        ${daftarSesi.map(item => `
            <option value="${Number(item.id)}">
                ${escapePresensiHTML(item.nama_sesi)}
                (${escapePresensiHTML(item.tanggal)} - ${escapePresensiHTML(item.status)})
            </option>
        `).join("")}
    `;
}


// Memuat anggota
async function loadAnggotaPresensi() {
    const result = await apiRequest("/api/anggota");

    if (!result.ok) {
        showPresensiMessage("Gagal mengambil daftar anggota.");
        return false;
    }

    const semuaAnggota = result.data.data || [];
    daftarAnggotaPresensi = semuaAnggota.filter(
        anggota => String(anggota.status).toLowerCase() === "aktif"
    );

    return true;
}


// Memuat data presensi dari sesi
async function loadDataPresensiSesi(sesiId) {
    presensiTable.innerHTML = `
        <tr><td colspan="4">Memuat data presensi...</td></tr>
    `;

    try {
        const result = await apiRequest(
            `/api/sesi-presensi/${sesiId}/presensi`,
             { cache: "no-store" }
        );

        if (!result.ok) {
            showPresensiMessage(
                result.data.message || "Gagal mengambil data presensi."
            );
            return;
        }

        dataPresensi = result.data.data || [];

        tampilkanTabelPresensi();

    } catch (error) {
        console.error("Gagal memuat presensi:", error);

        presensiTable.innerHTML = `
            <tr><td colspan="4">Tidak dapat terhubung ke server.</td></tr>
        `;
    }
}


// Menampilkan tabel presensi
function tampilkanTabelPresensi() {
    if (daftarAnggotaPresensi.length === 0) {
        presensiTable.innerHTML = `
            <tr><td colspan="4">Belum ada data anggota.</td></tr>
        `;
        return;
    }

    const sesiDibuka = sesiTerpilih?.status === "dibuka";

    presensiTable.innerHTML = daftarAnggotaPresensi.map(anggota => {
        const catatan = dataPresensi.find(
            item => Number(item.anggota_id) === Number(anggota.id)
        );

        const status = catatan?.status_kehadiran || "hadir";
        const keterangan = catatan?.keterangan || "";

        return `
            <tr data-anggota-id="${Number(anggota.id)}"
                data-presensi-id="${catatan ? Number(catatan.id) : ""}">

                <td>${escapePresensiHTML(anggota.nama_lengkap)}</td>

                <td>
                    <select class="status-kehadiran"
                        ${sesiDibuka ? "" : "disabled"}>

                        <option value="hadir" ${status === "hadir" ? "selected" : ""}>
                            Hadir
                        </option>

                        <option value="izin" ${status === "izin" ? "selected" : ""}>
                            Izin
                        </option>

                        <option value="sakit" ${status === "sakit" ? "selected" : ""}>
                            Sakit
                        </option>

                        <option value="alpa" ${status === "alpa" ? "selected" : ""}>
                            Alpa
                        </option>
                    </select>
                </td>

                <td>
                    <input
                        type="text"
                        class="keterangan-presensi"
                        maxlength="500"
                        value="${escapePresensiHTML(keterangan)}"
                        placeholder="Keterangan (opsional)"
                        ${sesiDibuka ? "" : "disabled"}>
                </td>

                <td>
                    <button type="button"
                        class="simpan-presensi"
                        ${sesiDibuka ? "" : "disabled"}>
                        ${catatan ? "Perbarui" : "Simpan"}
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}


// Memilih sesi presensi
pilihSesiPresensi.addEventListener("change", async function() {
    const sesiId = this.value;

    sesiTerpilih = null;
    dataPresensi = [];

    showPresensiMessage("");

    if (!sesiId) {
        statusSesiTerpilih.textContent = "";

        presensiTable.innerHTML = `
            <tr><td colspan="4">Pilih sesi presensi terlebih dahulu.</td></tr>
        `;
        return;
    }

    const result = await apiRequest(`/api/sesi-presensi/${sesiId}`);

    if (!result.ok) {
        showPresensiMessage("Gagal mengambil informasi sesi.");
        return;
    }

    sesiTerpilih = result.data.data;

    statusSesiTerpilih.textContent =
        `Status sesi: ${sesiTerpilih.status}`;

    if (sesiTerpilih.status !== "dibuka") {
        showPresensiMessage(
            "Sesi belum dibuka atau sudah ditutup. Data hanya dapat dilihat."
        );
    }

    await loadDataPresensiSesi(sesiId);
});


// Menyimpan atau memperbarui presensi
presensiTable.addEventListener("click", async function(event) {
    const tombol = event.target.closest(".simpan-presensi");

    if (!tombol) return;

    if (!sesiTerpilih || sesiTerpilih.status !== "dibuka") {
        showPresensiMessage("Buka sesi terlebih dahulu.");
        return;
    }

    const baris = tombol.closest("tr");

    const anggotaId = Number(baris.dataset.anggotaId);
    const presensiId = baris.dataset.presensiId;

    const statusKehadiran =
        baris.querySelector(".status-kehadiran").value;

    const keterangan =
        baris.querySelector(".keterangan-presensi").value.trim();

    const data = {
        status_kehadiran: statusKehadiran,
        keterangan: keterangan || null
    };

    const endpoint = presensiId
        ? `/api/presensi/${presensiId}`
        : `/api/sesi-presensi/${sesiTerpilih.id}/presensi`;

    const method = presensiId ? "PUT" : "POST";

    if (!presensiId) {
        data.anggota_id = anggotaId;
    }

    tombol.disabled = true;
    tombol.textContent = "Menyimpan...";

    try {
        const result = await apiRequest(endpoint, {
            method: method,
            body: JSON.stringify(data)
        });

        if (!result.ok) {
            showPresensiMessage(
                result.data.message || "Gagal menyimpan presensi."
            );
            return;
        }

        showPresensiMessage(
            result.data.message || "Presensi berhasil disimpan.",
            true
        );

        await loadDataPresensiSesi(sesiTerpilih.id);
        // Memperbarui tabel rekap setelah presensi berubah
        await loadRekapPresensi();


    } catch (error) {
        console.error("Gagal menyimpan presensi:", error);
        showPresensiMessage("Tidak dapat terhubung ke server.");
    } finally {
        tombol.disabled = false;
        tombol.textContent = "Simpan";
    }
});


// Inisialisasi
async function initializePresensi() {
    const anggotaBerhasil = await loadAnggotaPresensi();

    if (!anggotaBerhasil) return;

    await loadPilihanSesiPresensi();
}

initializePresensi();
