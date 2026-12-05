import assert from "node:assert/strict";
import test from "node:test";
import { generateFallbackDiscoveryReply, generateFallbackItinerary } from "../src/lib/fallback-ai.ts";

function generate(request) {
  const reply = generateFallbackItinerary(request, [], {});
  return JSON.parse(reply.match(/```json\s*([\s\S]*?)```/)[1]);
}

for (const dates of ["April 10–12, 2027", "April 10-12, 2027", "April 10 to 12, 2027", "10 April 2027", "2027-04-10"]) {
  test(`preserves the departure date in ${dates}`, () => {
    const trip = generate(`Plan a 3-day trip from JFK to Tokyo for two adults, ${dates}. Budget USD 3,000.`);
    assert.equal(trip.startDate, "2027-04-10");
    assert.deepEqual(trip.itinerary.map(day => day.date), ["2027-04-10", "2027-04-11", "2027-04-12"]);
    assert.match(trip.itinerary[0].activities[0].bookingUrl, /2027-04-10/);
  });
}

test("recognizes travelers written as words without asking again", () => {
  const request = "Plan a 3-day trip from JFK to Tokyo for three adults, April 10–12, 2027. Budget USD 3,000.";
  const discovery = generateFallbackDiscoveryReply(request, [], {});
  assert.doesNotMatch(discovery, /how many travelers/);
  const trip = generate(request);
  assert.match(trip.itinerary[0].activities[0].description, /3-traveler/);
});

test("rejects an impossible ISO date instead of rolling it into another month", () => {
  const trip = generate("Plan a 3-day trip from JFK to Tokyo for 2 adults on 2027-02-30. Budget USD 3,000.");
  assert.notEqual(trip.startDate, "2027-03-02");
});
