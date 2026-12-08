/**
 * KOPIA av utils/energySimulator.ts i app-repot (test-kostkollen), så att
 * landningssidan och appen räknar exakt likadant. Ändras den ena - ändra båda.
 *
 * "Vrid på knapparna" (Mål & Framsteg): vad händer med vikten om man äter mer
 * eller mindre, går mer eller tränar mer?
 *
 * Samma formel som planen (december 2026, Karin och Micke): förbrukningen
 * utgår från planens TDEE - BMR × aktivitetsnivåns faktor - som redan räknar
 * med aktivitetsnivåns steg och träning. Reglagen lägger till eller drar ifrån
 * skillnaden mot det:
 *
 *   BMR × aktivitetsfaktor                (planens TDEE)
 * + steg utöver aktivitetsnivåns stegmål   ≈ 0,45 kcal per kg och 1 000 steg
 * + träning utöver aktivitetsnivåns        timmar/vecka × netto-MET × kg / 7
 *
 * Underskott = förbrukning − kalorier. 7 000 kcal ≈ 1 kg, som i planen. Med
 * planens kalorier och aktivitetsnivåns steg och träning blir takten alltså
 * exakt planens.
 *
 * Allt är uppskattningar - förbränningen varierar 20-30 % mellan personer.
 * Inget golv: den som väljer under appens lägsta nivå får en varning, inget stopp.
 */

export type Intensitet = 'latt' | 'medel' | 'hard';

export interface Traningsplan {
  timmarPerVecka: number;
  intensitet: Intensitet;
}

export interface Scenario {
  kalorier: number;
  stegPerDag: number;
  traning: Traningsplan;
}

export const KCAL_PER_KG = 7000;

/** Samma som i planen (constants ACTIVITY_MULTIPLIERS och utils/steps stepGoalFor). */
export const AKTIVITET_FAKTOR: Record<string, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };
export const STEG_FOR_AKTIVITET: Record<string, number> = { sedentary: 4000, light: 7000, moderate: 10000, active: 12000, very_active: 14000 };

/** Det förbrukningen utgår från: BMR och aktivitetsnivån i profilen. */
export interface Bas {
  bmr: number;
  aktivitet: string;
}

const akt = (a: string) => (a in AKTIVITET_FAKTOR ? a : 'light');
const KCAL_PER_KG_OCH_1000_STEG = 0.45;
/** Netto-MET (utöver vila): lätt = promenad/yoga, medel = styrka/gruppträning, hård = intervaller/löpning. */
export const NETTO_MET: Record<Intensitet, number> = { latt: 2, medel: 4, hard: 7 };
export const INTENSITET_NAMN: Record<Intensitet, string> = { latt: 'Lätt', medel: 'Medel', hard: 'Hård' };
export const VECKOR = 12;

/** Utgångsläge för träningen om hon inte valt något, utifrån aktivitetsnivån. */
export const TRANING_FRAN_AKTIVITET: Record<string, Traningsplan> = {
  sedentary: { timmarPerVecka: 0, intensitet: 'latt' },
  light: { timmarPerVecka: 2, intensitet: 'latt' },
  moderate: { timmarPerVecka: 3, intensitet: 'medel' },
  active: { timmarPerVecka: 5, intensitet: 'medel' },
  very_active: { timmarPerVecka: 8, intensitet: 'hard' },
};

export const kcalPerSteg = (kg: number) => (KCAL_PER_KG_OCH_1000_STEG * kg) / 1000;

/** Träningens förbränning per dag (kcal). */
export const traningKcalPerDag = (t: Traningsplan, kg: number) =>
  (Math.max(0, t.timmarPerVecka) * NETTO_MET[t.intensitet] * kg) / 7;

/** Planens TDEE: BMR × aktivitetsnivåns faktor. */
export const tdee = (bas: Bas) => bas.bmr * AKTIVITET_FAKTOR[akt(bas.aktivitet)];

/** Förbrukning per dag (kcal): planens TDEE, plus eller minus det reglagen ändrar. Aldrig under BMR. */
export function forbrukning(bas: Bas, kg: number, s: Pick<Scenario, 'stegPerDag' | 'traning'>): number {
  const a = akt(bas.aktivitet);
  const steg = (s.stegPerDag - STEG_FOR_AKTIVITET[a]) * kcalPerSteg(kg);
  const traning = traningKcalPerDag(s.traning, kg) - traningKcalPerDag(TRANING_FRAN_AKTIVITET[a], kg);
  return Math.max(bas.bmr, tdee(bas) + steg + traning);
}

/** Underskott per dag (positivt = går ner). */
export const underskott = (bas: Bas, kg: number, s: Scenario) => forbrukning(bas, kg, s) - s.kalorier;

/** Ändring i kg per vecka (negativt = går ner). */
export const kgPerVecka = (bas: Bas, kg: number, s: Scenario) => -(underskott(bas, kg, s) * 7) / KCAL_PER_KG;

/** Vikten vecka för vecka, vecka 0 = i dag. */
export function viktkurva(bas: Bas, kg: number, s: Scenario, veckor = VECKOR): number[] {
  const perVecka = kgPerVecka(bas, kg, s);
  return Array.from({ length: veckor + 1 }, (_, v) => Math.round((kg + perVecka * v) * 100) / 100);
}

/** Vecka då målvikten nås, eller null om inte inom `max` veckor / åt fel håll. */
export function veckaForMal(bas: Bas, kg: number, s: Scenario, malvikt: number | null | undefined, max = 104): number | null {
  if (malvikt == null || !Number.isFinite(malvikt)) return null;
  const perVecka = kgPerVecka(bas, kg, s);
  const kvar = malvikt - kg;
  if (Math.abs(kvar) < 0.05) return 0;
  if (perVecka === 0 || Math.sign(perVecka) !== Math.sign(kvar)) return null;
  const v = Math.ceil(kvar / perVecka);
  return v <= max ? v : null;
}

/**
 * Hur mycket mer rörelse som behövs för att äta `extraKcal` mer om dagen
 * i samma takt: antingen steg per dag eller medelträning i timmar per vecka.
 */
export function rorelseForExtraKcal(extraKcal: number, kg: number): { steg: number; timmarMedel: number } {
  if (extraKcal <= 0 || kg <= 0) return { steg: 0, timmarMedel: 0 };
  return {
    steg: Math.round(extraKcal / kcalPerSteg(kg) / 100) * 100,
    timmarMedel: Math.round(((extraKcal * 7) / (NETTO_MET.medel * kg)) * 2) / 2,
  };
}

/** Snabbare än 1 % av kroppsvikten i veckan är tufft att hålla och kan kosta muskler. */
export const forSnabbt = (bas: Bas, kg: number, s: Scenario) => kgPerVecka(bas, kg, s) < -0.01 * kg;
