import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import { motion, AnimatePresence } from "framer-motion";
import * as THREE from "three";
import {
  FlaskConical,
  ArrowLeft,
  RotateCcw,
  Thermometer,
  Droplets,
  Info,
  Zap,
  AlertTriangle,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useLabStore } from "@/store/useLabStore";
import { CHEMICALS, mixSolutions, getPHColor, checkDangerOperation, type DangerOperation } from "@/utils/chemistryEngine";
import { useWebSocket } from "@/hooks/useWebSocket";
import ExplosionEffect from "@/components/ExplosionEffect";
import type { Beaker, Solution } from "../../shared/types";

const glassMaterial = new THREE.MeshPhysicalMaterial({
  color: "#ffffff",
  transparent: true,
  opacity: 0.2,
  roughness: 0,
  metalness: 0.1,
  transmission: 0.9,
  thickness: 0.1,
});

const glassBottomMaterial = new THREE.MeshPhysicalMaterial({
  color: "#ffffff",
  transparent: true,
  opacity: 0.2,
  roughness: 0,
  metalness: 0.1,
  transmission: 0.9,
  side: THREE.DoubleSide,
});

const tableMaterial = new THREE.MeshStandardMaterial({
  color: "#1a1a2e",
  roughness: 0.8,
});

const tableBaseMaterial = new THREE.MeshStandardMaterial({
  color: "#2d2d44",
  roughness: 0.7,
});

const bubbleMaterial = new THREE.PointsMaterial({
  size: 0.02,
  color: "#ffffff",
  transparent: true,
  opacity: 0.6,
});

