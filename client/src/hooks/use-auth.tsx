import {
  useState,
  useEffect,
  createContext,
  useContext,
  type ReactNode,
} from "react";
import {
  authApi,
  type AuthUser,
  getAuthToken,
  setAuthToken,
  removeAuthToken,
} from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (googleToken: string) => Promise<void>;
  localLogin: (token: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within an AuthProvider");
  return context;
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const refreshUser = async () => {
    try {
      const token = getAuthToken();
      if (!token) {
        setUser(null);
        return;
      }
      const currentUser = await authApi.getCurrentUser();
      setUser(currentUser);
    } catch (error) {
      removeAuthToken();
      setUser(null);
    }
  };

  const login = async (googleToken: string) => {
    try {
      console.log('google auth token',googleToken)
      setIsLoading(true);
      const response = await authApi.login(googleToken);
      setAuthToken(response.token);
      setUser(response.user);
      toast({
        title: "Success",
        description: "Logged in successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Login failed. Please try again.",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const localLogin = async (accessToken: string) => {
    try {
      setIsLoading(true);
      const response = await authApi.localLogin(accessToken);
      setAuthToken(response.token);
      setUser(response.user);
      toast({
        title: "Success",
        description: "Logged in successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Login failed. Please try again.",
        variant: "destructive",
      });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };
  
  const logout = async () => {
    try {
      await authApi.logout();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to logout",
        variant: "destructive",
      });
    } finally {
      removeAuthToken();
      setUser(null);
      toast({
        title: "Success",
        description: "Logged out successfully",
        className: "bg-green-100 border-green-400 text-green-800",
      });
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const token = getAuthToken();
      if (token) await refreshUser();
      setIsLoading(false);
    };
    initAuth();
  }, []);

  const contextValue: AuthContextType = {
    user,
    isLoading,
    login,
    localLogin,
    logout,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};
