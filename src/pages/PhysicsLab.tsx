import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, ContactShadows } from "@react-three/drei";
import { motion, AnimatePresence } from "framer-motion";
import * as THREE from "three";
import {
  Zap,
  ArrowLeft,
  RotateCcw,
  Info,
  Power,
  Lightbulb,
  Box,
  SwitchCamera,
  LogOut,
} from "lucide-react";
import { useAuthStore } from "@/store/useAuthStore";
import { useLabStore } from "@/store/useLabStore";
import {
  calculateCircuit,
  formatCurrent,
  formatVoltage,
  formatResistance,
} from "@/utils/circuitEngine";
import { tubeGeometryPool, wireMaterialPool } from "@/utils/threeObjectPool";
import type { CircuitComponent, CircuitConnection } from "../../shared/types";

const COMPONENT_TEMPLATES = [
  { type: "battery" as const, name: "电池", voltage: 3, resistance: 0.1 },
  { type: "resistor" as const, name: "电阻 (10Ω)", resistance: 10 },
  { type: "bulb" as const, name: "小灯泡", resistance: 20 },
  { type: "switch" as const, name: "开关", resistance: 0.01 },
  { type: "wire" as const, name: "导线", resistance: 0.01 },
];

const batteryMaterial = new THREE.MeshStandardMaterial({
  color: "#1a1a2e",
  metalness: 0.8,
  roughness: 0.2,
});
const terminalYellow = new THREE.MeshStandardMaterial({
  color: "#FBBF24",
  metalness: 0.9,
  roughness: 0.1,
});
const terminalRed = new THREE.MeshStandardMaterial({
  color: "#EF4444",
  metalness: 0.9,
  roughness: 0.1,
});
const resistorMaterial = new THREE.MeshStandardMaterial({
  color: "#4B5563",
  metalness: 0.3,
  roughness: 0.7,
});
const terminalGray = new THREE.MeshStandardMaterial({
  color: "#6B7280",
  metalness: 0.8,
  roughness: 0.2,
});
const switchBase = new THREE.MeshStandardMaterial({
  color: "#374151",
  metalness: 0.5,
  roughness: 0.5,
});
const switchOn = new THREE.MeshStandardMaterial({
  color: "#22C55E",
  metalness: 0.8,
  roughness: 0.2,
});
const switchOff = new THREE.MeshStandardMaterial({
  color: "#EF4444",
  metalness: 0.8,
  roughness: 0.2,
});
const bulbGlass = new THREE.MeshStandardMaterial({
  color: "#FEF3C7",
  transparent: true,
  opacity: 0.7,
  emissive: "#FBBF24",
  emissiveIntensity: 0,
});

function Battery3D({
  position,
  rotation,
  voltage,
  isOn,
  onClick,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  voltage: number;
  isOn: boolean;
  onClick: () => void;
}) {
  const glowRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (glowRef.current && isOn) {
      const glow = (Math.sin(state.clock.elapsedTime * 2) + 1) / 2;
      const material = glowRef.current.material as THREE.MeshBasicMaterial;
      material.opacity = 0.5 + glow * 0.3;
    }
  });

  return (
    <group position={position} rotation={rotation} onClick={onClick}>
      <mesh position={[0, 0.15, 0]} castShadow material={batteryMaterial}>
        <boxGeometry args={[0.8, 0.3, 0.5]} />
      </mesh>
      <mesh position={[-0.35, 0.3, 0]} castShadow material={terminalYellow}>
        <cylinderGeometry args={[0.05, 0.05, 0.2, 8]} />
      </mesh>
      <mesh position={[0.35, 0.3, 0]} castShadow material={terminalRed}>
        <cylinderGeometry args={[0.05, 0.05, 0.2, 8]} />
      </mesh>
      {isOn && (
        <mesh ref={glowRef} position={[0, 0.3, 0]}>
          <planeGeometry args={[0.6, 0.1]} />
          <meshBasicMaterial color="#FBBF24" transparent opacity={0.8} />
        </mesh>
      )}
    </group>
  );
}