function Beaker3D({
  position,
  solutions,
  isHeating,
  onClick,
}: {
  position: [number, number, number];
  solutions: Solution[];
  isHeating: boolean;
  onClick: () => void;
}) {
  const beakerRef = useRef<THREE.Group>(null);
  const liquidRef = useRef<THREE.Mesh>(null);
  const bubbleRef = useRef<THREE.Points>(null);

  const { finalSolution, pH } = useMemo(
    () => mixSolutions(solutions),
    [solutions]
  );

  const totalVolume = useMemo(
    () => solutions.reduce((sum, s) => sum + s.volume, 0),
    [solutions]
  );

  const liquidHeight = useMemo(
    () => Math.min(totalVolume / 100, 0.8),
    [totalVolume]
  );

  const liquidColor = finalSolution?.color || "#E5E6EB";

  const bubbleCount = isHeating ? 30 : 0;

  const bubblePositions = useRef<Float32Array | null>(null);

  const bubbleGeometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    if (bubbleCount > 0) {
      bubblePositions.current = new Float32Array(bubbleCount * 3);
      for (let i = 0; i < bubbleCount; i++) {
        bubblePositions.current[i * 3] = (Math.random() - 0.5) * 0.4;
        bubblePositions.current[i * 3 + 1] = Math.random() * liquidHeight;
        bubblePositions.current[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
      }
      geo.setAttribute(
        "position",
        new THREE.BufferAttribute(bubblePositions.current, 3)
      );
    }
    return geo;
  }, [bubbleCount, liquidHeight]);

  useFrame(() => {
    if (bubbleRef.current && isHeating && bubblePositions.current) {
      const positions = bubblePositions.current;
      for (let i = 0; i < bubbleCount; i++) {
        positions[i * 3 + 1] += 0.008;
        if (positions[i * 3 + 1] > liquidHeight) {
          positions[i * 3 + 1] = 0;
          positions[i * 3] = (Math.random() - 0.5) * 0.4;
          positions[i * 3 + 2] = (Math.random() - 0.5) * 0.4;
        }
      }
      bubbleRef.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  const liquidMaterial = useMemo(() => {
    return new THREE.MeshPhysicalMaterial({
      color: liquidColor,
      transparent: true,
      opacity: 0.7,
      roughness: 0.1,
      metalness: 0,
    });
  }, [liquidColor]);

  return (
    <group ref={beakerRef} position={position} onClick={onClick}>
      <mesh position={[0, 0.5, 0]} material={glassMaterial}>
        <cylinderGeometry args={[0.5, 0.45, 1, 16, 1, true]} />
      </mesh>
      <mesh
        position={[0, 0.05, 0]}
        rotation={[Math.PI, 0, 0]}
        material={glassBottomMaterial}
      >
        <circleGeometry args={[0.45, 16]} />
      </mesh>

      {totalVolume > 0 && (
        <mesh ref={liquidRef} position={[0, liquidHeight / 2 + 0.1, 0]}>
          <cylinderGeometry args={[0.42, 0.38, liquidHeight, 16]} />
          <primitive object={liquidMaterial} attach="material" />
        </mesh>
      )}

      {isHeating && bubbleCount > 0 && (
        <points ref={bubbleRef} position={[0, 0.1, 0]} geometry={bubbleGeometry}>
          <primitive object={bubbleMaterial} attach="material" />
        </points>
      )}

      {isHeating && (
        <pointLight
          position={[0, -0.5, 0]}
          color="#FF6B00"
          intensity={1.5}
          distance={2}
        />
      )}
    </group>
  );
}

interface ExplosionData {
  active: boolean;
  position: [number, number, number];
  intensity: number;
  onComplete: () => void;
}

function LabScene({
  beakers,
  onBeakerClick,
  explosionData,
}: {
  beakers: Beaker[];
  onBeakerClick: (beakerId: string) => void;
  explosionData: ExplosionData | null;
}) {
  return (
    <>
      <ambientLight intensity={0.4} />
      <spotLight
        position={[5, 8, 5]}
        angle={0.3}
        penumbra={1}
        intensity={1}
        castShadow
        shadow-mapSize={[512, 512]}
      />
      <spotLight
        position={[-5, 8, -5]}
        angle={0.3}
        penumbra={1}
        intensity={0.4}
      />

      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.01, 0]}
        receiveShadow
        material={tableMaterial}
      >
        <planeGeometry args={[10, 10]} />
      </mesh>

      <mesh position={[0, -0.5, 0]} material={tableBaseMaterial}>
        <boxGeometry args={[8, 1, 5]} />
      </mesh>

      {beakers.map((beaker) => (
        <Beaker3D
          key={beaker.id}
          position={[beaker.position.x, beaker.position.y, beaker.position.z]}
          solutions={beaker.solutions}
          isHeating={beaker.isHeating}
          onClick={() => onBeakerClick(beaker.id)}
        />
      ))}

      {explosionData && (
        <ExplosionEffect
          position={explosionData.position}
          active={explosionData.active}
          intensity={explosionData.intensity}
          onComplete={explosionData.onComplete}
        />
      )}

      <ContactShadows
        position={[0, 0.01, 0]}
        opacity={0.5}
        scale={10}
        blur={2}
        far={4}
      />

      <OrbitControls
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minDistance={3}
        maxDistance={10}
        target={[0, 0.5, 0]}
      />
    </>
  );
}

