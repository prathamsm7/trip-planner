export type TripBrief = {
  origin: string;
  destination: string;
  dates: string;
  duration: string;
  month: string;
  travellers: string;
  budget: string;
  style: string;
  transport: string;
  stayType: string;
  preferences: string;
  notes: string;
};

export type TripPreset = {
  key: string;
  title: string;
  subtitle: string;
  prompt: string;
  brief: TripBrief;
  weather: { temp: string; summary: string };
  estimatedTotal: number;
  day1Summary: string;
};

export const TRIP_PRESETS: Record<string, TripPreset> = {
  goa: {
    key: "goa",
    title: "Mumbai → Goa",
    subtitle: "4 Days · 2 Adults",
    prompt: "4 days in Goa from Mumbai in January, beach & local food, budget ₹25,000",
    brief: {
      origin: "Mumbai",
      destination: "Goa",
      dates: "Jan 15 – Jan 18",
      duration: "4 Days / 3 Nights",
      month: "January",
      travellers: "2 Adults",
      budget: "₹25,000",
      style: "Beach & Food",
      transport: "Flight or Train",
      stayType: "Boutique Resort",
      preferences: "Coastal shacks, relaxed mornings",
      notes: "Sunny beach getaway",
    },
    weather: {
      temp: "22°C – 31°C",
      summary: "Sunny & breezy · Great for beaches and heritage walks",
    },
    estimatedTotal: 14600,
    day1Summary:
      "Morning: Arrive & settle into your coastal stay. Afternoon: Fort Aguada views & spice market. Evening: Fresh seafood dinner by the beach.",
  },
  jaipur: {
    key: "jaipur",
    title: "Delhi → Jaipur",
    subtitle: "Weekend · 2 Adults",
    prompt: "Weekend train escape to Jaipur from Delhi, heritage haveli, forts and bazaars",
    brief: {
      origin: "Delhi",
      destination: "Jaipur",
      dates: "Next Weekend",
      duration: "3 Days / 2 Nights",
      month: "December",
      travellers: "2 Adults",
      budget: "₹18,000",
      style: "Heritage & Culture",
      transport: "Train",
      stayType: "Heritage Haveli",
      preferences: "Forts, bazaars, local sweets",
      notes: "Morning train preferred",
    },
    weather: {
      temp: "11°C – 24°C",
      summary: "Crisp sunshine · Light jacket recommended in the evening",
    },
    estimatedTotal: 11200,
    day1Summary:
      "Morning: Morning train arrival & haveli check-in. Afternoon: City Palace, Hawa Mahal & Jantar Mantar. Evening: Nahargarh sunset & old-city street food.",
  },
  manali: {
    key: "manali",
    title: "Chandigarh → Manali",
    subtitle: "5 Days · 4 Friends",
    prompt: "5 days in Manali with friends from Chandigarh, mountain cafes and cosy stays",
    brief: {
      origin: "Chandigarh",
      destination: "Manali",
      dates: "Feb 10 – Feb 14",
      duration: "5 Days / 4 Nights",
      month: "February",
      travellers: "4 Friends",
      budget: "₹36,000",
      style: "Mountains & Cafes",
      transport: "Road / Bus",
      stayType: "Mountain Cottage",
      preferences: "Scenic drives, cosy cafes, short hikes",
      notes: "Group trip with friends",
    },
    weather: {
      temp: "3°C – 15°C",
      summary: "Chilly mountain air · Warm layers & sturdy shoes needed",
    },
    estimatedTotal: 22400,
    day1Summary:
      "Morning: Scenic valley drive & cottage check-in. Afternoon: Unwind in Old Manali & stroll pine lanes. Evening: Warm dinner at a local mountain cafe.",
  },
};

export const HOTELS = {
  h1: { name: "Coastal Villa", area: "Candolim", stayType: "Boutique Resort", rate: "₹4,800/night" },
  h2: { name: "Heritage Inn", area: "Panjim", stayType: "Heritage Stay", rate: "₹3,200/night" },
  h3: { name: "Cliffside Retreat", area: "Vagator", stayType: "Luxury Stay", rate: "₹7,900/night" },
} as const;

export type HotelId = keyof typeof HOTELS;

export const PROMPT_KEY = "safar_pending_prompt";

export function formatINR(value: number) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

export function scrubPersonalDetails(raw: string) {
  let text = raw;
  let scrubbed = false;
  const emailPattern = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
  if (emailPattern.test(text)) {
    text = text.replace(emailPattern, "[hidden email]");
    scrubbed = true;
  }
  const cardPattern = /\b(?:\d[ -]*?){13,16}\b/g;
  if (cardPattern.test(text)) {
    text = text.replace(cardPattern, "[hidden card]");
    scrubbed = true;
  }
  const secretPattern = /\b(sk-[a-zA-Z0-9_-]{8,}|tvly-[a-zA-Z0-9_-]{8,}|AIza[0-9A-Za-z_-]{12,})\b/g;
  if (secretPattern.test(text)) {
    text = text.replace(secretPattern, "[hidden key]");
    scrubbed = true;
  }
  return { text, scrubbed };
}

export function isOffTopicRequest(lower: string) {
  const nonTripPhrases = [
    "write a poem",
    "homework",
    "math problem",
    "recipe for",
    "stock market",
    "movie review",
    "fix my car",
    "tax advice",
  ];
  return nonTripPhrases.some((phrase) => lower.includes(phrase));
}
