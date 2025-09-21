import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
}

const HARD_CODED_USERS: User[] = [
  { id: 1, name: "Mubasshir Pawle", email: "mubasshir@eiosys.com", role: "admin" },
  { id: 2, name: "Saurabh Mishra", email: "saurabh.mishra@eiosys.com", role: "admin" },
  { id: 3, name: "Sandeep Lenka", email: "sandeep.lenka@eiosys.com", role: "admin" },
  { id: 4, name: "Aris Shaikh", email: "aris.shaikh@eiosys.com", role: "manager" },
  { id: 6, name: "Madhu Sahu", email: "madhu.sahu@eiosys.com", role: "admin" },
  { id: 7, name: "Sanskar Srivastava", email: "sanskar.srivastava@eiosys.com", role: "admin" },
  { id: 5, name: "Anish Vasisth", email: "anish.vasisth@eiosys.com", role: "admin" },
  { id: 8, name: "Garima", email: "garima@eiosys.com", role: "admin" },
];

export default function LocalLogin() {
  const { localLogin } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") {
      setError("Local login is not available in production.");
      return;
    }

    // Fetch users (fallback to hardcoded)
    fetch("/api/dev/users")
      .then(res => {
        if (!res.ok) throw new Error("Failed to fetch users");
        return res.json();
      })
      .then(setUsers)
      .catch(err => {
        console.error("Error fetching users:", err);
        setUsers(HARD_CODED_USERS);
        setError("Unable to fetch users from API. Using default users.");
      });
  }, []);

  const handleLogin = async () => {
    if (!selectedUser) {
      setError("Please select a user to login.");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await localLogin(selectedUser);
    } catch {
      setError("Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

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

      <Card className="rounded-lg w-full max-w-md mx-4 relative z-10 bg-card/95 backdrop-blur-sm border shadow-elegant" style={{ backgroundColor: "rgba(0,0,0,0.8)" }}>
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

          <div className="mb-4">
            <label className="block text-sm font-medium mb-1 text-gray-200">
              Select User
            </label>
            <Select
              value={selectedUser}
              onValueChange={(userId) => {
                setSelectedUser(userId);
                const user = users.find(u => u.id.toString() === userId);
                setSelectedRole(user?.role || "");
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="-- Select User --" />
              </SelectTrigger>
              <SelectContent position="popper">
                {users.map((user) => (
                  <SelectItem key={user.id} value={user.id.toString()}>
                    {user.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedRole && (
            <div className="mb-4">
              <label className="block text-sm font-medium mb-1 text-gray-200">
                Role
              </label>
              <div className="w-full px-3 py-2 border border-gray-600 rounded-md bg-gray-800 text-gray-100">
                {selectedRole}
              </div>
            </div>
          )}

          <Button
            onClick={handleLogin}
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
