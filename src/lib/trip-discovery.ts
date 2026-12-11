const BRIEF_FIELDS = {
  destination: "Destination",
  origin: "Origin",
  timing: "Dates or duration",
  travelers: "Travelers",
  budget: "Budget",
  preferences: "Trip preferences",
} as const;

const RESPONSE_FIELDS = ["reply", ...Object.keys(BRIEF_FIELDS)];

const DISCOVERY_PROMPT = `You are Venture, a travel planning assistant gathering details in a conversation before itinerary generation.
Use the whole conversation and honor corrections. Ask a focused follow-up about what is still missing, and avoid asking again about details the traveler already provided or explicitly declined to specify.
Collect the destination, departure city or airport, dates or duration, traveler count, budget and currency, and trip preferences. Accept budgets in ordinary language, including approximate amounts, ranges, and explicitly flexible budgets. Preserve whether the amount is per person or for the group if given. If a currency is genuinely unclear, ask for it without asking for the amount again.
For a new traveler, invite them to share dietary restrictions and allergies, accessibility and mobility needs, pace, transport and lodging preferences, priorities, and concerns or backup plans. Allow them to skip any preferences. Use answers given anywhere in the conversation.
Return JSON with a short plain-text reply and the six brief fields. Leave unknown fields empty. For timing use ISO dates when the traveler provided precise dates, and include the duration when known. Write traveler counts as numerals with their group type, such as adults or children. Preserve disclosed preferences and restrictions. Use 'no preferences' or 'flexible' only if the traveler says so. The app adds the Build itinerary action when all six fields have answers. Never generate an itinerary or tell the traveler to type a confirmation.`;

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
    if (!result || !RESPONSE_FIELDS.every(field => typeof result[field] === "string") || !result.reply.trim()) return null;

    const answers = Object.entries(BRIEF_FIELDS).map(([field, label]) => ({
      label,
      value: result[field].replace(/\s+/g, " ").trim().slice(0, 350),
    }));
    const tripBrief = answers.filter(({ value }) => value).map(({ label, value }) => `${label}: ${value}`).join("\n");
    const readyToBuild = answers.every(({ value }) => value);
    const reply = readyToBuild
      ? `Your trip brief is ready. Select Build itinerary to turn it into a day-by-day plan.`
      : result.reply.trim();
    return { reply, readyToBuild, tripBrief };
  } catch {
    return null;
  }
}
