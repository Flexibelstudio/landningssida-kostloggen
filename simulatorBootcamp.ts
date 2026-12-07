/**
 * Räknaren på Börjes sida: vägen till målvikten, uppdelad i Bootcamps om
 * 12 veckor. Rubriken säger vad den första Bootcampen ger, grafen visar hela
 * vägen och en ruta säger vad ändringarna i reglagen betyder.
 *
 * Bara för den som ska ner i vikt. Allt räknas med samma formler som resten
 * av räknaren (energySimulator.ts) - här finns bara texterna och bilden.
 */
import type { Scenario } from './energySimulator';

export const BOOTCAMP_VECKOR = 12;
const MAX_FALT = 9;

const tal = (n: number) => Math.round(n).toLocaleString('sv-SE');
const helKg = (n: number) => `${Math.round(n)} kg`;
const veckorText = (n: number) => `${n} ${n === 1 ? 'vecka' : 'veckor'}`;
const ORDNING = ['första', 'andra', 'tredje', 'fjärde', 'femte', 'sjätte', 'sjunde', 'åttonde', 'nionde'];

const datumOm = (veckor: number, fran: Date) => {
  const d = new Date(fran);
  d.setDate(d.getDate() + veckor * 7);
  return d;
};
export const manadAr = (veckor: number, fran: Date = new Date()) =>
  datumOm(veckor, fran).toLocaleDateString('sv-SE', { month: 'long', year: 'numeric' });
const manadKort = (veckor: number, fran: Date) =>
  datumOm(veckor, fran).toLocaleDateString('sv-SE', { month: 'short' }).replace('.', '');

/** Vilken Bootcamp i ordningen (1, 2, 3 ...) som veckan ligger i. */
export const bootcampNr = (vecka: number) => Math.max(1, Math.ceil(vecka / BOOTCAMP_VECKOR));

/** Vikten efter `veckor` veckor i takten kgPerVecka, men aldrig förbi målet. */
export function viktVid(vikt: number, kgPerVecka: number, veckor: number, malvikt: number): number {
  const w = vikt + kgPerVecka * veckor;
  return kgPerVecka < 0 ? Math.max(w, malvikt) : w;
}

export interface Lage {
  vikt: number;
  malvikt: number;
  /** kg per vecka med reglagen som de står (negativt = ner). */
  taktNy: number;
  /** kg per vecka med planen. */
  taktNu: number;
  /** Vecka då målet nås, eller null. */
  veckaNy: number | null;
  veckaNu: number | null;
}

/** Den gröna rutan: vad första Bootcampen ger, och när hon är framme. */
export function forstaBootcampRuta(l: Lage, idag: Date = new Date()): string {
  const mal = helKg(l.malvikt);
  const rubrikrad = '<span class="sim-forsta-etikett">Efter din första Bootcamp</span>';

  if (l.taktNy > -0.05) {
    const hur = Math.abs(l.taktNy) < 0.05 ? 'står still' : 'går upp';
    return `<div class="sim-mal sim-forsta sim-mal-nas-inte">${rubrikrad}
      <p>Så här når du <strong>inte ${mal}</strong> – vikten ${hur}.</p>
      <span class="sim-forsta-text">Dra ner kalorierna eller lägg till steg och träning, så ser du vägen till målet.</span></div>`;
  }

  if (l.veckaNy != null && l.veckaNy <= BOOTCAMP_VECKOR) {
    return `<div class="sim-mal sim-forsta">${rubrikrad}
      <p>Framme: <strong>${mal}</strong>.</p>
      <span class="sim-forsta-text">I den här takten når du målet redan under din första Bootcamp, om ungefär ${veckorText(l.veckaNy)} – runt ${manadAr(l.veckaNy, idag)}.</span></div>`;
  }

  const efter = viktVid(l.vikt, l.taktNy, BOOTCAMP_VECKOR, l.malvikt);
  // Avrundat samma som målet: säg inte "ungefär 73 kg" och "når 73 kg under din andra" i samma ruta.
  if (l.veckaNy != null && Math.round(efter) <= Math.round(l.malvikt)) {
    return `<div class="sim-mal sim-forsta">${rubrikrad}
      <p>Nästan framme: <strong>${mal}</strong>.</p>
      <span class="sim-forsta-text">I den här takten når du målet strax efter din första Bootcamp, om ungefär ${veckorText(l.veckaNy)} – runt ${manadAr(l.veckaNy, idag)}.</span></div>`;
  }
  const kilo = Math.max(1, Math.round(l.vikt - efter));
  const fortsatt = l.veckaNy != null
    ? `Du kan gå Bootcampen flera gånger. I samma takt når du <strong>${mal} under din ${ORDNING[Math.min(bootcampNr(l.veckaNy), MAX_FALT) - 1]}</strong>, runt ${manadAr(l.veckaNy, idag)}.`
    : `Du kan gå Bootcampen flera gånger. I den här takten tar det mer än två år att nå ${mal} – dra i reglagen och se vad som kortar vägen.`;
  return `<div class="sim-mal sim-forsta">${rubrikrad}
      <p>Ungefär <strong>${helKg(efter)} – ${kilo} kilo</strong> lättare.</p>
      <span class="sim-forsta-text">${fortsatt}</span></div>`;
}

