export const CAMPAIGN_POPULATION = 14_095_215;
export const DEFAULT_R0 = 14;
export const INITIAL_INFECTIOUS = 16;
export const MODEL_DAYS = 365;
export const CAMPAIGN_DAYS = 90;
export const PROTECTION_DELAY_DAYS = 14;
export const GENERATION_DAYS = 14;

export const ONE_DOSE_EFFECTIVENESS = 0.93;
export const TWO_DOSE_EFFECTIVENESS = 0.97;
export const DEFAULT_BREAKTHROUGH_TRANSMISSION = 0.35;
export const BREAKTHROUGH_TRANSMISSION_RANGE = [0.1, 1] as const;

const MUNICIPALITIES = [
  { population: 11_904_961, doseOneCoverage: 0.9079, doseTwoCoverage: 0.8363 },
  { population: 1_349_100, doseOneCoverage: 0.9159, doseTwoCoverage: 0.8390 },
  { population: 841_154, doseOneCoverage: 0.9084, doseTwoCoverage: 0.8362 },
];

export const DOSE_ONE_OR_MORE_COVERAGE = MUNICIPALITIES.reduce(
  (total, municipality) => total + municipality.population * municipality.doseOneCoverage,
  0,
) / CAMPAIGN_POPULATION;

export const DOSE_TWO_OR_MORE_COVERAGE = MUNICIPALITIES.reduce(
  (total, municipality) => total + municipality.population * municipality.doseTwoCoverage,
  0,
) / CAMPAIGN_POPULATION;

export const BASE_DOSE_GROUPS = [
  1 - DOSE_ONE_OR_MORE_COVERAGE,
  DOSE_ONE_OR_MORE_COVERAGE - DOSE_TWO_OR_MORE_COVERAGE,
  DOSE_TWO_OR_MORE_COVERAGE,
] as const;

const SUSCEPTIBILITY = [
  1,
  1 - ONE_DOSE_EFFECTIVENESS,
  1 - TWO_DOSE_EFFECTIVENESS,
] as const;

function doseGroupsAfterCampaign(uptakePercent: number) {
  const uptake = uptakePercent / 100;
  const [zeroDose, oneDose, twoDose] = BASE_DOSE_GROUPS;

  return [
    zeroDose * (1 - uptake),
    oneDose * (1 - uptake) + zeroDose * uptake,
    twoDose + oneDose * uptake,
  ] as const;
}

export function effectiveImmunityPercent(uptakePercent: number) {
  const groups = doseGroupsAfterCampaign(uptakePercent);
  const effectiveSusceptibility = groups.reduce(
    (total, group, index) => total + group * SUSCEPTIBILITY[index],
    0,
  );
  return (1 - effectiveSusceptibility) * 100;
}

export function effectiveReAfterCampaign(
  uptakePercent: number,
  r0 = DEFAULT_R0,
  breakthroughTransmission = DEFAULT_BREAKTHROUGH_TRANSMISSION,
) {
  const groups = doseGroupsAfterCampaign(uptakePercent);
  const infectiousness = [1, breakthroughTransmission, breakthroughTransmission];
  const nextGenerationPressure = groups.reduce(
    (total, group, index) => total + group * SUSCEPTIBILITY[index] * infectiousness[index],
    0,
  );
  return r0 * nextGenerationPressure;
}

export function containmentUptakePercent(
  r0 = DEFAULT_R0,
  breakthroughTransmission = DEFAULT_BREAKTHROUGH_TRANSMISSION,
) {
  for (let uptake = 0; uptake <= 100; uptake += 1) {
    if (effectiveReAfterCampaign(uptake, r0, breakthroughTransmission) < 1) return uptake;
  }
  return null;
}

export function simulateTwelveMonths(
  uptakePercent: number,
  r0 = DEFAULT_R0,
  breakthroughTransmission = DEFAULT_BREAKTHROUGH_TRANSMISSION,
) {
  const groupPopulation = BASE_DOSE_GROUPS.map((share) => CAMPAIGN_POPULATION * share);
  const susceptible = [...groupPopulation];
  susceptible[0] -= INITIAL_INFECTIOUS;
  const infectious = [INITIAL_INFECTIOUS, 0, 0];
  const dailyCampaignMoves = [
    groupPopulation[0] * (uptakePercent / 100) / CAMPAIGN_DAYS,
    groupPopulation[1] * (uptakePercent / 100) / CAMPAIGN_DAYS,
  ];
  const infectiousness = [1, breakthroughTransmission, breakthroughTransmission];
  const gamma = 1 / GENERATION_DAYS;
  const beta = r0 * gamma;
  const timeStep = 0.25;
  let cumulativeInfections = INITIAL_INFECTIOUS;

  for (let day = 0; day < MODEL_DAYS; day += timeStep) {
    if (day >= PROTECTION_DELAY_DAYS && day < CAMPAIGN_DAYS + PROTECTION_DELAY_DAYS) {
      const zeroToOne = Math.min(susceptible[0], dailyCampaignMoves[0] * timeStep);
      const oneToTwo = Math.min(susceptible[1], dailyCampaignMoves[1] * timeStep);
      susceptible[0] -= zeroToOne;
      susceptible[1] += zeroToOne - oneToTwo;
      susceptible[2] += oneToTwo;
    }

    const transmissionWeightedInfectious = infectious.reduce(
      (total, group, index) => total + group * infectiousness[index],
      0,
    );
    const forceOfInfection = beta * transmissionWeightedInfectious / CAMPAIGN_POPULATION;
    const newInfections = susceptible.map((group, index) => Math.min(
      group,
      forceOfInfection * group * SUSCEPTIBILITY[index] * timeStep,
    ));
    const recoveries = infectious.map((group) => gamma * group * timeStep);

    for (let index = 0; index < susceptible.length; index += 1) {
      susceptible[index] -= newInfections[index];
      infectious[index] += newInfections[index] - recoveries[index];
      cumulativeInfections += newInfections[index];
    }
  }

  return {
    re: effectiveReAfterCampaign(uptakePercent, r0, breakthroughTransmission),
    projectedCases: Math.round(cumulativeInfections),
    infectedPercent: cumulativeInfections / CAMPAIGN_POPULATION * 100,
  };
}

export const BASE_EFFECTIVE_IMMUNITY = effectiveImmunityPercent(0);
export const MAX_EFFECTIVE_IMMUNITY = effectiveImmunityPercent(100);
export const EXPECTED_NEW_PROTECTION_PER_RANDOM_DOSE =
  BASE_DOSE_GROUPS[0] * ONE_DOSE_EFFECTIVENESS
  + BASE_DOSE_GROUPS[1] * (TWO_DOSE_EFFECTIVENESS - ONE_DOSE_EFFECTIVENESS);
