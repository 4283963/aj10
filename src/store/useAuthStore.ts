import { create } from "zustand";
import type { User, UserRole } from "../../shared/types";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  login: (role: UserRole, name: string, classCode?: string) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  login: (role, name, classCode) => {
    const user: User = {
      id: role === "teacher" ? "teacher-001" : `student-${Date.now()}`,
      name,
      role,
      classId: classCode || "class-001",
      studentNo: role === "student" ? `S${Math.floor(Math.random() * 1000)}` : undefined,
    };
    set({ user, isAuthenticated: true });
  },
  logout: () => {
    set({ user: null, isAuthenticated: false });
  },
}));
