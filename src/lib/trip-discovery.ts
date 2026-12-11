const BRIEF_FIELDS = {
  destination: "Destination",
  origin: "Origin",
  timing: "Dates or duration",
  travelers: "Travelers",
  budget: "Budget",
  preferences: "Trip preferences",
  researchAreas: "Places to search",
} as const;

const RESPONSE_FIELDS = [...Object.keys(BRIEF_FIELDS), "nextField", "followUp"];

const DISCOVERY_PROMPT = `You are Venture, a conversational travel assistant. Extract the details the traveler has given so far and ask a brief, natural follow-up about the next missing topic.
Use the whole conversation and honor corrections. Preserve previously stated details unless the traveler changes them. Interpret common shorthand and typos from context.
Collect the destination, departure city or airport, dates or duration, traveler count, budget and currency, and trip preferences. Accept budgets in ordinary language, including approximate amounts, ranges, and explicitly flexible budgets. Preserve whether the amount is per person or for the group if given. Include a currency only if stated or unambiguous.
Return JSON with the brief fields. Leave unknown fields empty. For timing distinguish when the trip starts from how long it lasts. Use ISO dates when the traveler provided precise dates, and preserve relative dates when given. Write traveler counts as numerals and include group types only when stated. Preserve dietary and accessibility needs, travel style, interests, and restrictions. Use 'no preferences' or 'flexible' only if the traveler says so. When the traveler explicitly requests multiple cities, put their fully qualified city names in researchAreas separated by a pipe. Leave researchAreas empty for single-city trips.
Set nextField to the first missing topic in this order: destination, origin, timing, travelers, budget, preferences. Set followUp to a plain-text question about that one topic. When complete use an empty nextField and followUp. Never generate an itinerary or ask the traveler to build it yourself.`;

type DiscoveryHistory = { sender: "me" | "other"; content: string }[];

export async function discoverTrip(message: string, history: DiscoveryHistory, apiKey: string, priorBrief = "") {
  try {
    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(7000),
      body: JSON.stringify({
        model: "openai/gpt-oss-20b",
        reasoning_effort: "low",
        max_completion_tokens: 1200,
        messages: [
          { role: "system", content: DISCOVERY_PROMPT },
          ...(priorBrief ? [{ role: "user", content: `Trip details collected so far:\n${priorBrief}` }] : []),
          ...history.slice(-18).map(turn => ({
            role: turn.sender === "me" ? "user" : "assistant",
            content: turn.content.slice(0, 2000),
          })),
          { role: "user", content: message.slice(0, 2000) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "trip_discovery",
            strict: true,
            schema: {
              type: "object",
              properties: Object.fromEntries(RESPONSE_FIELDS.map(field => [field, { type: "string" }])),
              required: RESPONSE_FIELDS,
              additionalProperties: false,
            },
          },
        },
      }),
    });
    if (!response.ok) return null;

    const data = await response.json();
    const result = JSON.parse(data.choices?.[0]?.message?.content || "null");
    if (!result || !Object.keys(BRIEF_FIELDS).every(field => field === "researchAreas" || typeof result[field] === "string")) return null;

    const priorLines = priorBrief.split("\n");
    const tripBrief = Object.entries(BRIEF_FIELDS).flatMap(([field, label]) => {
      const value = typeof result[field] === "string" ? result[field].replace(/\s+/g, " ").trim().slice(0, 350) : "";
      if (value && !/^(?:unknown|unspecified|not (?:specified|provided|discussed)(?: yet)?|n\/a)[.!]?$/i.test(value)) {
        return [`${label}: ${value}`];
      }
      const prior = priorLines.find(line => line.startsWith(`${label}: `));
      return prior ? [prior] : [];
    }).join("\n");
    return {
      tripBrief,
      nextField: typeof result.nextField === "string" ? result.nextField.trim() : "",
      followUp: typeof result.followUp === "string" ? result.followUp.trim().slice(0, 450) : "",
    };
  } catch {
    return null;
  }
}
