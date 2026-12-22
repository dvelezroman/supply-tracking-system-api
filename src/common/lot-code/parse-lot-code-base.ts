const LOT_CODE_BASE_RE =
  /^P(\d+)-(\d{4})-(SO|BF|PD|PT)-(IQF|CBX)(?:-.+)?$/i;

export type ParsedLotCodeBase = {
  poolNumber: number;
  harvestMmyy: string;
  harvestMonth: number;
  harvestYear: number;
  presentationSegment: 'SO' | 'BF' | 'PD' | 'PT';
  packagingSegment: 'IQF' | 'CBX';
};

/** Infer full year from MMYY (same window as the public lookup form). */
export function harvestYearFromMmyy(mmyy: string, referenceYear = new Date().getFullYear()): number {
  const yy = parseInt(mmyy.slice(2, 4), 10);
  const century = Math.floor(referenceYear / 100) * 100;
  let year = century + yy;
  if (year > referenceYear + 2) year -= 100;
  if (year < referenceYear - 10) year += 100;
  return year;
}

export function parseLotCodeBase(lotCode: string): ParsedLotCodeBase | null {
  const m = lotCode.trim().match(LOT_CODE_BASE_RE);
  if (!m) return null;

  const harvestMmyy = m[2].toUpperCase();
  const harvestMonth = parseInt(harvestMmyy.slice(0, 2), 10);
  if (harvestMonth < 1 || harvestMonth > 12) return null;

  return {
    poolNumber: parseInt(m[1], 10),
    harvestMmyy,
    harvestMonth,
    harvestYear: harvestYearFromMmyy(harvestMmyy),
    presentationSegment: m[3].toUpperCase() as ParsedLotCodeBase['presentationSegment'],
    packagingSegment: m[4].toUpperCase() as ParsedLotCodeBase['packagingSegment'],
  };
}