/** Vad som är ändrat mot planen, i ord: "2 000 steg till om dagen". */
export function andringar(nu: Scenario, ny: Scenario): string[] {
  const ut: string[] = [];
  const kal = ny.kalorier - nu.kalorier;
  if (kal !== 0) ut.push(`${tal(Math.abs(kal))} kcal ${kal < 0 ? 'mindre' : 'mer'} om dagen`);
  const steg = ny.stegPerDag - nu.stegPerDag;
  if (steg !== 0) ut.push(`${tal(Math.abs(steg))} steg ${steg > 0 ? 'till' : 'färre'} om dagen`);
  const tim = ny.traning.timmarPerVecka - nu.traning.timmarPerVecka;
  if (tim !== 0) ut.push(`${String(Math.abs(tim)).replace('.', ',')} tim ${tim > 0 ? 'mer' : 'mindre'} träning i veckan`);
  if (ny.traning.intensitet !== nu.traning.intensitet) {
    const grad = { latt: 0, medel: 1, hard: 2 };
    ut.push(grad[ny.traning.intensitet] > grad[nu.traning.intensitet] ? 'hårdare träning' : 'lättare träning');
  }
  return ut;
}

const storBokstav = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Rutan under grafen: vad ändringarna betyder för när hon är framme. */
export function skillnadRuta(nu: Scenario, ny: Scenario, veckaNu: number | null, veckaNy: number | null): string {
  const lista = andringar(nu, ny);
  if (lista.length === 0) {
    return 'Dra i reglagen och se vad mer eller mindre mat, fler steg och mer träning gör med vägen till målet.';
  }
  const vad = lista.length === 1 ? storBokstav(lista[0]) : 'Med ändringarna';
  let blir: string;
  if (veckaNy != null && veckaNu != null) {
    const d = veckaNy - veckaNu;
    blir = d < 0 ? `framme ungefär <strong>${veckorText(-d)} tidigare</strong>`
      : d > 0 ? `framme ungefär <strong>${veckorText(d)} senare</strong>`
      : 'framme ungefär samtidigt som med planen';
  } else if (veckaNy != null) {
    blir = '<strong>nu når du målet</strong> – det gjorde du inte med planen';
  } else if (veckaNu != null) {
    blir = `<strong>då når du inte målet</strong>. Med planen är du framme om ungefär ${veckorText(veckaNu)}`;
  } else {
    blir = 'målet ligger fortfarande mer än två år bort';
  }
  return `<strong>${vad}:</strong> ${blir}.`;
}