function Resistor3D({
  position,
  rotation,
  current,
  onClick,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  current: number;
  onClick: () => void;
}) {
  const heatIntensity = Math.min(current * 2, 1);
  const color = useMemo(() => {
    if (heatIntensity > 0) {
      return `hsl(${30 - heatIntensity * 30}, 80%, ${50 + heatIntensity * 20}%)`;
    }
    return "#4B5563";
  }, [heatIntensity]);

  return (
    <group position={position} rotation={rotation} onClick={onClick}>
      <mesh position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 0.6, 8]} />
        <meshStandardMaterial color={color} metalness={0.3} roughness={0.7} />
      </mesh>
      <mesh position={[-0.4, 0.1, 0]} castShadow material={terminalGray}>
        <cylinderGeometry args={[0.03, 0.03, 0.2, 8]} />
      </mesh>
      <mesh position={[0.4, 0.1, 0]} castShadow material={terminalGray}>
        <cylinderGeometry args={[0.03, 0.03, 0.2, 8]} />
      </mesh>
    </group>
  );
}

function Bulb3D({
  position,
  rotation,
  brightness,
  onClick,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  brightness: number;
  onClick: () => void;
}) {
  const glowRef = useRef<THREE.PointLight>(null);
  const bulbRef = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (glowRef.current) {
      glowRef.current.intensity = brightness * 5;
    }
    if (bulbRef.current) {
      const mat = bulbRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = brightness;
      mat.opacity = brightness > 0 ? 0.7 : 0.5;
    }
  });

  return (
    <group position={position} rotation={rotation} onClick={onClick}>
      <mesh position={[0, 0.1, 0]} castShadow material={terminalGray}>
        <cylinderGeometry args={[0.1, 0.08, 0.2, 8]} />
      </mesh>
      <mesh ref={bulbRef} position={[0, 0.35, 0]} castShadow>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial
          color={brightness > 0 ? "#FEF3C7" : "#E5E7EB"}
          transparent
          opacity={brightness > 0 ? 0.7 : 0.5}
          emissive={brightness > 0 ? "#FBBF24" : "#000000"}
          emissiveIntensity={brightness}
        />
      </mesh>
      <mesh position={[0, 0.35, 0]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshBasicMaterial
          color="#FBBF24"
          transparent
          opacity={brightness * 0.8}
        />
      </mesh>
      {brightness > 0 && (
        <pointLight
          ref={glowRef}
          position={[0, 0.35, 0]}
          color="#FBBF24"
          intensity={brightness * 5}
          distance={3}
        />
      )}
    </group>
  );
}

function Switch3D({
  position,
  rotation,
  isOn,
  onClick,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  isOn: boolean;
  onClick: () => void;
}) {
  return (
    <group position={position} rotation={rotation} onClick={onClick}>
      <mesh position={[0, 0.05, 0]} castShadow receiveShadow material={switchBase}>
        <boxGeometry args={[0.4, 0.1, 0.3]} />
      </mesh>
      <mesh
        position={isOn ? [0.15, 0.2, 0] : [-0.15, 0.15, 0]}
        rotation={isOn ? [0, 0, -0.3] : [0, 0, 0.3]}
        castShadow
        material={isOn ? switchOn : switchOff}
      >
        <boxGeometry args={[0.05, 0.25, 0.05]} />
      </mesh>
      <mesh position={[-0.15, 0.05, 0]} castShadow material={terminalGray}>
        <cylinderGeometry args={[0.04, 0.04, 0.15, 8]} />
      </mesh>
      <mesh position={[0.15, 0.05, 0]} castShadow material={terminalGray}>
        <cylinderGeometry args={[0.04, 0.04, 0.15, 8]} />
      </mesh>
    </group>
  );
}

function Wire3D({
  start,
  end,
  current,
}: {
  start: [number, number, number];
  end: [number, number, number];
  current: number;
}) {
  const material = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: current > 0 ? "#FBBF24" : "#6B7280",
      emissive: current > 0 ? "#FBBF24" : "#000000",
      emissiveIntensity: current * 0.5,
      metalness: 0.8,
      roughness: 0.2,
    });
    return mat;
  }, [current]);

  const geometry = useMemo(() => {
    return tubeGeometryPool.acquire(start, end, 12, 0.02, 6);
  }, [start, end]);

  return (
    <mesh geometry={geometry} material={material} />
  );
}

