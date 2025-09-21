import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

declare global {
  interface Window {
    google: any;
  }
}

export default function GoogleLogin() {
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleLoaded, setGoogleLoaded] = useState(false);

  // Development mode states
  const [users, setUsers] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedDept, setSelectedDept] = useState("");

  useEffect(() => {
    if (process.env.NODE_ENV === "development") {
      // Fetch users
      fetch("/api/nova/users")
        .then((res) => res.json())
        .then(setUsers)
        .catch((err) => console.error("Error fetching users:", err));

      // Fetch departments
      fetch("/api/nova/departments")
        .then((res) => res.json())
        .then(setDepartments)
        .catch((err) => console.error("Error fetching departments:", err));

      return;
    }

    // Google OAuth only in production
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      setGoogleLoaded(true);
      window.google.accounts.id.initialize({
        client_id:
          "598544383654-2o08fbtj6hm0bvnpfc0eqa132heoq2q9.apps.googleusercontent.com",
        callback: handleGoogleResponse,
      });
    };
    document.head.appendChild(script);

    return () => {
      document.head.removeChild(script);
    };
  }, []);

  const handleGoogleResponse = async (response: any) => {
    setIsLoading(true);
    setError(null);
    try {
      await login(response.credential);
    } catch {
      setError(
        "Login failed. Please ensure you're using an @eiosys.com account."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    if (googleLoaded && window.google) {
      window.google.accounts.id.prompt();
    }
  };

  // Dev login handler
  const handleDevLogin = async () => {
    if (!selectedUser || !selectedDept) {
      setError("Please select both a user and a Role.");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await login(selectedUser);
    } catch {
      setError("Development login failed.");
    } finally {
      setIsLoading(false);
    }
  };

  // DEVELOPMENT MODE UI
  if (process.env.NODE_ENV === "development") {
    return (
      <div
        className="min-h-screen flex items-center justify-center gradient-soft relative overflow-hidden"
        style={{
          backgroundImage:
            "url('https://www.eiosys.com/wp-content/uploads/2023/06/3d-Banner-3.png')",
          backgroundPosition: "center center",
          backgroundRepeat: "no-repeat",
          backgroundSize: "cover",
        }}
      >
        {/* Animated background elements */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-accent/5 to-primary/20"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/10 rounded-full blur-3xl animate-pulse delay-1000"></div>

        <Card
          className="rounded-lg w-full max-w-md mx-4 relative z-10 bg-card/95 backdrop-blur-sm border shadow-elegant"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.8)" }}
        >
          <CardContent className="pt-8">
            <div className="text-center">
              <div className="mx-auto flex items-center justify-center mb-6">
                <img
                  src="https://www.eiosys.com/wp-content/uploads/2021/09/image-69.png"
                  alt="Eiosys Logo"
                  className="h-12"
                />
              </div>
              <p className="text-gray-100 mb-6">Development Login</p>
            </div>

            {error && (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Select User */}
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1 text-gray-200">
                Select User
              </label>
              <Select
                onValueChange={(userId) => {
                  setSelectedUser(userId);

                  // auto update role when user is selected
                  const user = users.find((u) => u.id === userId);
                  if (user) {
                    setSelectedDept(user.role);
                  }
                }}
                value={selectedUser}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="-- Select User --" />
                </SelectTrigger>
                <SelectContent position="popper">
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Show Role read-only*/}
            {selectedDept && (
              <div className="mb-4">
                <label className="block text-sm font-medium mb-1 text-gray-200">
                  Role
                </label>
                <div className="w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-800 text-gray-100">
                  {selectedDept}
                </div>
              </div>
            )}

            <Button
              onClick={handleDevLogin}
              disabled={isLoading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg disabled:opacity-50"
            >
              {isLoading ? "Logging in..." : "Login Now"}
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // PRODUCTION MODE UI (unchanged)
  return (
    <div
      className="min-h-screen flex items-center justify-center gradient-soft relative overflow-hidden"
      style={{
        backgroundImage:
          "url('https://www.eiosys.com/wp-content/uploads/2023/06/3d-Banner-3.png')",
        backgroundPosition: "center center",
        backgroundRepeat: "no-repeat",
        backgroundSize: "cover",
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-accent/5 to-primary/20"></div>
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse"></div>
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-accent/10 rounded-full blur-3xl animate-pulse delay-1000"></div>

      <Card
        className="rounded-lg w-full max-w-md mx-4 relative z-10 bg-card/95 backdrop-blur-sm border shadow-elegant"
        style={{ backgroundColor: "rgba(0, 0, 0, 0.8)" }}
      >
        <CardContent className="pt-8">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center mb-6">
              <img
                src="https://www.eiosys.com/wp-content/uploads/2021/09/image-69.png"
                alt="Eiosys Logo"
                className="h-12"
              />
            </div>
            <p className="text-gray-100 mb-6">
              Sign in with your Eiosys account
            </p>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button
            onClick={handleGoogleLogin}
            disabled={isLoading || !googleLoaded}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 rounded-lg disabled:opacity-50 disabled:bg-blue-400"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-3"></div>
            ) : null}
            {!googleLoaded ? "Loading..." : "Login Now"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
