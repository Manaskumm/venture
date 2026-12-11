import assert from "node:assert/strict";
import test from "node:test";
import { generateFallbackItinerary } from "../src/lib/fallback-ai.ts";
import { discoverTrip } from "../src/lib/trip-discovery.ts";

test("uses the preceding conversation and returns a brief the planner can use", async ({ mock }) => {
  const result = {
    reply: "Thanks, I have your trip details.",
    destination: "Japan",
    origin: "Newark, NJ",
    timing: "2027-04-10 for 5 days",
    travelers: "2 adults",
    budget: "CAD 2,200–2,750 per person",
    preferences: "Vegan meals, sesame allergy, wheelchair access, and trains",
  };
  mock.method(globalThis, "fetch", async (_url, { body }) => {
    const { messages } = JSON.parse(body);
    assert.deepEqual(messages.slice(-3), [
      { role: "user", content: "Plan a trip to Japan" },
      { role: "assistant", content: "What budget should I work with?" },
      { role: "user", content: "Somewhere in the ballpark of twenty-two to twenty-seven fifty Canadian each." },
    ]);
    return Response.json({ choices: [{ message: { content: JSON.stringify(result) } }] });
  });

  const discovery = await discoverTrip("Somewhere in the ballpark of twenty-two to twenty-seven fifty Canadian each.", [
    { sender: "me", content: "Plan a trip to Japan" },
    { sender: "other", content: "What budget should I work with?" },
  ], "mock-key");

  assert.equal(discovery.readyToBuild, true);
  assert.match(discovery.reply, /Select Build itinerary/);
  assert.match(discovery.tripBrief, /Budget: CAD 2,200–2,750 per person/);
  const reply = generateFallbackItinerary("Build itinerary", [{ sender: "me", content: discovery.tripBrief }], {});
  const trip = JSON.parse(reply.match(/```json\s*([\s\S]*?)```/)[1]);
  assert.equal(trip.originCode, "EWR");
  assert.equal(trip.startDate, "2027-04-10");
  assert.equal(trip.duration, 5);
  assert.equal(trip.currencyCode, "CAD");
  assert.ok(trip.itinerary[0].activities.some(activity => /cross-contact/.test(activity.description)));
});

test("asks for missing details and allows built-in discovery to recover from a provider outage", async ({ mock }) => {
  const fetch = mock.method(globalThis, "fetch", async () => Response.json({ choices: [{ message: {
    content: JSON.stringify({ reply: "Which airport are you flying from?", destination: "Japan", origin: "", timing: "", travelers: "", budget: "", preferences: "" }),
  } }] }));
  const discovery = await discoverTrip("Take me to Japan", [], "mock-key");
  assert.deepEqual(discovery, { reply: "Which airport are you flying from?", readyToBuild: false, tripBrief: "Destination: Japan" });

  fetch.mock.mockImplementation(async () => new Response(null, { status: 429 }));
  assert.equal(await discoverTrip("From Newark", [], "mock-key", discovery.tripBrief), null);
});
