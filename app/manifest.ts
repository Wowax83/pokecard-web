import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PokéScan',
    short_name: 'PokéScan',
    description: 'Pokémon-Karten Sammlung & Preis-Tracker',
    id: '/',
    start_url: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0d1117',
    theme_color: '#0d1117',
    // ?v=2 bricht den Icon-Cache von Chrome/Android (Icons werden sonst beim Install eingefroren)
    icons: [
      { src: '/icon-192.png?v=2', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png?v=2', sizes: '512x512', type: 'image/png' },
    ],
  };
}
