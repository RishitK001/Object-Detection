/**
 * Maps raw COCO-SSD label to clean, user-facing display name.
 * Specifically converts `cell phone` -> `Mobile Phone` per prompt requirements.
 */
export function formatLabel(rawLabel: string): string {
  if (!rawLabel) return '';
  const lower = rawLabel.trim().toLowerCase();
  
  if (lower === 'cell phone' || lower === 'cellphone') {
    return 'Mobile Phone';
  }

  // Capitalize words cleanly
  return rawLabel
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

// Sophisticated minimal color palette for distinct class highlights
const CLASS_COLORS: Record<string, string> = {
  person: '#10b981', // emerald-500
  'cell phone': '#06b6d4', // cyan-500
  laptop: '#6366f1', // indigo-500
  bottle: '#f59e0b', // amber-500
  cup: '#ec4899', // pink-500
  book: '#8b5cf6', // violet-500
  chair: '#3b82f6', // blue-500
  backpack: '#14b8a6', // teal-500
  keyboard: '#f97316', // orange-500
  mouse: '#84cc16', // lime-500
  tv: '#e11d48', // rose-600
  diningtable: '#0ea5e9', // sky-500
  couch: '#a855f7', // purple-500
  dog: '#eab308', // yellow-500
  cat: '#f43f5e', // rose-500
  car: '#22c55e', // green-500
  clock: '#64748b', // slate-500
  scissors: '#d946ef', // fuchsia-500
};

const FALLBACK_PALETTE = [
  '#10b981', '#06b6d4', '#6366f1', '#f59e0b', '#ec4899',
  '#8b5cf6', '#3b82f6', '#14b8a6', '#f97316', '#84cc16'
];

export function getClassColor(rawLabel: string): string {
  const lower = rawLabel.trim().toLowerCase();
  if (CLASS_COLORS[lower]) {
    return CLASS_COLORS[lower];
  }
  // Deterministic color assignment based on string hash
  let hash = 0;
  for (let i = 0; i < lower.length; i++) {
    hash = lower.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % FALLBACK_PALETTE.length;
  return FALLBACK_PALETTE[index];
}
