import type { LoadInput } from '../engine/types';

/**
 * Soft input checks for the quick form. They never block typing or saving;
 * they only point at numbers that are probably typos (an extra zero, MPG
 * without trailer, a missing field) before the user trusts the decision.
 */
export interface QuickWarnings {
  gross?: string;
  loadedMiles?: string;
  deadheadMiles?: string;
  diesel?: string;
  mpg?: string;
}

export function quickWarnings(load: LoadInput, gross: number): QuickWarnings {
  const w: QuickWarnings = {};
  const loaded = load.loadedMiles || 0;
  const dh = load.deadheadMiles || 0;
  const rpm = loaded > 0 ? gross / loaded : 0;

  if (gross > 0 && loaded === 0) w.loadedMiles = 'Enter loaded miles to get a decision';
  if (loaded > 0 && gross === 0) w.gross = 'Enter the rate to get a decision';
  if (rpm > 10) w.gross = `${fmtRate(rpm)}/mi loaded looks too high — check for an extra zero`;
  else if (rpm > 0 && rpm < 0.5) w.gross = `${fmtRate(rpm)}/mi loaded looks too low — check gross and miles`;

  if (loaded > 0 && dh > loaded * 2) w.deadheadMiles = 'Deadhead is more than double the loaded miles';

  const diesel = load.fuel.dieselPrice || 0;
  if (diesel === 0) w.diesel = 'Diesel price is empty — fuel cost will be $0';
  else if (diesel > 9) w.diesel = 'Unusually high diesel price — check it';
  else if (diesel < 1.5) w.diesel = 'Unusually low diesel price — check it';

  const mpg = load.fuel.mpg || 0;
  if (mpg === 0) w.mpg = 'MPG is empty — fuel cost can’t be calculated';
  else if (mpg > 25) w.mpg = 'Over 25 MPG with a trailer is unlikely — check it';
  else if (mpg < 3) w.mpg = 'Under 3 MPG is unlikely — check it';

  return w;
}

/** What still has to be filled in before the calculator can decide. */
export function missingForDecision(load: LoadInput, gross: number): string[] {
  const missing: string[] = [];
  if (!(gross > 0)) missing.push('gross / rate');
  if (!((load.loadedMiles || 0) + (load.deadheadMiles || 0) > 0)) missing.push('miles');
  return missing;
}

function fmtRate(v: number): string {
  return `$${v.toFixed(2)}`;
}
