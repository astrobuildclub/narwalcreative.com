import { stegaClean } from '@sanity/client/stega';

/** Vaste expertises: opties in Sanity (Project → General), filter op Work en tags op Home en Work. */
export const EXPERTISES = [
  { title: 'Branding', value: 'branding' },
  { title: 'Campaigns', value: 'campaigns' },
  { title: 'Experiences', value: 'experiences' },
] as const;

/** Aangevinkte expertises van een project, altijd in de vaste volgorde. */
export function getExpertises(values?: string[] | null) {
  const selected = stegaClean(values) ?? [];
  return EXPERTISES.filter(({ value }) => selected.includes(value));
}
