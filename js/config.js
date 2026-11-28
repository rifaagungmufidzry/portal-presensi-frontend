const API_BASE_URL = "http://192.168.17.10:5000";

async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    let result;

    try {
        result = await response.json();
    } catch {
        result = {};
    }

    return {
        ok: response.ok,
        status: response.status,
        data: result
    };
}