/** Raden överst: planen, och vad hon dragit i. */
export function dragitText(nu: Scenario, ny: Scenario): string {
  const delar: string[] = [];
  if (ny.kalorier !== nu.kalorier) delar.push(`kalorierna till <strong>${tal(ny.kalorier)} kcal</strong>`);
  if (ny.stegPerDag !== nu.stegPerDag) delar.push(`stegen till <strong>${tal(ny.stegPerDag)}</strong>`);
  if (ny.traning.timmarPerVecka !== nu.traning.timmarPerVecka || ny.traning.intensitet !== nu.traning.intensitet) {
    delar.push(`träningen till <strong>${String(ny.traning.timmarPerVecka).replace('.', ',')} tim</strong>`);
  }
  if (delar.length === 0) return '';
  const lista = delar.length === 1 ? delar[0] : `${delar.slice(0, -1).join(', ')} och ${delar[delar.length - 1]}`;
  return ` Du har dragit ${lista}.`;
}

/** Hur många fält (Bootcamps) grafen visar, och hur många veckor den går. */
export function grafMatt(veckaNu: number | null, veckaNy: number | null): { falt: number; veckor: number } {
  const falt = veckaNy != null ? Math.min(MAX_FALT, bootcampNr(veckaNy)) : 4;
  // Planens linje får fortsätta förbi sista fältet om den når målet senare.
  const planSlut = veckaNu != null && veckaNu > falt * BOOTCAMP_VECKOR ? veckaNu + 2 : 0;
  const veckor = Math.min(MAX_FALT * BOOTCAMP_VECKOR, Math.max(falt * BOOTCAMP_VECKOR, planSlut));
  return { falt, veckor };
}

