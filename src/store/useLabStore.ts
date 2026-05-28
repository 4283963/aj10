import { create } from "zustand";
import type {
  ChemistryLabState,
  PhysicsLabState,
  Beaker,
  CircuitComponent,
  CircuitConnection,
  CircuitCalculations,
} from "../../shared/types";

interface LabStore {
  chemistryLab: ChemistryLabState;
  physicsLab: PhysicsLabState;
  currentLabType: "chemistry" | "physics" | null;
  labSessionId: string | null;

  setCurrentLabType: (type: "chemistry" | "physics" | null) => void;
  setLabSessionId: (id: string | null) => void;

  addBeaker: (beaker: Beaker) => void;
  updateBeaker: (beakerId: string, updates: Partial<Beaker>) => void;
  removeBeaker: (beakerId: string) => void;

  addComponent: (component: CircuitComponent) => void;
  updateComponent: (componentId: string, updates: Partial<CircuitComponent>) => void;
  removeComponent: (componentId: string) => void;
  addConnection: (connection: CircuitConnection) => void;
  removeConnection: (connectionId: string) => void;
  setCalculations: (calculations: CircuitCalculations) => void;

  resetChemistryLab: () => void;
  resetPhysicsLab: () => void;
}

export const useLabStore = create<LabStore>((set) => ({
  chemistryLab: {
    beakers: [],
    reactions: [],
  },
  physicsLab: {
    components: [],
    connections: [],
    calculations: {
      totalVoltage: 0,
      totalCurrent: 0,
      totalResistance: 0,
      componentValues: {},
    },
  },
  currentLabType: null,
  labSessionId: null,

  setCurrentLabType: (type) => set({ currentLabType: type }),
  setLabSessionId: (id) => set({ labSessionId: id }),

  addBeaker: (beaker) =>
    set((state) => ({
      chemistryLab: {
        ...state.chemistryLab,
        beakers: [...state.chemistryLab.beakers, beaker],
      },
    })),
  updateBeaker: (beakerId, updates) =>
    set((state) => ({
      chemistryLab: {
        ...state.chemistryLab,
        beakers: state.chemistryLab.beakers.map((b) =>
          b.id === beakerId ? { ...b, ...updates } : b
        ),
      },
    })),
  removeBeaker: (beakerId) =>
    set((state) => ({
      chemistryLab: {
        ...state.chemistryLab,
        beakers: state.chemistryLab.beakers.filter((b) => b.id !== beakerId),
      },
    })),

  addComponent: (component) =>
    set((state) => ({
      physicsLab: {
        ...state.physicsLab,
        components: [...state.physicsLab.components, component],
      },
    })),
  updateComponent: (componentId, updates) =>
    set((state) => ({
      physicsLab: {
        ...state.physicsLab,
        components: state.physicsLab.components.map((c) =>
          c.id === componentId ? { ...c, ...updates } : c
        ),
      },
    })),
  removeComponent: (componentId) =>
    set((state) => ({
      physicsLab: {
        ...state.physicsLab,
        components: state.physicsLab.components.filter((c) => c.id !== componentId),
        connections: state.physicsLab.connections.filter(
          (conn) =>
            conn.from.componentId !== componentId && conn.to.componentId !== componentId
        ),
      },
    })),
  addConnection: (connection) =>
    set((state) => ({
      physicsLab: {
        ...state.physicsLab,
        connections: [...state.physicsLab.connections, connection],
      },
    })),
  removeConnection: (connectionId) =>
    set((state) => ({
      physicsLab: {
        ...state.physicsLab,
        connections: state.physicsLab.connections.filter((c) => c.id !== connectionId),
      },
    })),
  setCalculations: (calculations) =>
    set((state) => ({
      physicsLab: {
        ...state.physicsLab,
        calculations,
      },
    })),

  resetChemistryLab: () =>
    set({
      chemistryLab: {
        beakers: [],
        reactions: [],
      },
    }),
  resetPhysicsLab: () =>
    set({
      physicsLab: {
        components: [],
        connections: [],
        calculations: {
          totalVoltage: 0,
          totalCurrent: 0,
          totalResistance: 0,
          componentValues: {},
        },
      },
    }),
}));
