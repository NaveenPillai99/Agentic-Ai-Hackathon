export interface TariffProcedure {
  code: string;
  name: string;
  category: string;
  baseRateTier1: number; // Tier 1 Base CGHS Rate
  generalWardCapPerDay: number;
  icuCapPerDay: number;
}

export type CityTier = 'tier-1' | 'tier-2' | 'tier-3';
export type HospitalType = 'nabh' | 'non-nabh' | 'super-specialty';

export const MASTER_TARIFFS: Record<string, TariffProcedure> = {
  'CGHS-ORTH-014': {
    code: 'CGHS-ORTH-014',
    name: 'Total Knee Replacement (Unilateral)',
    category: 'Orthopedics',
    baseRateTier1: 180000,
    generalWardCapPerDay: 2500,
    icuCapPerDay: 5000,
  },
  'CGHS-CARD-001': {
    code: 'CGHS-CARD-001',
    name: 'Coronary Angioplasty with 1 Stent',
    category: 'Cardiology',
    baseRateTier1: 120000,
    generalWardCapPerDay: 3000,
    icuCapPerDay: 6000,
  },
  'CGHS-SURG-045': {
    code: 'CGHS-SURG-045',
    name: 'Laparoscopic Appendectomy',
    category: 'General Surgery',
    baseRateTier1: 45000,
    generalWardCapPerDay: 2000,
    icuCapPerDay: 4000,
  },
  'CGHS-NEURO-012': {
    code: 'CGHS-NEURO-012',
    name: 'Craniotomy for Brain Tumor Resection',
    category: 'Neurosurgery',
    baseRateTier1: 280000,
    generalWardCapPerDay: 4000,
    icuCapPerDay: 8000,
  },
};

const CITY_TIER_MULTIPLIERS: Record<CityTier, number> = {
  'tier-1': 1.0, // Metro (Delhi, Mumbai, Bengaluru, Chennai)
  'tier-2': 0.85, // State capitals & major cities
  'tier-3': 0.75, // Other towns
};

const HOSPITAL_TYPE_MULTIPLIERS: Record<HospitalType, number> = {
  nabh: 1.15, // NABH Accredited (+15% allowance)
  'non-nabh': 1.0, // Standard non-NABH
  'super-specialty': 1.25, // Super Specialty tertiary care
};

export interface TariffAuditResult {
  procedureCode: string;
  procedureName: string;
  baseTariff: number;
  approvedCap: number;
  billedAmount: number;
  discrepancy: number;
  cityTier: CityTier;
  hospitalType: HospitalType;
  withinCap: boolean;
  notes: string[];
}

/**
 * Evaluates a hospital claim against CGHS tariff caps adjusted by city tier and hospital accreditation.
 */
export function evaluateTariffCap(
  procedureCode: string,
  billedAmount: number,
  cityTier: CityTier = 'tier-1',
  hospitalType: HospitalType = 'nabh'
): TariffAuditResult {
  const tariff = MASTER_TARIFFS[procedureCode] || {
    code: procedureCode,
    name: 'General Medical / Surgical Procedure',
    category: 'General',
    baseRateTier1: billedAmount * 0.85, // Default benchmark
    generalWardCapPerDay: 2500,
    icuCapPerDay: 5000,
  };

  const cityMult = CITY_TIER_MULTIPLIERS[cityTier] ?? 1.0;
  const hospMult = HOSPITAL_TYPE_MULTIPLIERS[hospitalType] ?? 1.15;

  const approvedCap = Math.round(tariff.baseRateTier1 * cityMult * hospMult);
  const discrepancy = Math.max(0, billedAmount - approvedCap);
  const withinCap = discrepancy === 0;

  const notes: string[] = [];
  if (!withinCap) {
    notes.push(
      `Billed amount (₹${billedAmount.toLocaleString('en-IN')}) exceeds CGHS tier-adjusted cap (₹${approvedCap.toLocaleString('en-IN')}) by ₹${discrepancy.toLocaleString('en-IN')}.`
    );
  } else {
    notes.push(`Billed amount is within the approved CGHS ceiling of ₹${approvedCap.toLocaleString('en-IN')}.`);
  }

  if (hospitalType === 'nabh') {
    notes.push('NABH accreditation +15% rate allowance applied.');
  }

  return {
    procedureCode,
    procedureName: tariff.name,
    baseTariff: tariff.baseRateTier1,
    approvedCap,
    billedAmount,
    discrepancy,
    cityTier,
    hospitalType,
    withinCap,
    notes,
  };
}
