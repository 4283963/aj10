import type { Solution, ChemicalReaction } from "../../shared/types";

export interface DangerOperation {
  id: string;
  reactants: string[];
  name: string;
  description: string;
  explosionIntensity: number;
  safeProcedure: string;
}

export const DANGER_OPERATIONS: DangerOperation[] = [
  {
    id: "water_into_concentrated_sulfuric_acid",
    reactants: ["h2o", "h2so4_concentrated"],
    name: "水倒入浓硫酸",
    description: "水倒入浓硫酸会产生剧烈放热，导致液体飞溅，非常危险！",
    explosionIntensity: 2.0,
    safeProcedure: "应将浓硫酸缓慢倒入水中，并不断搅拌",
  },
];

export const CHEMICALS: Record<string, { name: string; formula: string; pH: number; color: string; concentration: number; isConcentrated?: boolean }> = {
  hcl: { name: "盐酸", formula: "HCl", pH: 1, color: "#E5E6EB", concentration: 1 },
  naoh: { name: "氢氧化钠", formula: "NaOH", pH: 14, color: "#E5E6EB", concentration: 1 },
  h2so4: { name: "硫酸", formula: "H2SO4", pH: 0.5, color: "#E5E6EB", concentration: 1 },
  h2so4_concentrated: { name: "浓硫酸", formula: "H2SO4", pH: 0.3, color: "#E5E6EB", concentration: 1.8, isConcentrated: true },
  h2o: { name: "水", formula: "H2O", pH: 7, color: "#E5E6EB", concentration: 1 },
  cuso4: { name: "硫酸铜", formula: "CuSO4", pH: 4, color: "#2196F3", concentration: 0.5 },
  na2co3: { name: "碳酸钠", formula: "Na2CO3", pH: 11, color: "#E5E6EB", concentration: 0.5 },
  phenolphthalein: { name: "酚酞", formula: "C20H14O4", pH: 7, color: "#E5E6EB", concentration: 0.1 },
  fecl3: { name: "氯化铁", formula: "FeCl3", pH: 3, color: "#F59E0B", concentration: 0.5 },
  naoh_dilute: { name: "稀氢氧化钠", formula: "NaOH", pH: 12, color: "#E5E6EB", concentration: 0.1 },
};

export function checkDangerOperation(existingSolutions: Solution[], newSolution: Solution): DangerOperation | null {
  const allChemicalIds = [...existingSolutions.map(s => s.chemicalId), newSolution.chemicalId];
  
  for (const danger of DANGER_OPERATIONS) {
    const hasAllReactants = danger.reactants.every(r => allChemicalIds.includes(r));
    if (hasAllReactants) {
      return danger;
    }
  }
  return null;
}

export const REACTIONS: ChemicalReaction[] = [
  {
    id: "neutralization_hcl_naoh",
    reactants: ["hcl", "naoh"],
    products: ["nacl", "h2o"],
    type: "酸碱中和",
    heatEffect: 5,
  },
  {
    id: "phenolphthalein_base",
    reactants: ["phenolphthalein", "naoh"],
    products: [],
    type: "指示剂变色",
    colorChange: { from: "#E5E6EB", to: "#EC4899" },
  },
  {
    id: "cuso4_naoh",
    reactants: ["cuso4", "naoh"],
    products: ["cu(oh)2", "na2so4"],
    type: "沉淀反应",
    precipitate: "氢氧化铜",
    colorChange: { from: "#2196F3", to: "#1E40AF" },
  },
  {
    id: "na2co3_hcl",
    reactants: ["na2co3", "hcl"],
    products: ["nacl", "co2", "h2o"],
    type: "气体产生",
    gas: "二氧化碳",
  },
];

export function mixSolutions(solutions: Solution[]): {
  finalSolution: Solution | null;
  reaction: ChemicalReaction | null;
  pH: number;
} {
  if (solutions.length === 0) {
    return { finalSolution: null, reaction: null, pH: 7 };
  }

  if (solutions.length === 1) {
    return { finalSolution: solutions[0], reaction: null, pH: solutions[0].pH };
  }

  const chemicalIds = solutions.map((s) => s.chemicalId);
  let matchedReaction: ChemicalReaction | null = null;

  for (const reaction of REACTIONS) {
    const hasAllReactants = reaction.reactants.every((r) =>
      chemicalIds.includes(r)
    );
    if (hasAllReactants) {
      matchedReaction = reaction;
      break;
    }
  }

  const totalVolume = solutions.reduce((sum, s) => sum + s.volume, 0);
  const weightedPH = solutions.reduce(
    (sum, s) => sum + s.pH * s.volume,
    0
  ) / totalVolume;
  const weightedConcentration = solutions.reduce(
    (sum, s) => sum + s.concentration * s.volume,
    0
  ) / totalVolume;

  let finalColor = solutions[0].color;
  if (matchedReaction?.colorChange) {
    finalColor = matchedReaction.colorChange.to;
  } else {
    finalColor = blendColors(
      solutions.map((s) => s.color),
      solutions.map((s) => s.volume)
    );
  }

  const finalSolution: Solution = {
    chemicalId: "mixture",
    name: solutions.map((s) => s.name).join(" + "),
    volume: totalVolume,
    concentration: weightedConcentration,
    pH: weightedPH,
    color: finalColor,
  };

  return {
    finalSolution,
    reaction: matchedReaction,
    pH: weightedPH,
  };
}

function blendColors(colors: string[], weights: number[]): string {
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let r = 0,
    g = 0,
    b = 0;

  colors.forEach((color, i) => {
    const hex = color.replace("#", "");
    const weight = weights[i] / totalWeight;
    r += parseInt(hex.substr(0, 2), 16) * weight;
    g += parseInt(hex.substr(2, 2), 16) * weight;
    b += parseInt(hex.substr(4, 2), 16) * weight;
  });

  return `#${Math.round(r).toString(16).padStart(2, "0")}${Math.round(g).toString(16).padStart(2, "0")}${Math.round(b).toString(16).padStart(2, "0")}`;
}

export function getPHColor(pH: number): string {
  if (pH < 3) return "#EF4444";
  if (pH < 5) return "#F97316";
  if (pH < 7) return "#EAB308";
  if (pH === 7) return "#22C55E";
  if (pH < 9) return "#14B8A6";
  if (pH < 11) return "#3B82F6";
  return "#8B5CF6";
}
