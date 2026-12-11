import assert from "node:assert/strict";
import test from "node:test";
import { alignTripDates, clearLegacyEstimatePins, groundItinerary, missingDailyMeals, readItineraryReply, requestedDailyMeals } from "../src/lib/itinerary-results.ts";

function trip(activities) {
  return {
    destination: "Las Vegas, Nevada",
    duration: 1,
    mapQuery: "Barcelona, Spain",
    totalEstimatedCost: 999,
    itinerary: [{ day: 1, label: "Arrival", activities }],
  };
}

test("takes the map pin from place search and removes an unverified restaurant", () => {
  const hotel = { id: "hotel-1", category: "hotel", name: "Park MGM Las Vegas", address: "3770 S Las Vegas Blvd", lat: 36.104, lng: -115.176 };
  const draft = trip([
    { placeId: "hotel-1", type: "hotel", name: hotel.name, estimatedCost: 150, lat: 41.3888, lng: 2.1699, rating: 5 },
    { type: "restaurant", name: "Regional Tasting Dinner", estimatedCost: 75 },
  ]);
  const result = groundItinerary(draft, [hotel]);
  assert.equal(result.mapQuery, "Las Vegas, Nevada");
  assert.equal(result.totalEstimatedCost, 150);
  assert.equal(result.itinerary[0].activities.length, 1);
  assert.equal(result.itinerary[0].activities[0].lat, hotel.lat);
  assert.equal(result.itinerary[0].activities[0].lng, hotel.lng);
  assert.equal(result.itinerary[0].activities[0].rating, undefined);
  assert.equal(groundItinerary(draft, []), null);
});

test("removes the wrong pins from an old saved estimate and preserves real pins elsewhere", () => {
  const old = trip([
    { type: "flight", name: "Flight JFK → INTL", locationQuery: "Las Vegas International Airport", lat: 41.3874, lng: 2.1686 },
    { type: "hotel", name: "Casa Boutique Las Vegas", locationQuery: "Casa Boutique Las Vegas", lat: 41.3888, lng: 2.1699 },
  ]);
  const repaired = clearLegacyEstimatePins(old);
  assert.equal(repaired.mapQuery, "Las Vegas, Nevada");
  assert.deepEqual(repaired.itinerary[0].activities, []);
  assert.equal(repaired.legacyEstimate, true);
  const valid = trip([{ type: "attraction", name: "Barcelona Cathedral", lat: 41.3839, lng: 2.1763 }]);
  assert.equal(clearLegacyEstimatePins(valid), valid);
});

test("reads Gemini JSON and the itinerary format already used by the planner", () => {
  const plan = trip([]);
  assert.deepEqual(readItineraryReply(JSON.stringify({ ...plan, summary: "Ready" })), { trip: plan, summary: "Ready" });
  assert.deepEqual(readItineraryReply(`Ready\n\n\`\`\`json\n${JSON.stringify(plan)}\n\`\`\``), { trip: plan, summary: "Ready" });
  assert.equal(readItineraryReply("Thanks for confirming!"), null);
});

test("detects an omitted dinner and aligns consecutive days with the requested departure", () => {
  const plan = trip([{ type: "restaurant", name: "Yardbird", time: "12:30" }]);
  const meals = requestedDailyMeals("Add lunch and dinner on each day.");
  assert.deepEqual(missingDailyMeals(plan, meals), ["Day 1 dinner"]);
  assert.deepEqual(requestedDailyMeals("Remove dinner each day."), []);
  const dated = alignTripDates({ ...plan, itinerary: [...plan.itinerary, { day: 2, label: "Day 2", activities: [] }] }, "2026-12-31");
  assert.deepEqual(dated.itinerary.map(day => day.date), ["2026-12-31", "2027-01-01"]);
});
