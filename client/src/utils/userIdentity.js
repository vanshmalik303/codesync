const USER_STORAGE_KEY = 'codesync_temp_user';

const COLLABORATOR_COLORS = [
  { color: '#38bdf8', colorLight: 'rgba(56, 189, 248, 0.25)' },
  { color: '#4ade80', colorLight: 'rgba(74, 222, 128, 0.25)' },
  { color: '#f472b6', colorLight: 'rgba(244, 114, 182, 0.25)' },
  { color: '#fbbf24', colorLight: 'rgba(251, 191, 36, 0.25)' },
  { color: '#a78bfa', colorLight: 'rgba(167, 139, 250, 0.25)' },
  { color: '#fb7185', colorLight: 'rgba(251, 113, 133, 0.25)' },
  { color: '#2dd4bf', colorLight: 'rgba(45, 212, 191, 0.25)' },
  { color: '#fb923c', colorLight: 'rgba(251, 146, 60, 0.25)' },
];

const ADJECTIVES = ['Swift', 'Bright', 'Calm', 'Sharp', 'Keen', 'Bold'];
const NOUNS = ['Coder', 'Dev', 'Builder', 'Hacker', 'Maker', 'Pilot'];

function createRandomUser() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(10 + Math.random() * 90);
  const palette =
    COLLABORATOR_COLORS[Math.floor(Math.random() * COLLABORATOR_COLORS.length)];

  return {
    name: `${adj}${noun}-${num}`,
    color: palette.color,
    colorLight: palette.colorLight,
  };
}

/**
 * Loads or generates a temporary per-tab user identity in sessionStorage
 * so two tabs in the same browser get distinct names and cursor colors.
 */
export function loadTempUser() {
  try {
    const raw = window.sessionStorage.getItem(USER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.name === 'string' && parsed.color) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage errors and generate a fresh identity.
  }

  const created = createRandomUser();
  saveTempUser(created);
  return created;
}

export function saveTempUser(user) {
  try {
    window.sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  } catch {
    // Ignore storage errors.
  }
}
