import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FlaskConical, Zap, GraduationCap, Users, ArrowRight, Sparkles } from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import type { UserRole } from "../../shared/types";

export default function Login() {
  const [role, setRole] = useState<UserRole>("student");
  const [name, setName] = useState("");
  const [classCode, setClassCode] = useState("");
  const login = useAuthStore((state) => state.login);
  const navigate = useNavigate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    login(role, name, classCode);

    if (role === "teacher") {
      navigate("/teacher/dashboard");
    } else {
      navigate("/student/lobby");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-600 via-dark-700 to-dark-800 flex items-center justify-center p-4 overflow-hidden relative">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          className="absolute top-20 left-20 w-64 h-64 rounded-full bg-primary-500/10 blur-3xl"
          animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-20 right-20 w-96 h-96 rounded-full bg-lab-success/10 blur-3xl"
          animate={{ scale: [1, 1.3, 1], opacity: [0.2, 0.4, 0.2] }}
          transition={{ duration: 10, repeat: Infinity, delay: 2 }}
        />
        <motion.div
          className="absolute top-1/2 left-1/2 w-48 h-48 rounded-full bg-lab-warning/10 blur-3xl"
          animate={{ scale: [1, 1.1, 1], opacity: [0.3, 0.5, 0.3] }}
          transition={{ duration: 6, repeat: Infinity, delay: 1 }}
        />
      </div>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {[...Array(20)].map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 rounded-full bg-primary-400/30"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -30, 0],
              opacity: [0.2, 0.6, 0.2],
              scale: [1, 1.5, 1],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 5,
            }}
          />
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="w-full max-w-md z-10"
      >
        <div className="text-center mb-8">
          <motion.div
            className="inline-flex items-center justify-center gap-3 mb-4"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
          >
            <div className="relative">
              <FlaskConical className="w-12 h-12 text-primary-400" />
              <Sparkles className="w-5 h-5 text-lab-warning absolute -top-1 -right-1" />
            </div>
            <Zap className="w-10 h-10 text-lab-warning" />
          </motion.div>
          <h1 className="text-4xl font-orbitron font-bold text-white mb-2 tracking-wider">
            VIRTUAL LAB
          </h1>
          <p className="text-dark-200 font-inter">虚拟实验教学系统</p>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-8 shadow-2xl"
        >
          <div className="flex mb-6 bg-dark-500/50 rounded-xl p-1">
            <button
              onClick={() => setRole("student")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg transition-all duration-300 ${
                role === "student"
                  ? "bg-primary-500 text-white shadow-lg shadow-primary-500/30"
                  : "text-dark-200 hover:text-white"
              }`}
            >
              <Users className="w-5 h-5" />
              <span className="font-medium">学生</span>
            </button>
            <button
              onClick={() => setRole("teacher")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg transition-all duration-300 ${
                role === "teacher"
                  ? "bg-primary-500 text-white shadow-lg shadow-primary-500/30"
                  : "text-dark-200 hover:text-white"
              }`}
            >
              <GraduationCap className="w-5 h-5" />
              <span className="font-medium">教师</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-dark-100 text-sm font-medium mb-2">
                {role === "teacher" ? "教师姓名" : "学生姓名"}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={`请输入${role === "teacher" ? "教师" : "学生"}姓名`}
                className="w-full px-4 py-3 bg-dark-500/50 border border-white/10 rounded-xl text-white placeholder-dark-300 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
              />
            </div>

            {role === "student" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                transition={{ duration: 0.3 }}
              >
                <label className="block text-dark-100 text-sm font-medium mb-2">
                  班级代码
                </label>
                <input
                  type="text"
                  value={classCode}
                  onChange={(e) => setClassCode(e.target.value)}
                  placeholder="请输入班级代码 (选填)"
                  className="w-full px-4 py-3 bg-dark-500/50 border border-white/10 rounded-xl text-white placeholder-dark-300 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-all"
                />
              </motion.div>
            )}

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={!name.trim()}
              className="w-full py-4 bg-gradient-to-r from-primary-500 to-primary-600 text-white font-semibold rounded-xl shadow-lg shadow-primary-500/30 hover:shadow-primary-500/50 transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>进入实验室</span>
              <ArrowRight className="w-5 h-5" />
            </motion.button>
          </form>

          <div className="mt-6 pt-6 border-t border-white/10">
            <p className="text-center text-dark-300 text-sm">
              {role === "teacher"
                ? "登录后可创建班级、监控学生实验进度"
                : "登录后可进行3D虚拟化学和物理实验"}
            </p>
          </div>
        </motion.div>

        <p className="text-center text-dark-300 text-xs mt-6">
          © 2024 Virtual Lab System | 安全 · 高效 · 创新
        </p>
      </motion.div>
    </div>
  );
}