export default function ChemistryLab() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const beakers = useLabStore((state) => state.chemistryLab.beakers);
  const addBeaker = useLabStore((state) => state.addBeaker);
  const updateBeaker = useLabStore((state) => state.updateBeaker);
  const resetChemistryLab = useLabStore((state) => state.resetChemistryLab);
  const { sendLabAction, isConnected, recordViolation } = useWebSocket();
  const navigate = useNavigate();

  const [selectedBeaker, setSelectedBeaker] = useState<string | null>(null);
  const [showChemicalPanel, setShowChemicalPanel] = useState(false);
  const [reactionInfo, setReactionInfo] = useState<string | null>(null);
  const [explosionData, setExplosionData] = useState<ExplosionData | null>(null);
  const [dangerWarning, setDangerWarning] = useState<DangerOperation | null>(null);
  const [showSafetyDialog, setShowSafetyDialog] = useState(false);

  const handleExplosionComplete = useCallback(() => {
    setExplosionData(null);
  }, []);

  const triggerExplosion = useCallback(
    (beakerId: string, intensity: number) => {
      const beaker = beakers.find((b) => b.id === beakerId);
      if (beaker) {
        setExplosionData({
          active: true,
          position: [beaker.position.x, beaker.position.y + 0.5, beaker.position.z],
          intensity,
          onComplete: handleExplosionComplete,
        });
      }
    },
    [beakers, handleExplosionComplete]
  );

  useEffect(() => {
    if (beakers.length === 0) {
      addBeaker({
        id: "beaker-1",
        position: { x: -1.5, y: 0, z: 0 },
        solutions: [],
        temperature: 25,
        isHeating: false,
      });
      addBeaker({
        id: "beaker-2",
        position: { x: 1.5, y: 0, z: 0 },
        solutions: [],
        temperature: 25,
        isHeating: false,
      });
    }
  }, [beakers.length, addBeaker]);

  const handleBeakerClick = (beakerId: string) => {
    setSelectedBeaker(beakerId);
    setShowChemicalPanel(true);
  };

  const reportDangerOperation = useCallback(
    (danger: DangerOperation, beakerId: string) => {
      if (isConnected) {
        recordViolation(
          user?.studentNo || "student-001",
          user?.name || "未知学生",
          "chemistry-lab",
          danger.id,
          danger.name,
          danger.description,
          beakerId
        );
      }
    },
    [isConnected, recordViolation, user?.studentNo, user?.name]
  );

  const handleAddChemical = (chemicalId: string, volume: number) => {
    if (!selectedBeaker) return;

    const chemical = CHEMICALS[chemicalId];
    if (!chemical) return;

    const beaker = beakers.find((b) => b.id === selectedBeaker);
    if (!beaker) return;

    const newSolution: Solution = {
      chemicalId,
      name: chemical.name,
      volume,
      concentration: chemical.concentration,
      pH: chemical.pH,
      color: chemical.color,
    };

    const danger = checkDangerOperation(beaker.solutions, newSolution);
    
    if (danger) {
      setDangerWarning(danger);
      setShowSafetyDialog(true);
      
      triggerExplosion(selectedBeaker, danger.explosionIntensity);
      
      reportDangerOperation(danger, selectedBeaker);
      
      setTimeout(() => {
        const updatedSolutions = [...beaker.solutions, newSolution];
        updateBeaker(selectedBeaker, { solutions: updatedSolutions });
        
        const result = mixSolutions(updatedSolutions);
        if (result.reaction) {
          setReactionInfo(`发生反应: ${result.reaction.type}${result.reaction.precipitate ? ` - 产生${result.reaction.precipitate}沉淀` : ""}${result.reaction.gas ? ` - 产生${result.reaction.gas}气体` : ""}`);
          setTimeout(() => setReactionInfo(null), 3000);
        }
      }, 100);
      
      return;
    }

    const updatedSolutions = [...beaker.solutions, newSolution];
    updateBeaker(selectedBeaker, { solutions: updatedSolutions });

    const result = mixSolutions(updatedSolutions);
    if (result.reaction) {
      setReactionInfo(`发生反应: ${result.reaction.type}${result.reaction.precipitate ? ` - 产生${result.reaction.precipitate}沉淀` : ""}${result.reaction.gas ? ` - 产生${result.reaction.gas}气体` : ""}`);
      setTimeout(() => setReactionInfo(null), 3000);
    }
  };

  const handleToggleHeating = () => {
    if (!selectedBeaker) return;
    const beaker = beakers.find((b) => b.id === selectedBeaker);
    if (beaker) {
      updateBeaker(selectedBeaker, { isHeating: !beaker.isHeating });
    }
  };

  const handleReset = () => {
    resetChemistryLab();
    setSelectedBeaker(null);
    setShowChemicalPanel(false);
    setExplosionData(null);
    setDangerWarning(null);
    addBeaker({
      id: "beaker-1",
      position: { x: -1.5, y: 0, z: 0 },
      solutions: [],
      temperature: 25,
      isHeating: false,
    });
    addBeaker({
      id: "beaker-2",
      position: { x: 1.5, y: 0, z: 0 },
      solutions: [],
      temperature: 25,
      isHeating: false,
    });
  };

  const handleBack = () => {
    navigate("/student/lobby");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const selectedBeakerData = beakers.find((b) => b.id === selectedBeaker);
  const { pH } = selectedBeakerData
    ? mixSolutions(selectedBeakerData.solutions)
    : { pH: 7 };

  return (
    <div className="h-screen bg-dark-800 flex flex-col overflow-hidden">
      <header className="bg-dark-600/80 backdrop-blur-xl border-b border-white/10 px-6 py-3 flex items-center justify-between z-20">
        <div className="flex items-center gap-4">
          <button
            onClick={handleBack}
            className="p-2 rounded-lg hover:bg-white/10 text-dark-200 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <FlaskConical className="w-6 h-6 text-primary-400" />
            <span className="font-orbitron font-bold text-white">化学实验室</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 px-4 py-2 bg-dark-500 text-dark-100 rounded-xl hover:bg-dark-400 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>重置实验</span>
          </button>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-white font-medium text-sm">{user?.name}</p>
              <p className="text-dark-300 text-xs">{user?.studentNo}</p>
            </div>
            <button
              onClick={handleLogout}
              className="w-8 h-8 rounded-full bg-primary-500/20 flex items-center justify-center hover:bg-primary-500/40 transition-colors"
            >
              <span className="text-primary-400 text-sm font-bold">
                {user?.name?.charAt(0) || "S"}
              </span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 relative">
        <Canvas
          camera={{ position: [0, 3, 6], fov: 50 }}
          shadows
          className="bg-dark-700"
          gl={{ antialias: true, powerPreference: "high-performance" }}
          dpr={[1, 2]}
        >
          <LabScene beakers={beakers} onBeakerClick={handleBeakerClick} explosionData={explosionData} />
        </Canvas>

        <AnimatePresence>
          {showSafetyDialog && dangerWarning && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute inset-0 z-40 flex items-center justify-center"
            >
              <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowSafetyDialog(false)} />
              <div className="relative bg-dark-600 border-2 border-lab-warning/50 rounded-2xl p-6 max-w-md mx-4 shadow-2xl">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-full bg-lab-warning/20 flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-lab-warning" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-lab-warning">危险操作警告</h3>
                    <p className="text-dark-300 text-sm">本次操作已被记录</p>
                  </div>
                </div>
                
                <div className="bg-dark-500/50 rounded-xl p-4 mb-4">
                  <p className="text-white font-medium mb-2">{dangerWarning.name}</p>
                  <p className="text-dark-200 text-sm">{dangerWarning.description}</p>
                </div>
                
                <div className="bg-lab-success/10 border border-lab-success/30 rounded-xl p-4 mb-4">
                  <p className="text-lab-success font-medium text-sm">正确操作方法：</p>
                  <p className="text-dark-200 text-sm mt-1">{dangerWarning.safeProcedure}</p>
                </div>
                
                <button
                  onClick={() => setShowSafetyDialog(false)}
                  className="w-full py-3 bg-lab-warning text-dark-800 font-bold rounded-xl hover:bg-lab-warning/90 transition-colors"
                >
                  我已了解，注意安全
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {reactionInfo && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 z-30"
            >
              <div className="flex items-center gap-2 px-6 py-3 bg-primary-500 text-white rounded-xl shadow-lg shadow-primary-500/30">
                <Zap className="w-5 h-5" />
                <span className="font-medium">{reactionInfo}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="absolute top-4 left-4 z-20 space-y-3">
          <div className="bg-dark-600/80 backdrop-blur-xl border border-white/10 rounded-xl p-4 w-56">
            <div className="flex items-center gap-2 mb-3">
              <Info className="w-4 h-4 text-primary-400" />
              <span className="text-white font-medium text-sm">实验说明</span>
            </div>
            <p className="text-dark-200 text-xs leading-relaxed">
              点击烧杯选中，然后从右侧面板添加化学试剂。观察溶液颜色变化和化学反应现象。
            </p>
          </div>

          {selectedBeakerData && (
            <div className="bg-dark-600/80 backdrop-blur-xl border border-white/10 rounded-xl p-4 w-56">
              <div className="flex items-center gap-2 mb-3">
                <Thermometer className="w-4 h-4 text-lab-warning" />
                <span className="text-white font-medium text-sm">状态信息</span>
              </div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-dark-200">温度</span>
                  <span className="text-white">{selectedBeakerData.temperature}°C</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-200">加热</span>
                  <span className={selectedBeakerData.isHeating ? "text-lab-warning" : "text-dark-300"}>
                    {selectedBeakerData.isHeating ? "开启" : "关闭"}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-dark-200">pH 值</span>
                  <div className="flex items-center gap-2">
                    <div
                      className="w-4 h-4 rounded-full"
                      style={{ backgroundColor: getPHColor(pH) }}
                    />
                    <span className="text-white">{pH.toFixed(1)}</span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-dark-200">溶液体积</span>
                  <span className="text-white">
                    {selectedBeakerData.solutions.reduce((sum, s) => sum + s.volume, 0)} mL
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        <AnimatePresence>
          {showChemicalPanel && (
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className="absolute top-0 right-0 h-full w-72 bg-dark-600/90 backdrop-blur-xl border-l border-white/10 z-30 overflow-y-auto"
            >
              <div className="p-4">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-white font-bold">化学试剂</h3>
                  <button
                    onClick={() => setShowChemicalPanel(false)}
                    className="p-1 rounded-lg hover:bg-white/10 text-dark-200 hover:text-white transition-colors"
                  >
                    ✕
                  </button>
                </div>

                <div className="mb-6">
                  <button
                    onClick={handleToggleHeating}
                    className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl transition-all ${
                      selectedBeakerData?.isHeating
                        ? "bg-lab-warning text-dark-800"
                        : "bg-dark-500 text-dark-100 hover:bg-dark-400"
                    }`}
                  >
                    <Thermometer className="w-5 h-5" />
                    <span>{selectedBeakerData?.isHeating ? "停止加热" : "开始加热"}</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {Object.entries(CHEMICALS).map(([id, chemical]) => (
                    <motion.button
                      key={id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleAddChemical(id, 20)}
                      className="w-full p-4 bg-dark-500/50 border border-white/10 rounded-xl hover:border-primary-500/50 transition-all text-left group"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="w-10 h-10 rounded-lg flex items-center justify-center"
                          style={{ backgroundColor: chemical.color + "40" }}
                        >
                          <Droplets
                            className="w-5 h-5"
                            style={{ color: chemical.color }}
                          />
                        </div>
                        <div className="flex-1">
                          <p className="text-white font-medium text-sm">{chemical.name}</p>
                          <p className="text-dark-300 text-xs">{chemical.formula}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-dark-200 text-xs">pH: {chemical.pH}</p>
                          <p className="text-primary-400 text-xs group-hover:underline">
                            +20mL
                          </p>
                        </div>
                      </div>
                    </motion.button>
                  ))}
                </div>

                {selectedBeakerData && selectedBeakerData.solutions.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-white/10">
                    <h4 className="text-white font-medium mb-3">当前溶液</h4>
                    <div className="space-y-2">
                      {selectedBeakerData.solutions.map((solution, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-2 bg-dark-500/30 rounded-lg"
                        >
                          <span className="text-dark-100 text-sm">{solution.name}</span>
                          <span className="text-dark-300 text-xs">{solution.volume}mL</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!showChemicalPanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20"
          >
            <div className="flex items-center gap-2 px-4 py-2 bg-dark-600/80 backdrop-blur-xl border border-white/10 rounded-full text-dark-200 text-sm">
              <Info className="w-4 h-4" />
              <span>点击烧杯添加化学试剂</span>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
