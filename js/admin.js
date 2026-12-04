const anggotaTable = document.getElementById("anggotaTable");
const anggotaForm = document.getElementById("anggotaForm");
const adminMessage = document.getElementById("adminMessage");
const passwordGroup = document.getElementById("passwordGroup");
const passwordInput = document.getElementById("passwordAnggota");

const anggotaSearch = document.getElementById("searchAnggota");
const anggotaFilter = document.getElementById("filterStatus");
const anggotaCount = document.getElementById("anggotaCount");

let anggotaData = [];


// ---------- Helper tampilan ----------

function escapeAdminHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

const BADGE_CLASS = {
    aktif: "status-success",
    berlangsung: "status-success",
    dibuka: "status-success",
    hadir: "status-success",
    direncanakan: "status-info",
    izin: "status-warning",
    sakit: "status-warning",
    nonaktif: "status-danger",
    dibatalkan: "status-danger",
    alpa: "status-danger",
    selesai: "status-neutral",
    ditutup: "status-neutral"
};

// Dipakai juga oleh kegiatan.js dan sesi-presensi.js (opsional)
function statusBadgeHTML(value) {
    const key = String(value ?? "").trim().toLowerCase();

    if (!key) return "-";

    const label = key.charAt(0).toUpperCase() + key.slice(1);
    const cssClass = BADGE_CLASS[key] || "status-neutral";

    return `<span class="member-status ${cssClass}">${escapeAdminHTML(label)}</span>`;
}

function showMessage(message, isError = false) {
    adminMessage.textContent = message;
    adminMessage.className = isError
        ? "notice-message error"
        : "notice-message success";
}

function getUserData(result) {
    return result.data?.user ||
        result.data?.data?.user ||
        result.data?.data ||
        result.data;
}

function getAnggotaList(result) {
    if (Array.isArray(result.data)) return result.data;
    if (Array.isArray(result.data?.data)) return result.data.data;
    if (Array.isArray(result.data?.anggota)) return result.data.anggota;
    return [];
}


// ---------- Session admin ----------

async function checkAdminSession() {
    try {
        const result = await apiRequest("/api/me");

        if (!result.ok) {
            window.location.href = "login.html";
            return false;
        }

        const user = getUserData(result);

        if (!user || user.role !== "admin") {
            window.location.href = "login.html";
            return false;
        }

        const name = user.nama_lengkap || "Admin";

        document.getElementById("userName").textContent = name;

        const topbarName = document.getElementById("topbarName");
        if (topbarName) topbarName.textContent = name;

        const avatar = document.getElementById("userAvatar");
        if (avatar) avatar.textContent = name.trim().charAt(0).toUpperCase() || "A";

        return true;

    } catch (error) {
        showMessage("Tidak dapat terhubung ke server.", true);
        return false;
    }
}


// ---------- Statistik dan tabel anggota ----------

function updateStatistics() {
    document.getElementById("totalAnggota").textContent =
        anggotaData.length;

    document.getElementById("anggotaAktif").textContent =
        anggotaData.filter(item => item.status === "aktif").length;

    document.getElementById("anggotaNonaktif").textContent =
        anggotaData.filter(item => item.status === "nonaktif").length;
}

function getFilteredAnggota() {
    const keyword = anggotaSearch.value.trim().toLowerCase();
    const status = anggotaFilter.value;

    return anggotaData.filter(item => {
        if (status && item.status !== status) return false;
        if (!keyword) return true;

        return [item.nama_lengkap, item.email, item.nomor_hp, item.jabatan]
            .some(value => String(value ?? "").toLowerCase().includes(keyword));
    });
}

