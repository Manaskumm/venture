export type FallbackHistoryMessage = {
  content: string;
  sender: "me" | "other";
};

const DISCOVERY_QUESTIONS = {
  destination: "Where would you like to go?",
  origin: "Where are you departing from? A city or airport is enough.",
  timing: "What dates are you traveling, or how many days should I plan for?",
  travelers: "How many people are traveling?",
  budget: "What's your total budget and currency? A rough range is fine. You can also say ‘flexible’.",
  preferences: [
    "What should I tailor this trip around? Share whichever details matter to you:",
    "• Meals and dietary needs: allergies, foods to avoid, or meal preferences.",
    "• Accessibility: step-free access, wheelchair access, or limited walking.",
    "• Travel style: relaxed or packed pace, preferred transport, and lodging needs.",
    "• Priorities: must-see places, activities to avoid, or concerns that need a backup plan.",
    "Say ‘no preferences’ to skip.",
  ].join("\n"),
};

const MONEY_AMOUNT = String.raw`\d[\d,.]*(?:[ \t]*(?:k|thousand)\b)?`;
const MONEY_CURRENCY = String.raw`(?:usd|eur|gbp|inr|aed|cad|aud|jpy|(?:(?:us|canadian|australian) +)?dollars?|euros?|pounds?|yen|dirhams?|rupees?)`;
const MONEY_IN_TEXT = new RegExp(
  String.raw`[$€£₹¥][ \t]*${MONEY_AMOUNT}|${MONEY_AMOUNT}[ \t]*(?:[$€£₹¥]|${MONEY_CURRENCY}\b)|\b${MONEY_CURRENCY}[ \t]*${MONEY_AMOUNT}`,
  "i",
);
const FLEXIBLE_BUDGET = /\b(?:budget (?:is )?flexible|(?:no|don['’]t have a) (?:set |fixed )?budget|no (?:spending )?limit|whatever it costs)\b/i;
const TRAVELER_COUNT = /\b(\d+)[ \t]*(?:adults?|travell?ers?|people|ppl|persons?|guests?)\b/i;
const SHORT_TRAVELER_ANSWER = /^(?:just )?(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)(?:[ \t]+(?:adults?|kids?|children|travell?ers?|people|ppl|persons?|guests?))?[.!]?$/i;
const RELATIVE_DEPARTURE = /\b(\d+)[ \t]*(days?|weeks?)[ \t]+from[ \t]+(?:now|today)\b/i;

export function collectTravelerInputs(message: string, history: FallbackHistoryMessage[]): string {
  const counts: Record<string, number> = {
    one: 1, two: 2, three: 3, four: 4, five: 5,
    six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  };
  const turns: FallbackHistoryMessage[] = [...history, { sender: "me", content: message }];
  const answers = turns.flatMap((turn, index) => {
    if (turn.sender !== "me") return [];
    const content = turn.content.trim();
    const previous = turns[index - 1];
    const question = previous?.sender === "other" ? previous.content : "";
    if ((question === DISCOVERY_QUESTIONS.origin || /\b(?:depart|leav|fly|airport).*\bfrom\b/i.test(question)) && !extractOriginSource(content) && isPlaceAnswer(content)) {
      return [`Origin: ${content}`];
    }
    if ((question === DISCOVERY_QUESTIONS.destination || /\bwhere\b.*\b(?:go|visit|heading)\b/i.test(question)) && isPlaceAnswer(content)) {
      return [`Destination: ${content}`];
    }
    if ((question === DISCOVERY_QUESTIONS.travelers || /\bhow many\b.*\b(?:people|travelers|guests|adults)\b/i.test(question)) && /^(?:\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)[.!]?$/i.test(content)) {
      return [`Travelers: ${content.replace(/[.!]$/, "")} travelers`];
    }
    if ((question === DISCOVERY_QUESTIONS.budget || /\bbudget\b/i.test(question)) && (
      new RegExp(`^${MONEY_AMOUNT}[.!]?$`).test(content) || /^(?:flexible|undecided)[.!]?$/i.test(content) || FLEXIBLE_BUDGET.test(content)
    )) {
      return [`Budget: ${content}`];
    }
    if (question === DISCOVERY_QUESTIONS.preferences && content && !SHORT_TRAVELER_ANSWER.test(content)) {
      return [`Trip preferences: ${content}`];
    }
    return [content];
  });
  return answers.join("\n").replace(
    /\b(one|two|three|four|five|six|seven|eight|nine|ten)\b(?=[ \t-]+(?:adults?|travell?ers?|people|ppl|persons?|guests?|kids?|children|days?|nights?|weeks?)\b)/gi,
    (word) => String(counts[word.toLowerCase()]),
  );
}

function isPlaceAnswer(text: string): boolean {
  return /^[\p{L}][\p{L} \t,.&'-]{1,55}$/u.test(text) &&
    !/\b(?:yes|okay|sure|unknown|not sure|flexible|please|days?|weeks?)\b/i.test(text);
}

function extractDuration(text: string): number | undefined {
  const stayText = text.replace(new RegExp(RELATIVE_DEPARTURE.source, "gi"), "");
  const duration = stayText.match(/\bfor[ \t]+(\d+)[ \t-]*(days?|nights?|weeks?)\b/i) ||
    stayText.match(/\b(\d+)[ \t-]*(days?|nights?|weeks?)\b/i);
  if (duration && Number(duration[1]) > 0) {
    const count = Number(duration[1]);
    return /^week/i.test(duration[2]) ? count * 7 : /^night/i.test(duration[2]) ? count + 1 : count;
  }
  const dateRange = text.match(/\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{1,2})(?:st|nd|rd|th)?\s*(?:[-–—]|to)\s*(\d{1,2})(?:st|nd|rd|th)?\b/i);
  if (dateRange) {
    const firstDay = Number(dateRange[1]);
    const lastDay = Number(dateRange[2]);
    if (firstDay > 0 && lastDay >= firstDay && lastDay <= 31) return lastDay - firstDay + 1;
  }
  return undefined;
}

function extractOriginSource(text: string): string {
  const explicit = [...text.matchAll(/^Origin:[ \t]*(.+)$/gim)].at(-1);
  const phrased = [...text.matchAll(/\b(?:from|frm|departing(?![ \t]+(?:from|frm)\b))[ \t]+(?!(?:now|today|tomorrow)\b)([\p{L}][\p{L} .'-]{1,38}?)(?=[ \t]+(?:to|for|in|on|with|starting|budget|and)\b|[,;!?\n]|\.(?:\s|$)|$)/giu)].at(-1);
  return (explicit?.[1] || phrased?.[1] || "").trim();
}

function extractGenericDestination(text: string): string {
  const labeled = text.match(/^Destination:[ \t]*(.+)$/im);
  if (labeled?.[1]?.trim()) return labeled[1].trim();

  const toMatch = text.match(/\b(?:to[ \t]+(?:(?:visit|explore|see|go to|travel to)[ \t]+)?|(?:in|visit|explore|around)[ \t]+)([\p{L}][\p{L} \t&'-]{1,60}?)(?=[ \t]+(?:from|for|in|with|budget|during|on|starting)\b|[,;.!?\n]|$)/iu);
  if (toMatch?.[1]?.trim()) return toMatch[1].trim();

  return "";
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDaysIso(startIso: string, offset: number): string {
  const [y, m, d] = startIso.split("-").map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + offset);
  return formatIsoDate(dt);
}

function inferStartDateIso(text: string): string | undefined {
  const months: Record<string, number> = {
    january: 0, february: 1, march: 2, april: 3, may: 4, june: 5,
    july: 6, august: 7, september: 8, october: 9, november: 10, december: 11,
  };
  const now = new Date();
  const toValidDate = (year: number, month: number, day: number): Date | null => {
    const date = new Date(year, month, day);
    return date.getFullYear() === year && date.getMonth() === month && date.getDate() === day
      ? date : null;
  };
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) {
    const date = toValidDate(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]));
    if (date) return formatIsoDate(date);
  }
  const relative = text.match(RELATIVE_DEPARTURE);
  if (relative) {
    const days = Number(relative[1]) * (/^week/i.test(relative[2]) ? 7 : 1);
    if (days <= 3650) return addDaysIso(formatIsoDate(now), days);
  }
  const monthNames = Object.keys(months).join("|");
  const monthFirst = text.match(new RegExp(
    `\\b(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:\\s*(?:[-–—]|to)\\s*\\d{1,2}(?:st|nd|rd|th)?)?(?:\\s*,?\\s*(\\d{4}))?`, "i",
  ));
  const dayFirst = text.match(new RegExp(
    `\\b(\\d{1,2})(?:st|nd|rd|th)?\\s+(${monthNames})(?:\\s*,?\\s*(\\d{4}))?`, "i",
  ));
  const namedDate = monthFirst || dayFirst;
  if (namedDate) {
    const month = months[(monthFirst ? namedDate[1] : namedDate[2]).toLowerCase()];
    const day = Number(monthFirst ? namedDate[2] : namedDate[1]);
    let year = namedDate[3] ? Number(namedDate[3]) : now.getFullYear();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const candidate = toValidDate(year, month, day);
    if (!namedDate[3] && candidate && candidate < today) year++;
    const date = toValidDate(year, month, day);
    if (date) return formatIsoDate(date);
  }
  return undefined;
}

export function getPlanningBrief(message: string, history: FallbackHistoryMessage[]) {
  const text = collectTravelerInputs(message, history);
  const group = text.match(/^Travelers:[ \t]*(.+)$/im)?.[1] || text;
  const count = group.match(TRAVELER_COUNT);
  const kids = group.match(/\b(\d+)[ \t]*(?:kids?|children|child)\b/i);
  const travelers = Number(count?.[1] || 0) + (count && !/adults?/i.test(count[0]) ? 0 : Number(kids?.[1] || 0));
  return {
    destination: extractGenericDestination(text),
    searchAreas: text.match(/^Places to search:[ \t]*(.+)$/im)?.[1].split("|").map(area => area.trim()).filter(Boolean).slice(0, 3) || [],
    origin: extractOriginSource(text),
    startDate: inferStartDateIso(text),
    duration: extractDuration(text),
    travelers: travelers || undefined,
  };
}

export function generateFallbackDiscoveryReply(
  message: string,
  history: FallbackHistoryMessage[],
): { reply: string; readyToBuild: boolean; nextField?: keyof typeof DISCOVERY_QUESTIONS } {
  const fullText = collectTravelerInputs(message, history);
  const destination = extractGenericDestination(fullText);
  const origin = extractOriginSource(fullText);
  const hasTiming = /^(?:Dates or duration):[ \t]*\S/im.test(fullText) ||
    /\b\d+\s*-?\s*(?:days?|nights?|weeks?)\b|\b\d{4}-\d{2}-\d{2}\b|\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\s+\d/i.test(fullText);
  const hasTravelers = /^Travelers:[ \t]*\S/im.test(fullText) || TRAVELER_COUNT.test(fullText) ||
    /\b(?:\d+[ \t]*(?:kids?|children)|solo|just me|by myself)\b/i.test(fullText);
  const hasBudget = /^Budget:[ \t]*\S/im.test(fullText) ||
    MONEY_IN_TEXT.test(fullText) || FLEXIBLE_BUDGET.test(fullText) || /\bbudget(?: is)?[ \t]+\d/i.test(fullText);

  const answered = { destination, origin, timing: hasTiming, travelers: hasTravelers, budget: hasBudget, preferences: /^Trip preferences:[ \t]*\S/im.test(fullText) };
  const nextField = (Object.keys(DISCOVERY_QUESTIONS) as Array<keyof typeof DISCOVERY_QUESTIONS>).find(field => !answered[field]);
  if (nextField) return { reply: DISCOVERY_QUESTIONS[nextField], readyToBuild: false, nextField };
  return {
    reply: `Your trip brief for ${destination} is ready. Select Build with estimates to see your day-by-day itinerary.`,
    readyToBuild: true,
  };
}
