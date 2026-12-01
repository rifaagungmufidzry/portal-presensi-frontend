
const anggotaTable = document.getElementById("anggotaTable");
const anggotaForm = document.getElementById("anggotaForm");
const adminMessage = document.getElementById("adminMessage");
const passwordGroup = document.getElementById("passwordGroup");
const passwordInput = document.getElementById("passwordAnggota");

let anggotaData = [];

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

        document.getElementById("userName").textContent =
            user.nama_lengkap || "Admin";

        return true;

    } catch (error) {
        showMessage("Tidak dapat terhubung ke server.", true);
        return false;
    }
}

function updateStatistics() {
    document.getElementById("totalAnggota").textContent =
        anggotaData.length;

    document.getElementById("anggotaAktif").textContent =
        anggotaData.filter(item => item.status === "aktif").length;

    document.getElementById("anggotaNonaktif").textContent =
        anggotaData.filter(item => item.status === "nonaktif").length;
}

function renderAnggota() {
    anggotaTable.innerHTML = "";

    if (anggotaData.length === 0) {
        anggotaTable.innerHTML =
            '<tr><td colspan="7">Belum ada data anggota.</td></tr>';

        updateStatistics();
        return;
    }

    anggotaData.forEach((anggota, index) => {
        const row = document.createElement("tr");

        const values = [
            index + 1,
            anggota.nama_lengkap || "-",
            anggota.email || "-",
            anggota.nomor_hp || "-",
            anggota.jabatan || "-",
            anggota.status || "-"
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value;
            row.appendChild(cell);
        });

        const actionCell = document.createElement("td");

        const editButton = document.createElement("button");
        editButton.textContent = "Edit";
        editButton.className = "edit-button";
        editButton.addEventListener("click", () => {
            editAnggota(anggota);
        });

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Hapus";
        deleteButton.className = "delete-button";
        deleteButton.addEventListener("click", () => {
            deleteAnggota(anggota.id);
        });

        actionCell.append(editButton, deleteButton);
        row.appendChild(actionCell);

        anggotaTable.appendChild(row);
    });

    updateStatistics();
}

async function loadAnggota() {
    anggotaTable.innerHTML =
        '<tr><td colspan="7">Memuat data anggota...</td></tr>';

    try {
        const result = await apiRequest("/api/anggota");

        if (!result.ok) {
            showMessage(
                result.data.message || "Gagal mengambil data anggota.",
                true
            );
            return;
        }

        anggotaData = getAnggotaList(result);
        renderAnggota();

    } catch (error) {
        showMessage("Gagal menghubungi server.", true);
    }
}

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

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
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
    if (!confirm("Yakin ingin menghapus anggota beserta akun loginnya?")) {
        return;
    }

    try {
        const result = await apiRequest(`/api/anggota/${id}`, {
            method: "DELETE"
        });

        if (!result.ok) {
            showMessage(
                result.data.message || "Gagal menghapus anggota.",
                true
            );
            return;
        }

        showMessage("Anggota dan akun login terkait berhasil dihapus.");
        resetForm();
        await loadAnggota();

    } catch (error) {
        showMessage("Gagal menghubungi server.", true);
    }
}

document.getElementById("cancelButton").addEventListener(
    "click",
    resetForm
);

document.getElementById("logoutButton").addEventListener(
    "click",
    async () => {
        await apiRequest("/api/logout", { method: "POST" });
        window.location.href = "login.html";
    }
);

async function initializeDashboard() {
    const authorized = await checkAdminSession();

    if (authorized) {
        await loadAnggota();
    }
}

initializeDashboard();
