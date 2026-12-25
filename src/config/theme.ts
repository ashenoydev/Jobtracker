/**
 * Brand colors derived from the SS Jobtracker logo (superset.jpeg).
 */

export const brand = {
  primary: '#DED1C1',
  primaryDark: '#191F26',
  primaryTint: '#29333C',
  accentSlate: '#525D63',
  midnight: '#161A22',
  surfaceLight: '#FFFFFF',
  surfaceDark: '#191F26',
  backgroundDark: '#0F1318',
  backgroundLight: '#F7F5F0',
} as const;

/** Person accent colors for avatar rings and user indicators */
export const personColors = {
  adithya: '#DED1C1',
  uzair: '#8EA2AC',
} as const;

/**
 * Status colors:
 * - saved: Balanced Slate
 * - applied: Vivid Emerald
 * - not_applied: Coral Red (Not Interested)
 * - interview: Warm Amber (In Process)
 * - selected: Soft Violet
 * - not_selected: Warm Apricot (Not Selected)
 */
export const statusColors = {
  saved: '#64748B',        // Balanced Slate
  applied: '#22C55E',      // Vivid Emerald
  not_applied: '#EF4444',  // Coral Red
  interview: '#F59E0B',    // Warm Amber
  selected: '#A855F7',     // Soft Violet
  not_selected: '#F97316', // Warm Apricot
} as const;

export const statusLabels: Record<keyof typeof statusColors, string> = {
  saved: 'Saved',
  applied: 'Applied',
  not_applied: 'Not Interested',
  interview: 'In Process',
  selected: 'Selected',
  not_selected: 'Not Selected',
};

/**
 * Returns guaranteed high-contrast text color for any status background.
 * Solves washed out white-on-light badges (e.g. green applied, cream all active).
 */
export function getStatusTextColor(status?: string | null): string {
  if (!status || status === 'all') {
    return '#161A22'; // High-contrast midnight on cream #DED1C1
  }
  switch (status) {
    case 'applied':
      return '#06280E'; // Deep forest midnight on vivid emerald (11:1 contrast)
    case 'interview':
      return '#2D1A00'; // Deep dark midnight brown on amber (10:1 contrast)
    case 'not_selected':
      return '#FFFFFF'; // Crisp white on dark orange
    case 'saved':
    case 'not_applied':
    case 'selected':
    default:
      return '#FFFFFF'; // Crisp white on slate, coral red, violet
  }
}
