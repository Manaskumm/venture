import assert from "node:assert/strict";
import test from "node:test";
import { getPlanningBrief } from "../src/lib/fallback-ai.ts";
import { discoverTrip } from "../src/lib/trip-discovery.ts";

test("uses the preceding conversation and returns a brief the planner can use", async ({ mock }) => {
  const result = {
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

  const { tripBrief } = await discoverTrip("Somewhere in the ballpark of twenty-two to twenty-seven fifty Canadian each.", [
    { sender: "me", content: "Plan a trip to Japan" },
    { sender: "other", content: "What budget should I work with?" },
  ], "mock-key");

  assert.match(tripBrief, /Budget: CAD 2,200–2,750 per person/);
  const trip = getPlanningBrief("Build with estimates", [{ sender: "me", content: tripBrief }]);
  assert.equal(trip.destination, "Japan");
  assert.equal(trip.startDate, "2027-04-10");
  assert.equal(trip.duration, 5);
});
test("keeps earlier answers when a provider omits them and recovers from a provider outage", async ({ mock }) => {
  const fetch = mock.method(globalThis, "fetch", async () => Response.json({ choices: [{ message: {
    content: JSON.stringify({ reply: "Thanks for confirming the details!", destination: "", origin: "Newark", timing: "", travelers: "", budget: "", preferences: "Not discussed yet" }),
  } }] }));
  const { tripBrief } = await discoverTrip("From Newark", [], "mock-key", "Destination: Japan\nTravelers: 2 people");
  assert.equal(tripBrief, "Destination: Japan\nOrigin: Newark\nTravelers: 2 people");

  fetch.mock.mockImplementation(async () => new Response(null, { status: 429 }));
  assert.equal(await discoverTrip("Flexible budget", [], "mock-key", tripBrief), null);
});
