export type DexEntry = {
  id: number;
  name: string;
  types: string[];
  height: number; // Meter
  weight: number; // kg
  genus: string;
  flavor: string;
};

let cache: DexEntry[] | null = null;

export async function loadPokedex(): Promise<DexEntry[]> {
  if (cache) return cache;
  try {
    const r = await fetch('/pokedex.json');
    if (!r.ok) return [];
    const raw: [number, string, string, number, number, string, string][] = await r.json();
    cache = raw.map(([id, name, types, height, weight, genus, flavor]) => ({
      id,
      name,
      types: types ? types.split(',') : [],
      height: height || 0,
      weight: weight || 0,
      genus: genus || '',
      flavor: flavor || '',
    }));
    return cache;
  } catch {
    return [];
  }
}

/** Normalisiert Pokémon-Namen (Kartenname → Artname), z. B. "Bisaflor ex" → "bisaflor". */
export function basePokemonName(n: string): string {
  return (n || '')
    .toLowerCase()
    .replace(/-/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(
      /\s?(ex|gx|v|vmax|vstar|v-?union|lv\.?x|break|prism star|tag team|δ|◇)\b.*$/i,
      '',
    )
    .trim();
}

/** Kartenname → Nationaldex-Nummer (oder null). */
export function dexIdForName(n: string, byName: Map<string, number>): number | null {
  const b = basePokemonName(n);
  if (!b) return null;
  return byName.get(b) ?? null;
}
