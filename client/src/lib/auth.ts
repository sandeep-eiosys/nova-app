import { apiRequest } from "./queryClient";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  profilePictureUrl?: string;
  role: "admin" | "manager" | "member";
  departments: string[];
  isActive: boolean;
}

export interface AuthResponse {
  user: AuthUser;
  token: string;
}

export const authApi = {
  // Existing Google login
  login: async (googleToken: string): Promise<AuthResponse> => {
    const response = await apiRequest("POST", "/api/auth/google", { token: googleToken });
    return response.json();
  },

  // Local development login
  localLogin: async (userId: string): Promise<AuthResponse> => {
    const response = await apiRequest("POST", "/api/auth/local", { userId });
    return response.json();
  },

  logout: async (): Promise<void> => {
    await apiRequest("POST", "/api/auth/logout");
  },

  getCurrentUser: async (): Promise<AuthUser> => {
    const response = await apiRequest("GET", "/api/auth/me");
    const data = await response.json();
    return data.user;
  },
};

export const getAuthToken = (): string | null => {
  return localStorage.getItem("auth_token");
};

export const setAuthToken = (token: string): void => {
  localStorage.setItem("auth_token", token);
};

export const removeAuthToken = (): void => {
  localStorage.removeItem("auth_token");
};

export const isAuthenticated = (): boolean => {
  return !!getAuthToken();
};
