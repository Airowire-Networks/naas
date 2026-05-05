import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ALL_ROLES, type UserType } from "@/lib/rbac";

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface DjangoUser {
  id: string;
  email: string;
  full_name: string;
  user_type: UserType;
}

export function useAuth() {
  const [user, setUser] = useState<DjangoUser | null>(null);
  const [session, setSession] = useState<string | null>(null); // token
  const [loading, setLoading] = useState(true);
  const [userType, setUserType] = useState<UserType | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    // Check for existing token in localStorage
    const token = localStorage.getItem('auth_token');
    const savedUser = localStorage.getItem('auth_user');
    if (token && savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser) as DjangoUser;
        setSession(token);
        setUser(parsedUser);
        const role = parsedUser.user_type;
        const validRole = role && ALL_ROLES.includes(role) ? role : null;
        if (role && !validRole) {
          console.warn(`⚠️ Unknown role "${role}" returned from user_roles table. Update the role to a valid value: ${ALL_ROLES.join(', ')}`);
        }
        setUserType(validRole);
      } catch {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_user');
      }
    }
    setLoading(false);
  }, []);

  const signOut = async () => {
    try {
      const token = localStorage.getItem('auth_token');
      if (token) {
        await fetch(`${API_URL}/api/auth/logout/`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
        });
      }
    } catch { /* ignore */ }
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    setUser(null);
    setSession(null);
    setUserType(null);
    navigate("/auth");
  };

  return { user, session, loading, signOut, userType };
}
