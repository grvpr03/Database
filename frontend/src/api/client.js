import { API_URL } from "../config";

export class ApiError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

export async function apiFetch(path, {method = "GET", body, token} = {}) {
    const headers = {};

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    let payload = body;
    if (body !== undefined && !(body instanceof URLSearchParams)) {
        headers["Content-Type"] = "application/json";
        payload = JSON.stringify(body);
    }

    let res;
    try {
        res = await fetch(`${API_URL}${path}`, { method, headers, body: payload });
    } catch {
        throw new ApiError(0, "Can't reach the server. Is the backend running?");
    }

    if (res.status === 204) return null;

    const data = await res.json().catch(() => null);

    if (!res.ok) {
        const detail = data?.detail;
        const message = typeof detail === "string" ? detail : `Request failed (${res.status})`;
        throw new ApiError(res.status, message);
    }

    if (!res.ok) {
        throw new ApiError(res.status, messageFrom(data, res.status));
    }

    return data;
}

function messageFrom(data, status) {
  const detail = data?.detail;

  if (typeof detail === "string") return detail;

  if (Array.isArray(detail) && detail.length > 0) {
    return detail
      .map((e) => {
        const field = e.loc?.[e.loc.length - 1];
        return field && field !== "body" ? `${field}: ${e.msg}` : e.msg;
      })
      .join("; ");
  }

  return `Request failed (${status})`;
}


