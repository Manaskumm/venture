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
  const discovery = generateFallbackDiscoveryReply(request, []);
  assert.match(discovery.reply, /Meals and dietary needs/);
  const trip = generate(request);
  assert.match(trip.itinerary[0].activities[0].description, /3-traveler/);
});

test("keeps asking for missing details and carries the Newark conversation into the itinerary", () => {
  const history = [];
  function replyTo(message) {
    const discovery = generateFallbackDiscoveryReply(message, history);
    history.push({ sender: "me", content: message }, { sender: "other", content: discovery.reply });
    return discovery;
  }

  assert.match(replyTo("plan a trip to japan").reply, /departing from/);
  assert.match(replyTo("im departing from newark nj").reply, /What dates/);
  assert.match(replyTo("April 10–12, 2027").reply, /How many people/);
  assert.match(replyTo("two").reply, /total budget and currency/);
  const preferences = replyTo("$3,000");
  assert.match(preferences.reply, /allergies/);
  assert.match(preferences.reply, /wheelchair access/);
  assert.match(preferences.reply, /pace.*transport.*lodging/);
  assert.match(preferences.reply, /must-see.*avoid.*backup plan/);
  const ready = replyTo("Vegan meals, peanut allergy, wheelchair access, relaxed pace, trains, a private room, and rainy-day backups");
  assert.equal(ready.readyToBuild, true);
  assert.match(ready.reply, /Select Build itinerary/);
  assert.doesNotMatch(ready.reply, /\*\*|plan it/);

  const reply = generateFallbackItinerary("Please build the itinerary now.", history, {});
  const trip = JSON.parse(reply.match(/```json\s*([\s\S]*?)```/)[1]);
  assert.equal(trip.originCode, "EWR");
  assert.equal(trip.duration, 3);
  assert.equal(trip.startDate, "2027-04-10");
  assert.match(trip.itinerary[0].activities[0].name, /EWR/);
  assert.match(trip.itinerary[0].activities[0].description, /2-traveler/);
  assert.ok(trip.itinerary.flatMap(day => day.activities).some(activity =>
    activity.type === "restaurant" && /vegan/i.test(activity.description)));
  assert.ok(trip.itinerary.flatMap(day => day.activities).some(activity => /Rain backup/.test(activity.description)));
  assert.ok(trip.itinerary[0].activities.some(activity => activity.type === "hotel" && /private room.*step-free access/.test(activity.description)));
  assert.ok(trip.itinerary[0].activities.some(activity => activity.type === "restaurant" && /cross-contact/.test(activity.description)));
});

test("does not mistake the assistant's questions or the word budget for user answers", () => {
  const history = [
    { sender: "me", content: "Three days in Japan from Newark for 2 adults. Please include budget ranges." },
    { sender: "other", content: "How much are you budgeting? For example, $3,000." },
  ];
  const discovery = generateFallbackDiscoveryReply("show me some affordable options", history);
  assert.equal(discovery.readyToBuild, false);
  assert.match(discovery.reply, /total budget and currency/);
});

test("rejects an impossible ISO date instead of rolling it into another month", () => {
  const trip = generate("Plan a 3-day trip from JFK to Tokyo for 2 adults on 2027-02-30. Budget USD 3,000.");
  assert.notEqual(trip.startDate, "2027-03-02");
});
