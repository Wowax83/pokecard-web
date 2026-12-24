export type DexEntry = {
  id: number;
  name: string;
  types: string[];
  height: number; // Meter
  weight: number; // kg
  genus: string;
  flavor: string;
  nameEn: string;
};

let cache: DexEntry[] | null = null;

export async function loadPokedex(): Promise<DexEntry[]> {
  if (cache) return cache;
  try {
    const r = await fetch('/pokedex.json');
    if (!r.ok) return [];
    const raw: [number, string, string, number, number, string, string, string?][] =
      await r.json();
    cache = raw.map(([id, name, types, height, weight, genus, flavor, nameEn]) => ({
      id,
      name,
      types: types ? types.split(',') : [],
      height: height || 0,
      weight: weight || 0,
      genus: genus || '',
      flavor: flavor || '',
      nameEn: nameEn || '',
    }));
    return cache;
  } catch {
    return [];
  }
}

/** Normalisiert Pokémon-Namen (Kartenname → Artname), z. B. "Bisaflor ex" → "bisaflor". */
export function basePokemonName(n: string): string {
  let s = (n || '')
    .toLowerCase()
    .replace(/[’´`]/g, "'")
      .replace(/\s*\([^)]*\)/g, '')
      .replace(/\s*\[[^\]]*\]/g, '')
      .replace(/-/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  // Varianten-Präfixe: Mega/M, Shining/Schimmerndes, Dark/Dunkles, Light, Regionalformen, Trainer-Besitz
  s = s.replace(/^(mega|m)\s+/, '');
  s = s.replace(
    /^(shining|schimmerndes|schimmernde|schimmernder|dunkles|dunkle|dunkler|dark|light|lichtes|helle|helles)\s+/,
    '',
  );
  s = s.replace(
    /^(galar|galarian|alola|alolan|hisui|hisuian|paldea|paldean|detektiv|detective)\s+/,
    '',
  );
  s = s.replace(/^(giovannis|team rockets?|rockets?|sabrinas|mistys|brocks)\s+/, '');
  s = s.replace(/^(fliegendes|fliegende|surfendes|surfende)\s+/, '');
  // Besitzer-Pokémon: „Cynthias Knakrack-ex“, „Cynthia's Garchomp ex“
  s = s.replace(/^[a-zäöüß]+(?:'s|s)\s+/, '');
  // Nidoran-Geschlecht: Karten nutzen M/W, Dex nutzt ♂/♀
  s = s.replace(/^nidoran\s+m$/, 'nidoran♂').replace(/^nidoran\s+w$/, 'nidoran♀');
  // Suffixe: ex/gx/v/vmax/... sowie Form-Buchstabe (Mega-Glurak X)
  s = s
    .replace(
      /\s?(ex|gx|v|vmax|vstar|v-?union|lv\.?x|break|prism star|tag team|star|δ|◇|☆)\b.*$/i,
      '',
    )
    .replace(/\s+[xyz]$/, '');
  return s.trim();
}

/** Kartenname → Nationaldex-Nummer (oder null). */
export function dexIdForName(n: string, byName: Map<string, number>): number | null {
  const b = basePokemonName(n);
  if (!b) return null;
  return byName.get(b) ?? null;
}
