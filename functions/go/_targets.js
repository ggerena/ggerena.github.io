// Destinos de enlaces cortos ggerena.cl/go/<slug>.
// Cada entrada: game (slug de telemetría), dest (portal) y url final.
export const FALLBACK_URL = 'https://ggerena.cl/#games';
export const TELEMETRY_ENDPOINT = 'https://ggerena-game-telemetry.gery-gerena-ae6.workers.dev/e';

export const TARGETS = {
  // Shogatsu 2027
  'shogatsu-itch': { game: 'shogatsu-2027', dest: 'itch', url: 'https://ggerena.itch.io/shogatsu-2027' },
  'shogatsu-plicy': { game: 'shogatsu-2027', dest: 'plicy', url: 'https://plicy.net/GamePlay/245465' },
  'shogatsu-web': { game: 'shogatsu-2027', dest: 'web', url: 'https://ggerena.cl/games/shogatsu-2027/' },

  // Gatitos de Navidad (gatitos-navidad)
  'kittens-itch': { game: 'gatitos-navidad', dest: 'itch', url: 'https://ggerena.itch.io/christmas-kittens' },
  'kittens-plicy': { game: 'gatitos-navidad', dest: 'plicy', url: 'https://plicy.net/GamePlay/245298' },
  'kittens-web': { game: 'gatitos-navidad', dest: 'web', url: 'https://ggerena.cl/games/gatitos-navidad/' },

  // Red Dot
  'reddot-dev': { game: 'red-dot', dest: 'web', url: 'https://ggerena.cl/games/red-dot/?dev=1' },
  'reddot-web': { game: 'red-dot', dest: 'web', url: 'https://ggerena.cl/games/red-dot/' },
  'reddot-itch': { game: 'red-dot', dest: 'itch', url: 'https://ggerena.itch.io/red-dot' },
  'reddot-plicy': { game: 'red-dot', dest: 'plicy', url: 'https://plicy.net/GamePlay/246293' },

  // Classic Racing
  'cr-dev': { game: 'classic-racing', dest: 'web', url: 'https://ggerena.cl/games/classic-racing/?dev=1' },
  'cr-web': { game: 'classic-racing', dest: 'web', url: 'https://ggerena.cl/games/classic-racing/' },
  'classic-itch': { game: 'classic-racing', dest: 'itch', url: 'https://ggerena.itch.io/classic-racing' },
  'classic-plicy': { game: 'classic-racing', dest: 'plicy', url: 'https://plicy.net/GamePlay/246292' },

  // Otros juegos del sitio
  'rocoto-web': { game: 'rocoto', dest: 'web', url: 'https://ggerena.cl/games/rocoto/' },
  'doctores-web': { game: 'gatitos-doctores', dest: 'web', url: 'https://ggerena.cl/games/gatitos-doctores/' }
};
