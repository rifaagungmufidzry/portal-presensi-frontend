const rekapTable = document.getElementById("rekapTable");
const rekapMessage = document.getElementById("rekapMessage");

function formatTanggalRekap(value) {
    if (!value) return "-";

    const parts = String(value).slice(0, 10).split("-");

    if (parts.length !== 3) return value;

    return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

function hitungRekap(data) {
    const hasil = {
        total: data.length,
        hadir: 0,
        izin: 0,
        sakit: 0,
        alpa: 0,
        persentase: 0
    };

    data.forEach(item => {
        if (item.status_kehadiran in hasil) {
            hasil[item.status_kehadiran]++;
        }
    });

    hasil.persentase = hasil.total > 0
        ? (hasil.hadir / hasil.total) * 100
        : 0;

    return hasil;
}

function tampilkanRekapGlobal(hasil) {
    document.getElementById("rekapTotal").textContent = hasil.total;
    document.getElementById("rekapHadir").textContent = hasil.hadir;
    document.getElementById("rekapIzin").textContent = hasil.izin;
    document.getElementById("rekapSakit").textContent = hasil.sakit;
    document.getElementById("rekapAlpa").textContent = hasil.alpa;

    document.getElementById("rekapPersentase").textContent =
        `${hasil.persentase.toFixed(1)}%`;
}

async function loadRekapPresensi() {
    rekapTable.innerHTML = `
        <tr><td colspan="8">Memuat rekap presensi...</td></tr>
    `;

    try {
        const sesiResult = await apiRequest("/api/sesi-presensi");

        if (!sesiResult.ok) {
            throw new Error(
                sesiResult.data.message || "Gagal mengambil sesi."
            );
        }

        const daftarSesi = sesiResult.data.data || [];

        const hasilSesi = await Promise.all(
            daftarSesi.map(async sesi => {
                const result = await apiRequest(
                    `/api/sesi-presensi/${sesi.id}/presensi`
                );

                if (!result.ok) {
                    throw new Error(
                        `Gagal mengambil presensi sesi ${sesi.nama_sesi}`
                    );
                }

                const data = result.data.data || [];

                return {
                    sesi,
                    rekap: hitungRekap(data)
                };
            })
        );

        const totalGlobal = {
            total: 0,
            hadir: 0,
            izin: 0,
            sakit: 0,
            alpa: 0,
            persentase: 0
        };

        hasilSesi.forEach(item => {
            totalGlobal.total += item.rekap.total;
            totalGlobal.hadir += item.rekap.hadir;
            totalGlobal.izin += item.rekap.izin;
            totalGlobal.sakit += item.rekap.sakit;
            totalGlobal.alpa += item.rekap.alpa;
        });

        totalGlobal.persentase = totalGlobal.total > 0
            ? (totalGlobal.hadir / totalGlobal.total) * 100
            : 0;

        tampilkanRekapGlobal(totalGlobal);

        if (hasilSesi.length === 0) {
            rekapTable.innerHTML = `
                <tr><td colspan="8">Belum ada sesi presensi.</td></tr>
            `;
            return;
        }

        rekapTable.innerHTML = hasilSesi.map(item => `
            <tr>
                <td>${escapeRekapHTML(item.sesi.nama_sesi)}</td>

                <td>${formatTanggalRekap(item.sesi.tanggal)}</td>

                <td>${item.rekap.total}</td>
                <td>${item.rekap.hadir}</td>
                <td>${item.rekap.izin}</td>
                <td>${item.rekap.sakit}</td>
                <td>${item.rekap.alpa}</td>

                <td>${item.rekap.persentase.toFixed(1)}%</td>
            </tr>
        `).join("");

        rekapMessage.textContent = "Rekap presensi berhasil dimuat.";
        rekapMessage.style.color = "green";

    } catch (error) {
        console.error("Gagal memuat rekap:", error);

        rekapMessage.textContent =
            error.message || "Gagal memuat rekap presensi.";

        rekapMessage.style.color = "red";

        rekapTable.innerHTML = `
            <tr><td colspan="8">Rekap gagal dimuat.</td></tr>
        `;
    }
}

function escapeRekapHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

loadRekapPresensi();
