export type UserRole = "teacher" | "student";

export interface User {
  id: string;
  name: string;
  role: UserRole;
  email?: string;
  classId?: string;
  studentNo?: string;
}

export interface ClassInfo {
  id: string;
  name: string;
  teacherId: string;
  classCode: string;
  students: Student[];
  createdAt: Date;
}

export interface Student {
  id: string;
  name: string;
  studentNo: string;
  classId: string;
  isOnline: boolean;
  currentLabId?: string;
}

export type LabType = "chemistry" | "physics";

export interface LabTemplate {
  id: string;
  name: string;
  type: LabType;
  description: string;
  difficulty: "easy" | "medium" | "hard";
  config: LabConfig;
  requiredMaterials: MaterialRequirement[];
}

export interface LabConfig {
  objectives: string[];
  steps: string[];
  expectedResults: string[];
}

export interface MaterialRequirement {
  materialId: string;
  amount: number;
}

export type MaterialType = "chemical" | "circuit";

export interface Material {
  id: string;
  name: string;
  type: MaterialType;
  unit: string;
  totalStock: number;
  availableStock: number;
  icon?: string;
  color?: string;
  properties?: ChemicalProperties | CircuitProperties;
}

export interface ChemicalProperties {
  formula: string;
  pH?: number;
  concentration: number;
  color: string;
  state: "solid" | "liquid" | "gas";
}

export interface CircuitProperties {
  voltage?: number;
  resistance?: number;
  current?: number;
  power?: number;
}

export interface MaterialRecord {
  id: string;
  studentId: string;
  materialId: string;
  amount: number;
  labSessionId: string;
  createdAt: Date;
}

export interface LabSession {
  id: string;
  classId: string;
  labTemplateId: string;
  status: "pending" | "active" | "paused" | "completed";
  startedAt?: Date;
  endedAt?: Date;
  studentStates: Record<string, StudentLabState>;
}

export interface StudentLabState {
  studentId: string;
  isOnline: boolean;
  currentStep: number;
  lastAction?: LabAction;
  score?: number;
}

export type LabActionType =
  | "add_solution"
  | "pour_solution"
  | "heat"
  | "add_reagent"
  | "connect_circuit"
  | "disconnect_circuit"
  | "toggle_switch"
  | "place_component"
  | "remove_component"
  | "reset";

export interface LabAction {
  id: string;
  labSessionId: string;
  studentId: string;
  actionType: LabActionType;
  payload: Record<string, any>;
  timestamp: number;
}

export interface ChemistryLabState {
  beakers: Beaker[];
  reactions: ChemicalReaction[];
}

export interface Beaker {
  id: string;
  position: { x: number; y: number; z: number };
  solutions: Solution[];
  temperature: number;
  isHeating: boolean;
}

export interface Solution {
  chemicalId: string;
  name: string;
  volume: number;
  concentration: number;
  pH: number;
  color: string;
}

export interface ChemicalReaction {
  id: string;
  reactants: string[];
  products: string[];
  type: string;
  colorChange?: { from: string; to: string };
  precipitate?: string;
  gas?: string;
  heatEffect?: number;
}

export interface PhysicsLabState {
  components: CircuitComponent[];
  connections: CircuitConnection[];
  calculations: CircuitCalculations;
}

export type ComponentType =
  | "battery"
  | "resistor"
  | "bulb"
  | "switch"
  | "wire"
  | "ammeter"
  | "voltmeter";

export interface CircuitComponent {
  id: string;
  type: ComponentType;
  position: { x: number; y: number };
  rotation: number;
  properties: CircuitProperties;
  isOn?: boolean;
  brightness?: number;
}

export interface CircuitConnection {
  id: string;
  from: { componentId: string; terminal: number };
  to: { componentId: string; terminal: number };
}

export interface CircuitCalculations {
  totalVoltage: number;
  totalCurrent: number;
  totalResistance: number;
  componentValues: Record<string, { voltage: number; current: number; resistance: number }>;
}

export interface WSMessage<T = any> {
  type: string;
  payload: T;
  timestamp: number;
}

export interface WSLabAction extends WSMessage<LabAction> {
  type: "lab_action";
}

export interface WSMaterialConsume extends WSMessage<MaterialConsumePayload> {
  type: "material_consume";
}

export interface MaterialConsumePayload {
  studentId: string;
  materialId: string;
  amount: number;
  labSessionId: string;
}

export interface WSTeacherBroadcast extends WSMessage<TeacherBroadcastPayload> {
  type: "teacher_broadcast";
}

export interface TeacherBroadcastPayload {
  broadcastType: "pause" | "resume" | "reset" | "highlight" | "announcement";
  targetStudentIds?: string[];
  message?: string;
}

export interface WSStudentJoin extends WSMessage<StudentJoinPayload> {
  type: "student_join";
}

export interface StudentJoinPayload {
  studentId: string;
  studentName: string;
  labSessionId: string;
}
