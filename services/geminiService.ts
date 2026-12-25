let isRateLimited = false;

const markRateLimited = () => {
  isRateLimited = true;
  setTimeout(() => {
    isRateLimited = false;
  }, 120000);
};

const FALLBACK_COMMENTARY = [
  "THE CROWD IS GOING WILD!",
  "ABSOLUTELY ELECTRIC!",
  "WHAT A PERFORMANCE!",
  "THEY ARE ON FIRE!",
  "PERFECT FORMATION!",
  "LISTEN TO THAT SOUND!",
  "UNSTOPPABLE MOMENTUM!",
  "PURE MARCHING FRENZY!"
];

const FALLBACK_NAMES = [
  "The Pixel Marchers",
  "Sonic Boom",
  "Golden Legion",
  "Thunder Corps",
  "Iron Brass",
  "Velocity Vanguard"
];

const callGeminiEndpoint = async (
  endpoint: string,
  payload: Record<string, unknown>
): Promise<string | null> => {
  if (isRateLimited) return null;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.status === 429) {
      markRateLimited();
      return null;
    }

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const text = typeof data?.text === "string" ? data.text.trim() : "";
    return text || null;
  } catch {
    return null;
  }
};

export const generateAnnouncerCommentary = async (
  context: string,
  score: number,
  crowdEnergy: number,
  rating?: 'S' | 'A' | 'B' | 'C' | 'D'
): Promise<string> => {
  const text = await callGeminiEndpoint("/api/gemini/announcer-commentary", {
    context,
    score,
    crowdEnergy,
    rating,
  });
  return text || FALLBACK_COMMENTARY[Math.floor(Math.random() * FALLBACK_COMMENTARY.length)];
};

export const generateBandName = async (style: string): Promise<string> => {
  const text = await callGeminiEndpoint("/api/gemini/band-name", { style });
  return text || FALLBACK_NAMES[Math.floor(Math.random() * FALLBACK_NAMES.length)];
};
