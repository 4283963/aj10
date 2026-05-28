import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  FlaskConical,
  Zap,
  ArrowLeft,
  BookOpen,
  Clock,
  Award,
  Play,
  LogOut,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useLabStore } from "@/store/useLabStore";

const chemistryLabs = [
  {
    id: "chem-1",
    name: "酸碱中和反应",
    description: "探索盐酸与氢氧化钠的中和反应，观察酚酞指示剂变色现象",
    difficulty: "easy" as const,
    duration: "15分钟",
    points: 100,
  },
  {
    id: "chem-2",
    name: "硫酸铜与氢氧化钠反应",
    description: "观察蓝色沉淀生成，学习复分解反应原理",
    difficulty: "medium" as const,
    duration: "20分钟",
    points: 150,
  },
  {
    id: "chem-3",
    name: "碳酸钠与盐酸反应",
    description: "观察二氧化碳气体产生，了解气体收集方法",
    difficulty: "medium" as const,
    duration: "25分钟",
    points: 180,
  },
];

const physicsLabs = [
  {
    id: "phys-1",
    name: "简单串联电路",
    description: "搭建基本串联电路，学习欧姆定律的应用",
    difficulty: "easy" as const,
    duration: "15分钟",
    points: 100,
  },
  {
    id: "phys-2",
    name: "并联电路实验",
    description: "探索并联电路特性，测量各支路电流电压",
    difficulty: "medium" as const,
    duration: "20分钟",
    points: 150,
  },
  {
    id: "phys-3",
    name: "滑动变阻器的使用",
    description: "学习滑动变阻器原理，观察灯泡亮度变化",
    difficulty: "hard" as const,
    duration: "25分钟",
    points: 200,
  },
];

export default function StudentLobby() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const setCurrentLabType = useLabStore((state) => state.setCurrentLabType);
  const setLabSessionId = useLabStore((state) => state.setLabSessionId);
  const navigate = useNavigate();

  const handleStartLab = (type: "chemistry" | "physics", labId: string) => {
    setCurrentLabType(type);
    setLabSessionId(`session-${Date.now()}`);
    navigate(`/student/lab/${type}`);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return "text-lab-success";
      case "medium":
        return "text-lab-warning";
      case "hard":
        return "text-lab-danger";
      default:
        return "text-dark-200";
    }
  };

  const getDifficultyBg = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return "bg-lab-success/20";
      case "medium":
        return "bg-lab-warning/20";
      case "hard":
        return "bg-lab-danger/20";
      default:
        return "bg-dark-500";
    }
  };

  const getDifficultyLabel = (difficulty: string) => {
    switch (difficulty) {
      case "easy":
        return "简单";
      case "medium":
        return "中等";
      case "hard":
        return "困难";
      default:
        return difficulty;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-600 via-dark-700 to-dark-800">
      <header className="bg-dark-500/50 backdrop-blur-xl border-b border-white/10 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg hover:bg-white/10 text-dark-200 hover:text-white transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2">
              <FlaskConical className="w-8 h-8 text-primary-400" />
              <span className="font-orbitron font-bold text-xl text-white">VIRTUAL LAB</span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-white font-medium">{user?.name}</p>
              <p className="text-dark-200 text-sm">
                学号: {user?.studentNo || "未分配"}
              </p>
            </div>
            <div className="w-10 h-10 rounded-full bg-primary-500/20 flex items-center justify-center">
              <span className="text-primary-400 font-bold">
                {user?.name?.charAt(0) || "S"}
              </span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-bold text-white mb-2">实验大厅</h1>
          <p className="text-dark-200">选择一个实验开始探索科学的奥秘</p>
        </motion.div>

        <section className="mb-12">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-xl bg-primary-500/20">
              <FlaskConical className="w-6 h-6 text-primary-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">化学实验</h2>
              <p className="text-dark-200 text-sm">探索物质变化与反应规律</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {chemistryLabs.map((lab, index) => (
              <motion.div
                key={lab.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -4, scale: 1.02 }}
                className="group relative bg-dark-500/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 hover:border-primary-500/50 transition-all duration-300 overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-4">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${getDifficultyBg(
                        lab.difficulty
                      )} ${getDifficultyColor(lab.difficulty)}`}
                    >
                      {getDifficultyLabel(lab.difficulty)}
                    </span>
                    <Award className="w-5 h-5 text-lab-warning" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2 group-hover:text-primary-400 transition-colors">
                    {lab.name}
                  </h3>
                  <p className="text-dark-200 text-sm mb-4 line-clamp-2">
                    {lab.description}
                  </p>
                  <div className="flex items-center justify-between text-sm text-dark-300 mb-4">
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      <span>{lab.duration}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <BookOpen className="w-4 h-4" />
                      <span>{lab.points} 积分</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleStartLab("chemistry", lab.id)}
                    className="w-full py-3 bg-primary-500/20 text-primary-400 font-medium rounded-xl hover:bg-primary-500 hover:text-white transition-all duration-300 flex items-center justify-center gap-2 group/btn"
                  >
                    <Play className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />
                    <span>开始实验</span>
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 rounded-xl bg-lab-warning/20">
              <Zap className="w-6 h-6 text-lab-warning" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">物理实验</h2>
              <p className="text-dark-200 text-sm">探索电路与电磁的奥秘</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {physicsLabs.map((lab, index) => (
              <motion.div
                key={lab.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 + 0.3 }}
                whileHover={{ y: -4, scale: 1.02 }}
                className="group relative bg-dark-500/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 hover:border-lab-warning/50 transition-all duration-300 overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-lab-warning/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-4">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${getDifficultyBg(
                        lab.difficulty
                      )} ${getDifficultyColor(lab.difficulty)}`}
                    >
                      {getDifficultyLabel(lab.difficulty)}
                    </span>
                    <Award className="w-5 h-5 text-lab-warning" />
                  </div>
                  <h3 className="text-lg font-bold text-white mb-2 group-hover:text-lab-warning transition-colors">
                    {lab.name}
                  </h3>
                  <p className="text-dark-200 text-sm mb-4 line-clamp-2">
                    {lab.description}
                  </p>
                  <div className="flex items-center justify-between text-sm text-dark-300 mb-4">
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      <span>{lab.duration}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <BookOpen className="w-4 h-4" />
                      <span>{lab.points} 积分</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleStartLab("physics", lab.id)}
                    className="w-full py-3 bg-lab-warning/20 text-lab-warning font-medium rounded-xl hover:bg-lab-warning hover:text-dark-800 transition-all duration-300 flex items-center justify-center gap-2 group/btn"
                  >
                    <Play className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />
                    <span>开始实验</span>
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
