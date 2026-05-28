import type {
  CircuitComponent,
  CircuitConnection,
  CircuitCalculations,
} from "../../shared/types";

interface Node {
  id: string;
  components: string[];
}

export function calculateCircuit(
  components: CircuitComponent[],
  connections: CircuitConnection[]
): CircuitCalculations {
  const componentValues: Record<
    string,
    { voltage: number; current: number; resistance: number }
  > = {};

  components.forEach((c) => {
    componentValues[c.id] = {
      voltage: 0,
      current: 0,
      resistance: c.properties.resistance || (c.type === "wire" ? 0.01 : 0),
    };
  });

  const batteries = components.filter(
    (c) => c.type === "battery" && c.properties.voltage
  );
  const totalVoltage = batteries.reduce(
    (sum, b) => sum + (b.properties.voltage || 0),
    0
  );

  const switches = components.filter((c) => c.type === "switch");
  const allSwitchesOn = switches.length === 0 || switches.every((s) => s.isOn);

  let totalCurrent = 0;
  let totalResistance = 0;

  if (allSwitchesOn && totalVoltage > 0) {
    const resistiveComponents = components.filter((c) => {
      if (c.type === "resistor") return true;
      if (c.type === "bulb") return true;
      return false;
    });

    totalResistance = resistiveComponents.reduce((sum, c) => {
      if (c.type === "resistor") {
        return sum + (c.properties.resistance || 10);
      }
      if (c.type === "bulb") {
        return sum + (c.properties.resistance || 20);
      }
      return sum;
    }, 0);

    totalResistance = Math.max(totalResistance, 0.1);
    totalCurrent = totalVoltage / totalResistance;

    resistiveComponents.forEach((c) => {
      const r = c.properties.resistance || (c.type === "bulb" ? 20 : 10);
      componentValues[c.id] = {
        voltage: totalCurrent * r,
        current: totalCurrent,
        resistance: r,
      };
    });

    batteries.forEach((b) => {
      componentValues[b.id] = {
        voltage: b.properties.voltage || 0,
        current: totalCurrent,
        resistance: 0.1,
      };
    });

    components.filter((c) => c.type === "bulb").forEach((bulb) => {
      bulb.brightness = Math.min(1, totalCurrent / 0.3);
    });
  }

  return {
    totalVoltage,
    totalCurrent,
    totalResistance,
    componentValues,
  };
}

export function isCircuitClosed(
  components: CircuitComponent[],
  connections: CircuitConnection[]
): boolean {
  const batteries = components.filter((c) => c.type === "battery");
  if (batteries.length === 0) return false;

  const switches = components.filter((c) => c.type === "switch");
  const hasOpenSwitch = switches.some((s) => !s.isOn);
  if (hasOpenSwitch) return false;

  return connections.length >= 2;
}

export function getBulbBrightness(current: number): number {
  const maxCurrent = 0.5;
  return Math.min(1, current / maxCurrent);
}

export function formatCurrent(current: number): string {
  if (current >= 1) {
    return `${current.toFixed(2)} A`;
  }
  return `${(current * 1000).toFixed(1)} mA`;
}

export function formatVoltage(voltage: number): string {
  return `${voltage.toFixed(2)} V`;
}

export function formatResistance(resistance: number): string {
  if (resistance >= 1000) {
    return `${(resistance / 1000).toFixed(1)} kΩ`;
  }
  return `${resistance.toFixed(1)} Ω`;
}
