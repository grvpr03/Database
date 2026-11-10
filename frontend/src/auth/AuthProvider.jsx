import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "../api/client";
import { AuthContext } from "./useAuth";

const TOKEN_KEY = "library_token";
const SESSION_EXPIRED = "Your session has expired. Please sign in again.";


function loadToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}
function saveToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // storage unavailable: login still works, it just won't survive a refresh
  }
}
function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // nothing to do
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(loadToken);     
  const [user, setUser] = useState(null);
  const [isChecking, setIsChecking] = useState(token !== null);
  const [authMessage, setAuthMessage] = useState("");

  const logout = useCallback((message = "") => {
    clearToken();
    setToken(null);
    setUser(null);
    setAuthMessage(typeof message === "string" ? message : "");   
  }, []);

  
  useEffect(() => {
    if (!token || user) return;   

    apiFetch("/auth/me", { token })
      .then(setUser)                                                     
      .catch((err) => logout(err.status === 401 ? SESSION_EXPIRED : "")) 
      .finally(() => setIsChecking(false));
  }, [token, user, logout]);

  async function login(email, password) {
    const form = new URLSearchParams({ username: email, password });
    const data = await apiFetch("/auth/login", { method: "POST", body: form });
    const me = await apiFetch("/auth/me", { token: data.access_token });

    saveToken(data.access_token);
    setToken(data.access_token);
    setUser(me);
    setAuthMessage("");   
  }                       
  const api = useCallback(
    async (path, options = {}) => {
      try {
        return await apiFetch(path, { ...options, token });
      } catch (err) {
        if (err.status === 401 && token) {
          logout(SESSION_EXPIRED);   
        }
        throw err;
      }
    },
    [token, logout]
  );

  const value = {
    token,
    user,
    isLoggedIn: user !== null,
    isAdmin: user?.role === "admin",
    isChecking,
    authMessage,
    login,
    logout,
    api,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}