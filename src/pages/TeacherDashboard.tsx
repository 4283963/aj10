import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  GraduationCap,
  Users,
  FlaskConical,
  BarChart3,
  Settings,
  Eye,
  Clock,
  Circle,
  Plus,
  LogOut,
  Zap,
  Package,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";

const mockStudents = [
  {
    id: "1",
    name: "张三",
    studentNo: "S001",
    isOnline: true,
    currentLab: "酸碱中和反应",
    labType: "chemistry",
    progress: 75,
    lastAction: "2分钟前",
  },
  {
    id: "2",
    name: "李四",
    studentNo: "S002",
    isOnline: true,
    currentLab: "简单串联电路",
    labType: "physics",
    progress: 45,
    lastAction: "30秒前",
  },
  {
    id: "3",
    name: "王五",
    studentNo: "S003",
    isOnline: false,
    currentLab: undefined,
    labType: undefined,
    progress: 0,
    lastAction: "1小时前",
  },
  {
    id: "4",
    name: "赵六",
    studentNo: "S004",
    isOnline: true,
    currentLab: "硫酸铜与氢氧化钠反应",
    labType: "chemistry",
    progress: 90,
    lastAction: "刚刚",
  },
  {
    id: "5",
    name: "钱七",
    studentNo: "S005",
    isOnline: true,
    currentLab: "并联电路实验",
    labType: "physics",
    progress: 60,
    lastAction: "1分钟前",
  },
  {
    id: "6",
    name: "孙八",
    studentNo: "S006",
    isOnline: false,
    currentLab: undefined,
    labType: undefined,
    progress: 0,
    lastAction: "2小时前",
  },
];

const tabs = [
  { id: "overview", name: "班级概览", icon: BarChart3 },
  { id: "monitor", name: "实时监控", icon: Eye },
  { id: "materials", name: "耗材管理", icon: Package },
  { id: "settings", name: "班级设置", icon: Settings },
];