function LabScene({
  components,
  connections,
  calculations,
  onComponentClick,
}: {
  components: CircuitComponent[];
  connections: CircuitConnection[];
  calculations: { totalCurrent: number; componentValues: Record<string, any> };
  onComponentClick: (componentId: string) => void;
}) {
  const getComponentPosition = (comp: CircuitComponent): [number, number, number] => {
    return [comp.position.x, 0, comp.position.y];
  };

  const memoizedConnections = useMemo(() => {
    return connections.map((conn) => {
      const fromComp = components.find((c) => c.id === conn.from.componentId);
      const toComp = components.find((c) => c.id === conn.to.componentId);
      if (!fromComp || !toComp) return null;
      return {
        conn,
        start: getComponentPosition(fromComp),
        end: getComponentPosition(toComp),
      };
    }).filter(Boolean);
  }, [connections, components]);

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

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[12, 8]} />
        <meshStandardMaterial color="#1a1a2e" roughness={0.8} />
      </mesh>

      <mesh position={[0, -0.5, 0]}>
        <boxGeometry args={[10, 1, 6]} />
        <meshStandardMaterial color="#2d2d44" roughness={0.7} />
      </mesh>

      {memoizedConnections.map((item, idx) => {
        if (!item) return null;
        return (
          <Wire3D
            key={item.conn.id}
            start={item.start}
            end={item.end}
            current={calculations.totalCurrent}
          />
        );
      })}

      {components.map((comp) => {
        const pos: [number, number, number] = [comp.position.x, 0, comp.position.y];
        const rot: [number, number, number] = [0, comp.rotation, 0];
        const compValue = calculations.componentValues[comp.id] || { current: 0 };

        if (comp.type === "battery") {
          return (
            <Battery3D
              key={comp.id}
              position={pos}
              rotation={rot}
              voltage={comp.properties.voltage || 3}
              isOn={calculations.totalCurrent > 0}
              onClick={() => onComponentClick(comp.id)}
            />
          );
        }
        if (comp.type === "resistor") {
          return (
            <Resistor3D
              key={comp.id}
              position={pos}
              rotation={rot}
              current={compValue.current}
              onClick={() => onComponentClick(comp.id)}
            />
          );
        }
        if (comp.type === "bulb") {
          return (
            <Bulb3D
              key={comp.id}
              position={pos}
              rotation={rot}
              brightness={comp.brightness || 0}
              onClick={() => onComponentClick(comp.id)}
            />
          );
        }
        if (comp.type === "switch") {
          return (
            <Switch3D
              key={comp.id}
              position={pos}
              rotation={rot}
              isOn={comp.isOn || false}
              onClick={() => onComponentClick(comp.id)}
            />
          );
        }
        return null;
      })}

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
        maxDistance={12}
        target={[0, 0.5, 0]}
      />
    </>
  );
}