/** Grafen: hela vägen till målet, ett fält per Bootcamp. */
export function bootcampDiagram(l: Lage, idag: Date = new Date()): string {
  const B = 320, H = 236, V = 30, Hm = 12, O = 30, U = 34;
  const { falt, veckor } = grafMatt(l.veckaNu, l.veckaNy);
  const slutNy = l.veckaNy != null ? Math.min(l.veckaNy, veckor) : veckor;
  const slutNu = l.veckaNu != null ? Math.min(l.veckaNu, veckor) : veckor;
  const wNy = (v: number) => viktVid(l.vikt, l.taktNy, v, l.malvikt);
  const wNu = (v: number) => viktVid(l.vikt, l.taktNu, v, l.malvikt);

  const hogst = Math.max(l.vikt, wNy(slutNy), wNu(slutNu));
  const lagst = Math.min(l.malvikt, wNy(slutNy), wNu(slutNu));
  const spann = Math.max(2, hogst - lagst);
  const max = hogst + spann * 0.04, min = lagst - spann * 0.04;
  const x = (v: number) => V + (v / veckor) * (B - V - Hm);
  const y = (w: number) => O + ((max - w) / (max - min)) * (H - O - U);
  const n = (t: number) => t.toFixed(1);

  // Fälten, vartannat lite mörkare.
  const faltRutor = Array.from({ length: falt }, (_, i) => {
    const x0 = x(i * BOOTCAMP_VECKOR) + 1, x1 = x((i + 1) * BOOTCAMP_VECKOR) - 1;
    const namn = i === 0 && x1 - x0 >= 50 ? 'BOOTCAMP' : String(i + 1);
    return `<rect x="${n(x0)}" y="${O - 20}" width="${n(x1 - x0)}" height="${H - U - O + 26}" rx="6" fill="${i % 2 ? '#FAF0EB' : '#F6E2D9'}" />
      <text x="${n(x0 + 5)}" y="${O - 8}" font-size="8" font-weight="700" letter-spacing="0.4" fill="#C05A38">${namn}</text>`;
  }).join('');

  const yEtiketter = [l.vikt, (l.vikt + l.malvikt) / 2].map(w => `
      <line x1="${V}" x2="${B - Hm}" y1="${n(y(w))}" y2="${n(y(w))}" stroke="#EADFD3" />
      <text x="${V - 5}" y="${n(y(w) + 3.5)}" text-anchor="end" font-size="9" fill="#7A756E">${Math.round(w)}</text>`).join('');

  // Månader vid fältens gränser (var tolfte vecka); glesare när fälten är många.
  const glest = veckor / BOOTCAMP_VECKOR > 5 ? 2 : 1;
  const xEtiketter = Array.from({ length: Math.floor(veckor / BOOTCAMP_VECKOR) + 1 }, (_, i) => i)
    .filter(i => i % glest === 0)
    .map(i => `<text x="${n(x(i * BOOTCAMP_VECKOR))}" y="${H - 8}" text-anchor="${i === 0 ? 'start' : 'middle'}" font-size="9" fill="#7A756E">${i === 0 ? 'nu' : manadKort(i * BOOTCAMP_VECKOR, idag)}</text>`)
    .join('');

  // Vikten i slutet av varje Bootcamp, fram till målet.
  // (Bara när vikten går ner - annars finns ingen väg att visa.)
  const antalPunkter = l.taktNy < -0.05 ? Math.floor((slutNy - 0.001) / BOOTCAMP_VECKOR) : 0;
  const visaAlla = antalPunkter <= 4;
  const punkter = Array.from({ length: antalPunkter }, (_, i) => (i + 1) * BOOTCAMP_VECKOR).map((v, i) => {
    const w = wNy(v);
    const etikett = visaAlla || i === 0 || i === antalPunkter - 1
      ? `<text x="${n(x(v) + 6)}" y="${n(y(w) - 7)}" font-size="10" font-weight="700" fill="#56524D">${helKg(w)}</text>` : '';
    return `<circle cx="${n(x(v))}" cy="${n(y(w))}" r="4" fill="#fff" stroke="#D96E4A" stroke-width="2.5" />${etikett}`;
  }).join('');

  const framme = l.veckaNy != null && l.veckaNy <= veckor;
  const slutpunkt = framme ? `
      <circle cx="${n(x(slutNy))}" cy="${n(y(l.malvikt))}" r="5.5" fill="#4F7A32" stroke="#fff" stroke-width="2" />
      <text x="${n(Math.min(x(slutNy) + 4, B - Hm))}" y="${n(y(l.malvikt) + 15)}" text-anchor="end" font-size="10" font-weight="700" fill="#4F7A32">${manadKort(slutNy, idag)} ${datumOm(slutNy, idag).getFullYear()}</text>` : '';

  const linje = (slut: number, w: (v: number) => number) =>
    `M${n(x(0))},${n(y(l.vikt))} L${n(x(slut))},${n(y(w(slut)))}`;
  const beskrivning = framme
    ? `Vägen från ${helKg(l.vikt)} till ${helKg(l.malvikt)}, uppdelad i ${falt} Bootcamps om 12 veckor.`
    : `Vikten de kommande ${veckor} veckorna mot målet ${helKg(l.malvikt)}, uppdelad i Bootcamps om 12 veckor.`;

  return `
    <svg viewBox="0 0 ${B} ${H}" role="img" aria-label="${beskrivning}">
      ${faltRutor}
      ${yEtiketter}
      ${xEtiketter}
      <line x1="${V}" x2="${B - Hm}" y1="${n(y(l.malvikt))}" y2="${n(y(l.malvikt))}" stroke="#7BA05B" stroke-width="1.5" stroke-dasharray="5 4" />
      <text x="${V - 5}" y="${n(y(l.malvikt) + 3.5)}" text-anchor="end" font-size="9" font-weight="700" fill="#4F7A32">${Math.round(l.malvikt)}</text>
      <text x="${V + 5}" y="${n(y(l.malvikt) + 13)}" font-size="9" font-weight="700" fill="#4F7A32">Mål ${helKg(l.malvikt)}</text>
      <path d="${linje(slutNu, wNu)}" fill="none" stroke="#B5ADA3" stroke-width="2" stroke-dasharray="4 4" />
      <path d="${linje(slutNy, wNy)}" fill="none" stroke="#D96E4A" stroke-width="3" stroke-linecap="round" />
      <circle cx="${n(x(0))}" cy="${n(y(l.vikt))}" r="3.5" fill="#D96E4A" />
      ${punkter}
      ${slutpunkt}
    </svg>`;
}
