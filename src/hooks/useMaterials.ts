import { useState, useCallback } from "react";
import { useWebSocket } from "./useWebSocket";
import { useAuthStore } from "@/store/useAuthStore";
import { useLabStore } from "@/store/useLabStore";

interface Material {
  id: string;
  name: string;
  type: "chemical" | "circuit";
  unit: string;
  totalStock: number;
  availableStock: number;
}

const MOCK_MATERIALS: Material[] = [
  {
    id: "hcl",
    name: "盐酸",
    type: "chemical",
    unit: "mL",
    totalStock: 1000,
    availableStock: 1000,
  },
  {
    id: "naoh",
    name: "氢氧化钠",
    type: "chemical",
    unit: "mL",
    totalStock: 1000,
    availableStock: 1000,
  },
  {
    id: "cuso4",
    name: "硫酸铜",
    type: "chemical",
    unit: "mL",
    totalStock: 500,
    availableStock: 500,
  },
  {
    id: "phenolphthalein",
    name: "酚酞",
    type: "chemical",
    unit: "mL",
    totalStock: 200,
    availableStock: 200,
  },
  {
    id: "battery",
    name: "电池",
    type: "circuit",
    unit: "个",
    totalStock: 50,
    availableStock: 50,
  },
  {
    id: "bulb",
    name: "小灯泡",
    type: "circuit",
    unit: "个",
    totalStock: 80,
    availableStock: 80,
  },
  {
    id: "resistor",
    name: "电阻",
    type: "circuit",
    unit: "个",
    totalStock: 100,
    availableStock: 100,
  },
  {
    id: "switch",
    name: "开关",
    type: "circuit",
    unit: "个",
    totalStock: 60,
    availableStock: 60,
  },
];

export function useMaterials() {
  const user = useAuthStore((state) => state.user);
  const labSessionId = useLabStore((state) => state.labSessionId);
  const [materials, setMaterials] = useState<Material[]>(MOCK_MATERIALS);
  const [consumptionHistory, setConsumptionHistory] = useState<any[]>([]);
  const { isConnected, consumeMaterial } = useWebSocket({ autoConnect: false });

  const getMaterial = useCallback(
    (id: string) => {
      return materials.find((m) => m.id === id);
    },
    [materials]
  );

  const getMaterialsByType = useCallback(
    (type: "chemical" | "circuit") => {
      return materials.filter((m) => m.type === type);
    },
    [materials]
  );

  const consume = useCallback(
    (materialId: string, amount: number) => {
      const material = materials.find((m) => m.id === materialId);
      if (!material) return false;
      if (material.availableStock < amount) return false;

      setMaterials((prev) =>
        prev.map((m) =>
          m.id === materialId
            ? { ...m, availableStock: m.availableStock - amount }
            : m
        )
      );

      if (isConnected && user && labSessionId) {
        consumeMaterial(user.id, materialId, amount, labSessionId);
      }

      setConsumptionHistory((prev) => [
        ...prev,
        {
          id: `cons-${Date.now()}`,
          materialId,
          amount,
          timestamp: Date.now(),
        },
      ]);

      return true;
    },
    [materials, isConnected, user, labSessionId, consumeMaterial]
  );

  const resetMaterial = useCallback((materialId: string) => {
    setMaterials((prev) =>
      prev.map((m) =>
        m.id === materialId ? { ...m, availableStock: m.totalStock } : m
      )
    );
  }, []);

  const resetAll = useCallback(() => {
    setMaterials((prev) =>
      prev.map((m) => ({ ...m, availableStock: m.totalStock }))
    );
  }, []);

  const getTotalConsumed = useCallback(
    (materialId: string) => {
      const material = materials.find((m) => m.id === materialId);
      if (!material) return 0;
      return material.totalStock - material.availableStock;
    },
    [materials]
  );

  return {
    materials,
    consumptionHistory,
    getMaterial,
    getMaterialsByType,
    consume,
    resetMaterial,
    resetAll,
    getTotalConsumed,
  };
}
