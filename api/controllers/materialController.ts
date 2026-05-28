import { Server, Socket } from 'socket.io';

interface Material {
  id: string;
  name: string;
  type: 'chemical' | 'circuit';
  unit: string;
  totalStock: number;
  availableStock: number;
}

interface MaterialConsumption {
  id: string;
  studentId: string;
  materialId: string;
  amount: number;
  labSessionId: string;
  timestamp: number;
}

const materials: Map<string, Material> = new Map([
  [
    'hcl',
    {
      id: 'hcl',
      name: '盐酸',
      type: 'chemical',
      unit: 'mL',
      totalStock: 1000,
      availableStock: 1000,
    },
  ],
  [
    'naoh',
    {
      id: 'naoh',
      name: '氢氧化钠',
      type: 'chemical',
      unit: 'mL',
      totalStock: 1000,
      availableStock: 1000,
    },
  ],
  [
    'cuso4',
    {
      id: 'cuso4',
      name: '硫酸铜',
      type: 'chemical',
      unit: 'mL',
      totalStock: 500,
      availableStock: 500,
    },
  ],
  [
    'phenolphthalein',
    {
      id: 'phenolphthalein',
      name: '酚酞',
      type: 'chemical',
      unit: 'mL',
      totalStock: 200,
      availableStock: 200,
    },
  ],
  [
    'battery',
    {
      id: 'battery',
      name: '电池',
      type: 'circuit',
      unit: '个',
      totalStock: 50,
      availableStock: 50,
    },
  ],
  [
    'bulb',
    {
      id: 'bulb',
      name: '小灯泡',
      type: 'circuit',
      unit: '个',
      totalStock: 80,
      availableStock: 80,
    },
  ],
  [
    'resistor',
    {
      id: 'resistor',
      name: '电阻',
      type: 'circuit',
      unit: '个',
      totalStock: 100,
      availableStock: 100,
    },
  ],
  [
    'switch',
    {
      id: 'switch',
      name: '开关',
      type: 'circuit',
      unit: '个',
      totalStock: 60,
      availableStock: 60,
    },
  ],
]);

const consumptionHistory: MaterialConsumption[] = [];

export const materialController = {
  handleMaterialConsume: (
    io: Server,
    socket: Socket,
    data: {
      studentId: string;
      materialId: string;
      amount: number;
      labSessionId: string;
    }
  ) => {
    const { studentId, materialId, amount, labSessionId } = data;

    const material = materials.get(materialId);
    if (!material) {
      socket.emit('material_error', {
        success: false,
        message: '材料不存在',
      });
      return;
    }

    if (material.availableStock < amount) {
      socket.emit('material_error', {
        success: false,
        message: '库存不足',
        available: material.availableStock,
      });
      return;
    }

    material.availableStock -= amount;

    const consumption: MaterialConsumption = {
      id: `cons-${Date.now()}`,
      studentId,
      materialId,
      amount,
      labSessionId,
      timestamp: Date.now(),
    };
    consumptionHistory.push(consumption);

    socket.emit('material_consumed', {
      success: true,
      materialId,
      amount,
      remaining: material.availableStock,
      timestamp: Date.now(),
    });

    io.to('teacher:teacher-001').emit('material_update', {
      materialId,
      name: material.name,
      consumed: amount,
      remaining: material.availableStock,
      studentId,
    });

    console.log(
      `Student ${studentId} consumed ${amount} ${material.unit} of ${material.name}`
    );
  },

  getMaterials: () => {
    return Array.from(materials.values());
  },

  getMaterial: (id: string) => {
    return materials.get(id);
  },

  addMaterial: (material: Material) => {
    materials.set(material.id, material);
  },

  updateStock: (id: string, amount: number) => {
    const material = materials.get(id);
    if (material) {
      material.availableStock += amount;
      material.totalStock += amount;
      return true;
    }
    return false;
  },

  getConsumptionHistory: () => {
    return consumptionHistory;
  },

  resetStock: (id: string) => {
    const material = materials.get(id);
    if (material) {
      material.availableStock = material.totalStock;
      return true;
    }
    return false;
  },
};
