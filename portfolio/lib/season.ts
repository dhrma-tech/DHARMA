// Sakura seasons: the scene follows the month unless the visitor picks one in ⌘K.
// Kept dependency-free: used by the head script, the provider and the art layer.

export const SEASONS = ["spring", "summer", "autumn", "winter"] as const;
export type Season = (typeof SEASONS)[number];
export type SeasonChoice = Season | "auto";

/** localStorage key for the visitor's choice ("auto" or a season). */
export const SEASON_KEY = "sakura-season";

/** Mar–May spring (sakura), Jun–Aug summer, Sep–Nov autumn (momiji), Dec–Feb winter. */
export function seasonForMonth(month0: number): Season {
  if (month0 >= 2 && month0 <= 4) return "spring";
  if (month0 >= 5 && month0 <= 7) return "summer";
  if (month0 >= 8 && month0 <= 10) return "autumn";
  return "winter";
}

export function parseSeasonChoice(v: string | null | undefined): SeasonChoice {
  return v === "spring" || v === "summer" || v === "autumn" || v === "winter" ? v : "auto";
}

export function resolveSeason(choice: SeasonChoice, now = new Date()): Season {
  return choice === "auto" ? seasonForMonth(now.getMonth()) : choice;
}

/** Inline (head script) version: sets <html data-season> before paint. */
export const SEASON_SCRIPT = `try{var sc=null;try{sc=localStorage.getItem("${SEASON_KEY}")}catch(e){}var mo=new Date().getMonth(),se=(sc==="spring"||sc==="summer"||sc==="autumn"||sc==="winter")?sc:(mo>=2&&mo<=4?"spring":mo>=5&&mo<=7?"summer":mo>=8&&mo<=10?"autumn":"winter");document.documentElement.setAttribute("data-season",se)}catch(e){}`;