function renderAnggota() {
    anggotaTable.innerHTML = "";
    updateStatistics();

    const filtered = getFilteredAnggota();

    anggotaCount.textContent =
        `${filtered.length} dari ${anggotaData.length} anggota`;

    if (anggotaData.length === 0) {
        anggotaTable.innerHTML =
            '<tr><td colspan="7">Belum ada data anggota. Tambahkan anggota pertama lewat formulir di atas.</td></tr>';
        return;
    }

    if (filtered.length === 0) {
        anggotaTable.innerHTML =
            '<tr><td colspan="7">Tidak ada anggota yang cocok dengan pencarian atau filter.</td></tr>';
        return;
    }

    filtered.forEach((anggota, index) => {
        const row = document.createElement("tr");

        const values = [
            index + 1,
            anggota.nama_lengkap || "-",
            anggota.email || "-",
            anggota.nomor_hp || "-",
            anggota.jabatan || "-"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const statusCell = document.createElement("td");
        statusCell.innerHTML = statusBadgeHTML(anggota.status);
        row.appendChild(statusCell);

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";
        editButton.className = "edit-button";
        editButton.addEventListener("click", () => {
            editAnggota(anggota);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Nonaktifkan";
        deleteButton.className = "delete-button";
        deleteButton.addEventListener("click", () => {
            deleteAnggota(anggota.id);
        });

        actionCell.append(editButton, deleteButton);
        row.appendChild(actionCell);

        anggotaTable.appendChild(row);
    });
}

async function loadAnggota() {
    anggotaTable.innerHTML =
        '<tr><td colspan="7">Memuat data anggota...</td></tr>';

    try {
        const result = await apiRequest("/api/anggota");

        if (!result.ok) {
            anggotaTable.innerHTML =
                '<tr><td colspan="7">Data anggota gagal dimuat.</td></tr>';

            showMessage(
                result.data.message || "Gagal mengambil data anggota.",
                true
            );
            return;
        }

        anggotaData = getAnggotaList(result);
        renderAnggota();

    } catch (error) {
        anggotaTable.innerHTML =
            '<tr><td colspan="7">Tidak dapat terhubung ke server.</td></tr>';

        showMessage("Gagal menghubungi server.", true);
    }
}


// ---------- Form anggota ----------

function resetForm() {
    anggotaForm.reset();

    document.getElementById("anggotaId").value = "";
    document.getElementById("jabatan").value = "Anggota";
    document.getElementById("saveButton").textContent = "Simpan Anggota";

    passwordGroup.style.display = "";
    passwordInput.required = true;
    passwordInput.value = "";
}

function editAnggota(anggota) {
    document.getElementById("anggotaId").value = anggota.id;
    document.getElementById("nama").value = anggota.nama_lengkap || "";
    document.getElementById("emailAnggota").value = anggota.email || "";
    document.getElementById("nomorHp").value = anggota.nomor_hp || "";
    document.getElementById("jabatan").value = anggota.jabatan || "Anggota";
    document.getElementById("status").value = anggota.status || "aktif";

    passwordInput.value = "";
    passwordInput.required = false;
    passwordGroup.style.display = "none";

    document.getElementById("saveButton").textContent =
        "Perbarui Anggota";

    anggotaForm.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });

    document.getElementById("nama").focus({ preventScroll: true });
}

anggotaForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const id = document.getElementById("anggotaId").value;

    const payload = {
        nama_lengkap: document.getElementById("nama").value.trim(),
        email: document.getElementById("emailAnggota").value.trim(),
        nomor_hp: document.getElementById("nomorHp").value.trim(),
        jabatan: document.getElementById("jabatan").value.trim(),
        status: document.getElementById("status").value
    };

    if (!id) {
        payload.password = passwordInput.value;
    }

    try {
        const result = await apiRequest(
            id ? `/api/anggota/${id}` : "/api/anggota",
            {
                method: id ? "PUT" : "POST",
                body: JSON.stringify(payload)
            }
        );

        if (!result.ok) {
            showMessage(
                result.data.message || "Gagal menyimpan data.",
                true
            );
            return;
        }

        showMessage(
            id
                ? "Data anggota berhasil diperbarui."
                : "Anggota dan akun login berhasil dibuat."
        );

        resetForm();
        await loadAnggota();

    } catch (error) {
        showMessage("Gagal menghubungi server.", true);
    }
});

async function deleteAnggota(id) {
    const target = anggotaData.find(item => Number(item.id) === Number(id));
    const nama = target?.nama_lengkap ? ` "${target.nama_lengkap}"` : "";

    if (!confirm(`Nonaktifkan anggota${nama}? Akun login akan ikut dinonaktifkan dan riwayat presensi tetap tersimpan.`)) {
        return;
    }

    try {
        const result = await apiRequest(`/api/anggota/${id}`, {
            method: "PUT",
            body: JSON.stringify({ status: "nonaktif" })
        });

        if (!result.ok) {
            showMessage(
                result.data.message || "Gagal menonaktifkan anggota.",
                true
            );
            return;
        }

        showMessage("Anggota dan akun login berhasil dinonaktifkan.");
        resetForm();
        await loadAnggota();

    } catch (error) {
        console.error("Gagal menonaktifkan anggota:", error);
        showMessage("Gagal menghubungi server.", true);
    }
}

document.getElementById("cancelButton").addEventListener(
    "click",
    resetForm
);

anggotaSearch.addEventListener("input", renderAnggota);
anggotaFilter.addEventListener("change", renderAnggota);

document.getElementById("logoutButton").addEventListener(
    "click",
    async () => {
        await apiRequest("/api/logout", { method: "POST" });
        window.location.href = "login.html";
    }
);


// ---------- Navigasi sidebar ----------

function initNavigation() {
    const sidebar = document.getElementById("sidebar");
    const toggle = document.getElementById("menuToggle");
    const backdrop = document.getElementById("sidebarBackdrop");
    const links = Array.from(document.querySelectorAll(".nav-link"));

    if (!sidebar || !toggle || !backdrop) return;

    function setMenu(open) {
        sidebar.classList.toggle("open", open);
        backdrop.classList.toggle("show", open);
        toggle.setAttribute("aria-expanded", String(open));
    }

    toggle.addEventListener("click", () => {
        setMenu(!sidebar.classList.contains("open"));
    });

    backdrop.addEventListener("click", () => setMenu(false));

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") setMenu(false);
    });

    links.forEach(link => {
        link.addEventListener("click", () => setMenu(false));
    });

    // Menandai menu aktif sesuai bagian yang sedang dilihat
    if (!("IntersectionObserver" in window)) return;

    const linkById = new Map(
        links.map(link => [link.getAttribute("href").slice(1), link])
    );

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;

            links.forEach(link => {
                link.classList.remove("active");
                link.removeAttribute("aria-current");
            });

            const active = linkById.get(entry.target.id);

            if (active) {
                active.classList.add("active");
                active.setAttribute("aria-current", "true");
            }
        });
    }, { rootMargin: "-20% 0px -70% 0px" });

    linkById.forEach((_, id) => {
        const section = document.getElementById(id);
        if (section) observer.observe(section);
    });
}


// ---------- Inisialisasi ----------

async function initializeDashboard() {
    const authorized = await checkAdminSession();

    if (authorized) {
        await loadAnggota();
    }
}

initNavigation();
initializeDashboard();