export default function TeacherDashboard() {
  const [activeTab, setActiveTab] = useState("overview");
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const onlineCount = mockStudents.filter((s) => s.isOnline).length;
  const chemistryCount = mockStudents.filter(
    (s) => s.labType === "chemistry"
  ).length;
  const physicsCount = mockStudents.filter(
    (s) => s.labType === "physics"
  ).length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-dark-600 via-dark-700 to-dark-800 flex">
      <aside className="w-64 bg-dark-500/50 backdrop-blur-xl border-r border-white/10 flex flex-col">
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-primary-500/20">
              <GraduationCap className="w-6 h-6 text-primary-400" />
            </div>
            <div>
              <h1 className="font-orbitron font-bold text-white">VIRTUAL LAB</h1>
              <p className="text-xs text-dark-200">教师控制台</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4">
          <div className="space-y-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 ${
                  activeTab === tab.id
                    ? "bg-primary-500 text-white shadow-lg shadow-primary-500/30"
                    : "text-dark-200 hover:bg-white/5 hover:text-white"
                }`}
              >
                <tab.icon className="w-5 h-5" />
                <span className="font-medium">{tab.name}</span>
              </button>
            ))}
          </div>
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-dark-600/50">
            <div className="w-10 h-10 rounded-full bg-primary-500/20 flex items-center justify-center">
              <span className="text-primary-400 font-bold">
                {user?.name?.charAt(0) || "T"}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white font-medium truncate">{user?.name}</p>
              <p className="text-dark-200 text-sm">教师</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg hover:bg-white/10 text-dark-200 hover:text-white transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <AnimatePresence mode="wait">
          {activeTab === "overview" && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="p-8"
            >
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-white mb-2">班级概览</h2>
                <p className="text-dark-200">查看班级整体学习情况</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <motion.div
                  whileHover={{ y: -4 }}
                  className="bg-dark-500/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 rounded-xl bg-primary-500/20">
                      <Users className="w-6 h-6 text-primary-400" />
                    </div>
                    <span className="text-dark-300 text-sm">班级总人数</span>
                  </div>
                  <p className="text-3xl font-bold text-white">
                    {mockStudents.length}
                  </p>
                </motion.div>

                <motion.div
                  whileHover={{ y: -4 }}
                  className="bg-dark-500/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 rounded-xl bg-lab-success/20">
                      <Circle className="w-6 h-6 text-lab-success" />
                    </div>
                    <span className="text-dark-300 text-sm">在线人数</span>
                  </div>
                  <p className="text-3xl font-bold text-lab-success">
                    {onlineCount}
                  </p>
                </motion.div>

                <motion.div
                  whileHover={{ y: -4 }}
                  className="bg-dark-500/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 rounded-xl bg-primary-500/20">
                      <FlaskConical className="w-6 h-6 text-primary-400" />
                    </div>
                    <span className="text-dark-300 text-sm">化学实验中</span>
                  </div>
                  <p className="text-3xl font-bold text-white">
                    {chemistryCount}
                  </p>
                </motion.div>

                <motion.div
                  whileHover={{ y: -4 }}
                  className="bg-dark-500/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="p-3 rounded-xl bg-lab-warning/20">
                      <Zap className="w-6 h-6 text-lab-warning" />
                    </div>
                    <span className="text-dark-300 text-sm">物理实验中</span>
                  </div>
                  <p className="text-3xl font-bold text-white">
                    {physicsCount}
                  </p>
                </motion.div>
              </div>

              <div className="bg-dark-500/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-lg font-bold text-white">学生列表</h3>
                  <button className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-xl hover:bg-primary-600 transition-colors">
                    <Plus className="w-4 h-4" />
                    <span>添加学生</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="text-left text-dark-200 text-sm">
                        <th className="pb-4 font-medium">学生</th>
                        <th className="pb-4 font-medium">学号</th>
                        <th className="pb-4 font-medium">状态</th>
                        <th className="pb-4 font-medium">当前实验</th>
                        <th className="pb-4 font-medium">进度</th>
                        <th className="pb-4 font-medium">最近活动</th>
                        <th className="pb-4 font-medium">操作</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {mockStudents.map((student) => (
                        <tr key={student.id} className="text-white">
                          <td className="py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center">
                                <span className="text-primary-400 text-sm font-medium">
                                  {student.name.charAt(0)}
                                </span>
                              </div>
                              <span>{student.name}</span>
                            </div>
                          </td>
                          <td className="py-4 text-dark-200">
                            {student.studentNo}
                          </td>
                          <td className="py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs ${
                                student.isOnline
                                  ? "bg-lab-success/20 text-lab-success"
                                  : "bg-dark-400/50 text-dark-200"
                              }`}
                            >
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  student.isOnline
                                    ? "bg-lab-success animate-pulse"
                                    : "bg-dark-300"
                                }`}
                              />
                              {student.isOnline ? "在线" : "离线"}
                            </span>
                          </td>
                          <td className="py-4">
                            {student.currentLab ? (
                              <span
                                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs ${
                                  student.labType === "chemistry"
                                    ? "bg-primary-500/20 text-primary-400"
                                    : "bg-lab-warning/20 text-lab-warning"
                                }`}
                              >
                                {student.labType === "chemistry" ? (
                                  <FlaskConical className="w-3 h-3" />
                                ) : (
                                  <Zap className="w-3 h-3" />
                                )}
                                {student.currentLab}
                              </span>
                            ) : (
                              <span className="text-dark-300">-</span>
                            )}
                          </td>
                          <td className="py-4">
                            {student.progress > 0 ? (
                              <div className="flex items-center gap-2">
                                <div className="w-24 h-2 bg-dark-400/50 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-primary-500 rounded-full transition-all"
                                    style={{ width: `${student.progress}%` }}
                                  />
                                </div>
                                <span className="text-sm text-dark-200">
                                  {student.progress}%
                                </span>
                              </div>
                            ) : (
                              <span className="text-dark-300">-</span>
                            )}
                          </td>
                          <td className="py-4">
                            <div className="flex items-center gap-1 text-dark-200 text-sm">
                              <Clock className="w-4 h-4" />
                              {student.lastAction}
                            </div>
                          </td>
                          <td className="py-4">
                            <button className="p-2 rounded-lg hover:bg-white/10 text-dark-200 hover:text-white transition-colors">
                              <Eye className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "monitor" && (
            <motion.div
              key="monitor"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="p-8"
            >
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-white mb-2">实时监控</h2>
                <p className="text-dark-200">查看学生实验操作画面</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {mockStudents
                  .filter((s) => s.isOnline)
                  .map((student, index) => (
                    <motion.div
                      key={student.id}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.1 }}
                      whileHover={{ scale: 1.02 }}
                      className="bg-dark-500/50 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden"
                    >
                      <div className="aspect-video bg-dark-600 relative">
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="text-center">
                            {student.labType === "chemistry" ? (
                              <FlaskConical className="w-16 h-16 text-primary-400/50 mx-auto mb-2" />
                            ) : (
                              <Zap className="w-16 h-16 text-lab-warning/50 mx-auto mb-2" />
                            )}
                            <p className="text-dark-300 text-sm">
                              实验进行中...
                            </p>
                          </div>
                        </div>
                        <div className="absolute top-3 left-3">
                          <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-xs bg-lab-success/20 text-lab-success">
                            <span className="w-2 h-2 rounded-full bg-lab-success animate-pulse" />
                            直播中
                          </span>
                        </div>
                        <div className="absolute top-3 right-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs ${
                              student.labType === "chemistry"
                                ? "bg-primary-500/20 text-primary-400"
                                : "bg-lab-warning/20 text-lab-warning"
                            }`}
                          >
                            {student.labType === "chemistry" ? "化学" : "物理"}
                          </span>
                        </div>
                      </div>
                      <div className="p-4">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center">
                              <span className="text-primary-400 text-sm font-medium">
                                {student.name.charAt(0)}
                              </span>
                            </div>
                            <div>
                              <p className="text-white font-medium">
                                {student.name}
                              </p>
                              <p className="text-dark-300 text-xs">
                                {student.studentNo}
                              </p>
                            </div>
                          </div>
                          <button className="p-2 rounded-lg bg-primary-500/20 text-primary-400 hover:bg-primary-500 hover:text-white transition-all">
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                        <p className="text-dark-200 text-sm truncate">
                          {student.currentLab}
                        </p>
                        <div className="mt-3">
                          <div className="flex items-center justify-between text-xs text-dark-300 mb-1">
                            <span>实验进度</span>
                            <span>{student.progress}%</span>
                          </div>
                          <div className="w-full h-1.5 bg-dark-400/50 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary-500 rounded-full"
                              style={{ width: `${student.progress}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
              </div>
            </motion.div>
          )}

          {activeTab === "materials" && (
            <motion.div
              key="materials"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="p-8"
            >
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-white mb-2">耗材管理</h2>
                <p className="text-dark-200">管理实验耗材库存</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-dark-500/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                  <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <FlaskConical className="w-5 h-5 text-primary-400" />
                    化学试剂
                  </h3>
                  <div className="space-y-4">
                    {[
                      { name: "盐酸", stock: 1000, unit: "mL", used: 250 },
                      { name: "氢氧化钠", stock: 1000, unit: "mL", used: 180 },
                      { name: "硫酸铜", stock: 500, unit: "mL", used: 120 },
                      { name: "酚酞试剂", stock: 200, unit: "mL", used: 50 },
                    ].map((item) => (
                      <div key={item.name}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-white">{item.name}</span>
                          <span className="text-dark-200 text-sm">
                            {item.stock - item.used} / {item.stock} {item.unit}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-dark-400/50 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary-500 rounded-full transition-all"
                            style={{
                              width: `${((item.stock - item.used) / item.stock) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-dark-500/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6">
                  <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-lab-warning" />
                    电路元件
                  </h3>
                  <div className="space-y-4">
                    {[
                      { name: "电池 (1.5V)", stock: 50, unit: "个", used: 12 },
                      { name: "电阻 (10Ω)", stock: 100, unit: "个", used: 25 },
                      { name: "小灯泡", stock: 80, unit: "个", used: 15 },
                      { name: "开关", stock: 60, unit: "个", used: 10 },
                    ].map((item) => (
                      <div key={item.name}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-white">{item.name}</span>
                          <span className="text-dark-200 text-sm">
                            {item.stock - item.used} / {item.stock} {item.unit}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-dark-400/50 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-lab-warning rounded-full transition-all"
                            style={{
                              width: `${((item.stock - item.used) / item.stock) * 100}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === "settings" && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="p-8"
            >
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-white mb-2">班级设置</h2>
                <p className="text-dark-200">管理班级基本信息</p>
              </div>

              <div className="bg-dark-500/50 backdrop-blur-xl border border-white/10 rounded-2xl p-6 max-w-2xl">
                <div className="space-y-6">
                  <div>
                    <label className="block text-dark-100 text-sm font-medium mb-2">
                      班级名称
                    </label>
                    <input
                      type="text"
                      defaultValue="高三(1)班"
                      className="w-full px-4 py-3 bg-dark-600/50 border border-white/10 rounded-xl text-white placeholder-dark-300 focus:outline-none focus:border-primary-500 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-dark-100 text-sm font-medium mb-2">
                      班级代码
                    </label>
                    <div className="flex gap-3">
                      <input
                        type="text"
                        defaultValue="CLASS001"
                        readOnly
                        className="flex-1 px-4 py-3 bg-dark-600/50 border border-white/10 rounded-xl text-white font-mono"
                      />
                      <button className="px-4 py-3 bg-primary-500/20 text-primary-400 rounded-xl hover:bg-primary-500 hover:text-white transition-all">
                        重新生成
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-dark-100 text-sm font-medium mb-2">
                      年级
                    </label>
                    <select className="w-full px-4 py-3 bg-dark-600/50 border border-white/10 rounded-xl text-white focus:outline-none focus:border-primary-500 transition-all">
                      <option>高一</option>
                      <option>高二</option>
                      <option selected>高三</option>
                    </select>
                  </div>
                  <button className="w-full py-3 bg-primary-500 text-white font-medium rounded-xl hover:bg-primary-600 transition-colors">
                    保存设置
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
