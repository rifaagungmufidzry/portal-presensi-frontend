const API_BASE_URL = "https://api.rifaagungmufid.my.id";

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