export default function PhysicsLab() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const { components, connections, calculations } = useLabStore(
    (state) => state.physicsLab
  );
  const addComponent = useLabStore((state) => state.addComponent);
  const updateComponent = useLabStore((state) => state.updateComponent);
  const addConnection = useLabStore((state) => state.addConnection);
  const setCalculations = useLabStore((state) => state.setCalculations);
  const resetPhysicsLab = useLabStore((state) => state.resetPhysicsLab);
  const navigate = useNavigate();

  const [selectedComponent, setSelectedComponent] = useState<string | null>(null);
  const [showComponentPanel, setShowComponentPanel] = useState(false);
  const [connectingFrom, setConnectingFrom] = useState<string | null>(null);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    if (components.length === 0) {
      addComponent({
        id: "battery-1",
        type: "battery",
        position: { x: -3, y: -1 },
        rotation: 0,
        properties: { voltage: 3, resistance: 0.1 },
      });
      addComponent({
        id: "switch-1",
        type: "switch",
        position: { x: -1, y: -1 },
        rotation: 0,
        properties: { resistance: 0.01 },
        isOn: false,
      });
      addComponent({
        id: "bulb-1",
        type: "bulb",
        position: { x: 1, y: -1 },
        rotation: 0,
        properties: { resistance: 20 },
        brightness: 0,
      });
      addComponent({
        id: "resistor-1",
        type: "resistor",
        position: { x: 3, y: -1 },
        rotation: 0,
        properties: { resistance: 10 },
      });

      addConnection({
        id: "conn-1",
        from: { componentId: "battery-1", terminal: 1 },
        to: { componentId: "switch-1", terminal: 0 },
      });
      addConnection({
        id: "conn-2",
        from: { componentId: "switch-1", terminal: 1 },
        to: { componentId: "bulb-1", terminal: 0 },
      });
      addConnection({
        id: "conn-3",
        from: { componentId: "bulb-1", terminal: 1 },
        to: { componentId: "resistor-1", terminal: 0 },
      });
    }
  }, [components.length, addComponent, addConnection]);

  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      const newCalculations = calculateCircuit(components, connections);
      setCalculations(newCalculations);

      components.forEach((comp) => {
        if (comp.type === "bulb") {
          const brightness = Math.min(1, newCalculations.totalCurrent / 0.15);
          updateComponent(comp.id, { brightness });
        }
      });
    }, 16);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [components, connections, setCalculations, updateComponent]);

  const handleComponentClick = (componentId: string) => {
    const component = components.find((c) => c.id === componentId);

    if (connectingFrom) {
      if (connectingFrom !== componentId) {
        const newConnection: CircuitConnection = {
          id: `conn-${Date.now()}`,
          from: { componentId: connectingFrom, terminal: 1 },
          to: { componentId, terminal: 0 },
        };
        addConnection(newConnection);
      }
      setConnectingFrom(null);
      return;
    }

    if (component?.type === "switch") {
      updateComponent(componentId, { isOn: !component.isOn });
      return;
    }

    setSelectedComponent(componentId);
    setShowComponentPanel(true);
  };

  const handleAddComponent = (template: typeof COMPONENT_TEMPLATES[0]) => {
    const newComponent: CircuitComponent = {
      id: `${template.type}-${Date.now()}`,
      type: template.type,
      position: {
        x: (Math.random() - 0.5) * 6,
        y: (Math.random() - 0.5) * 4,
      },
      rotation: 0,
      properties: {
        voltage: template.voltage,
        resistance: template.resistance,
      },
      isOn: template.type === "switch" ? false : undefined,
      brightness: template.type === "bulb" ? 0 : undefined,
    };
    addComponent(newComponent);
    setShowComponentPanel(false);
  };

  const handleStartConnect = () => {
    setConnectingFrom(selectedComponent);
    setShowComponentPanel(false);
  };

  const handleReset = () => {
    resetPhysicsLab();
    setSelectedComponent(null);
    setShowComponentPanel(false);
    setConnectingFrom(null);
  };

  const handleBack = () => {
    navigate("/student/lobby");
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const selectedComponentData = components.find((c) => c.id === selectedComponent);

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
            <Zap className="w-6 h-6 text-lab-warning" />
            <span className="font-orbitron font-bold text-white">物理实验室</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setShowComponentPanel(true)}
            className="flex items-center gap-2 px-4 py-2 bg-lab-warning/20 text-lab-warning rounded-xl hover:bg-lab-warning hover:text-dark-800 transition-all"
          >
            <Box className="w-4 h-4" />
            <span>添加元件</span>
          </button>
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
          camera={{ position: [0, 6, 8], fov: 50 }}
          shadows
          className="bg-dark-700"
          gl={{ antialias: true, powerPreference: "high-performance" }}
          dpr={[1, 2]}
        >
          <LabScene
            components={components}
            connections={connections}
            calculations={calculations}
            onComponentClick={handleComponentClick}
          />
        </Canvas>

        <div className="absolute top-4 left-4 z-20 space-y-3">
          <div className="bg-dark-600/80 backdrop-blur-xl border border-white/10 rounded-xl p-4 w-56">
            <div className="flex items-center gap-2 mb-3">
              <Info className="w-4 h-4 text-lab-warning" />
              <span className="text-white font-medium text-sm">实验说明</span>
            </div>
            <p className="text-dark-200 text-xs leading-relaxed">
              点击开关控制电路通断，观察灯泡亮度变化。点击元件查看详细参数。
            </p>
          </div>

          <div className="bg-dark-600/80 backdrop-blur-xl border border-white/10 rounded-xl p-4 w-56">
            <div className="flex items-center gap-2 mb-3">
              <Power className="w-4 h-4 text-lab-success" />
              <span className="text-white font-medium text-sm">电路数据</span>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-dark-200">总电压</span>
                <span className="text-white font-mono">
                  {formatVoltage(calculations.totalVoltage)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-dark-200">总电流</span>
                <span
                  className={`font-mono ${
                    calculations.totalCurrent > 0 ? "text-lab-success" : "text-dark-300"
                  }`}
                >
                  {formatCurrent(calculations.totalCurrent)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-dark-200">总电阻</span>
                <span className="text-white font-mono">
                  {formatResistance(calculations.totalResistance)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-dark-200">电路状态</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs ${
                    calculations.totalCurrent > 0
                      ? "bg-lab-success/20 text-lab-success"
                      : "bg-dark-400/50 text-dark-300"
                  }`}
                >
                  {calculations.totalCurrent > 0 ? "通路" : "断路"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <AnimatePresence>
          {connectingFrom && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 z-30"
            >
              <div className="flex items-center gap-2 px-6 py-3 bg-lab-warning text-dark-800 rounded-xl shadow-lg">
                <SwitchCamera className="w-5 h-5" />
                <span className="font-medium">点击另一个元件完成连接</span>
                <button
                  onClick={() => setConnectingFrom(null)}
                  className="ml-2 p-1 rounded hover:bg-dark-800/20"
                >
                  ✕
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showComponentPanel && (
            <motion.div
              initial={{ x: 300, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 300, opacity: 0 }}
              className="absolute top-0 right-0 h-full w-72 bg-dark-600/90 backdrop-blur-xl border-l border-white/10 z-30 overflow-y-auto"
            >
              <div className="p-4">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-white font-bold">元件库</h3>
                  <button
                    onClick={() => {
                      setShowComponentPanel(false);
                      setSelectedComponent(null);
                    }}
                    className="p-1 rounded-lg hover:bg-white/10 text-dark-200 hover:text-white transition-colors"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-3">
                  {COMPONENT_TEMPLATES.map((template) => (
                    <motion.button
                      key={template.type}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleAddComponent(template)}
                      className="w-full p-4 bg-dark-500/50 border border-white/10 rounded-xl hover:border-lab-warning/50 transition-all text-left group"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-lab-warning/20 flex items-center justify-center">
                          {template.type === "battery" && (
                            <Power className="w-5 h-5 text-lab-warning" />
                          )}
                          {template.type === "resistor" && (
                            <Box className="w-5 h-5 text-lab-warning" />
                          )}
                          {template.type === "bulb" && (
                            <Lightbulb className="w-5 h-5 text-lab-warning" />
                          )}
                          {template.type === "switch" && (
                            <SwitchCamera className="w-5 h-5 text-lab-warning" />
                          )}
                          {template.type === "wire" && (
                            <Zap className="w-5 h-5 text-lab-warning" />
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-white font-medium text-sm">
                            {template.name}
                          </p>
                          <p className="text-dark-300 text-xs">
                            {template.voltage && `${template.voltage}V`}
                            {template.resistance && `${template.resistance}Ω`}
                          </p>
                        </div>
                        <span className="text-lab-warning text-xs group-hover:underline">
                          添加
                        </span>
                      </div>
                    </motion.button>
                  ))}
                </div>

                {selectedComponentData && (
                  <div className="mt-6 pt-6 border-t border-white/10">
                    <h4 className="text-white font-medium mb-3">选中元件</h4>
                    <div className="p-4 bg-dark-500/30 rounded-xl space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-dark-200">类型</span>
                        <span className="text-white">{selectedComponentData.type}</span>
                      </div>
                      {selectedComponentData.properties.voltage && (
                        <div className="flex justify-between text-sm">
                          <span className="text-dark-200">电压</span>
                          <span className="text-white">
                            {selectedComponentData.properties.voltage}V
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between text-sm">
                        <span className="text-dark-200">电阻</span>
                        <span className="text-white">
                          {selectedComponentData.properties.resistance}Ω
                        </span>
                      </div>
                      {calculations.componentValues[selectedComponentData.id] && (
                        <>
                          <div className="flex justify-between text-sm">
                            <span className="text-dark-200">电流</span>
                            <span className="text-lab-success">
                              {formatCurrent(
                                calculations.componentValues[selectedComponentData.id]
                                  .current
                              )}
                            </span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span className="text-dark-200">电压降</span>
                            <span className="text-white">
                              {formatVoltage(
                                calculations.componentValues[selectedComponentData.id]
                                  .voltage
                              )}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                    <button
                      onClick={handleStartConnect}
                      className="w-full mt-3 py-2 bg-lab-warning/20 text-lab-warning rounded-xl hover:bg-lab-warning hover:text-dark-800 transition-all text-sm"
                    >
                      开始连线
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {!showComponentPanel && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20"
          >
            <div className="flex items-center gap-2 px-4 py-2 bg-dark-600/80 backdrop-blur-xl border border-white/10 rounded-full text-dark-200 text-sm">
              <Info className="w-4 h-4" />
              <span>点击开关控制电路 · 点击元件查看详情</span>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
