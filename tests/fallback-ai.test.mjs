import assert from "node:assert/strict";
import test from "node:test";
import { generateFallbackDiscoveryReply, getPlanningBrief } from "../src/lib/fallback-ai.ts";

for (const dates of ["April 10–12, 2027", "April 10-12, 2027", "April 10 to 12, 2027", "10 April 2027", "2027-04-10"]) {
  test(`preserves the departure date in ${dates}`, () => {
    const trip = getPlanningBrief(`Plan a 3-day trip from JFK to Tokyo for two adults, ${dates}. Budget USD 3,000.`, []);
    assert.equal(trip.startDate, "2027-04-10");
  });
}

test("recognizes travelers written as words without asking again", () => {
  const request = "Plan a 3-day trip from JFK to Tokyo for three adults, April 10–12, 2027. Budget USD 3,000.";
  const discovery = generateFallbackDiscoveryReply(request, []);
  assert.match(discovery.reply, /Meals and dietary needs/);
});

test("keeps asking for missing details and carries the Newark conversation into the planning brief", () => {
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
  const preferences = replyTo("3000$ usd");
  assert.match(preferences.reply, /allergies/);
  assert.match(preferences.reply, /wheelchair access/);
  assert.match(preferences.reply, /pace.*transport.*lodging/);
  assert.match(preferences.reply, /must-see.*avoid.*backup plan/);
  const ready = replyTo("Vegan meals, peanut allergy, wheelchair access, relaxed pace, trains, a private room, and rainy-day backups");
  assert.equal(ready.readyToBuild, true);
  assert.match(ready.reply, /Select Build with estimates/);
  assert.doesNotMatch(ready.reply, /\*\*|plan it/);
  const brief = getPlanningBrief("Build with estimates", history);
  assert.match(brief.origin, /newark/i);
  assert.equal(brief.travelers, 2);
});

test("handles the Las Vegas conversation and preserves the relative start and stay separately", () => {
  const history = [
    { sender: "me", content: "plan a trip to las vegas nevada" },
    { sender: "other", content: "What are your travel dates, number of travelers, and budget?" },
    { sender: "me", content: "i want to depart 2 weeks from now and stay there for 1 week" },
    { sender: "other", content: "Where are you departing from? A city or airport is enough." },
    { sender: "me", content: "depart frm jfk airport in nyc and no budget" },
    { sender: "other", content: "How many people are traveling and what's the group type?" },
  ];
  const preferences = generateFallbackDiscoveryReply("2 ppl", history);
  assert.match(preferences.reply, /allergies/);
  assert.match(preferences.reply, /wheelchair access/);
  history.push({ sender: "me", content: "2 ppl" }, { sender: "other", content: preferences.reply });

  assert.equal(generateFallbackDiscoveryReply("2 ppl", history).readyToBuild, false);
  const ready = generateFallbackDiscoveryReply("No preferences", history);
  assert.equal(ready.readyToBuild, true);
  assert.match(ready.reply, /Select Build with estimates/);

  const trip = getPlanningBrief("Build with estimates", history);
  const expected = new Date();
  expected.setDate(expected.getDate() + 14);
  assert.equal(trip.startDate, [expected.getFullYear(), expected.getMonth() + 1, expected.getDate()].map(part => String(part).padStart(2, "0")).join("-"));
  assert.equal(trip.duration, 7);
  assert.match(trip.origin, /jfk/i);
  assert.equal(trip.travelers, 2);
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

test("built-in discussion accepts different budget amounts, ranges, and flexible budgets", () => {
  const plan = "Three days in Japan from Newark for 2 adults.";
  const firstTurn = generateFallbackDiscoveryReply(plan, []);
  assert.match(firstTurn.reply, /total budget and currency/);
  const history = [{ sender: "me", content: plan }, { sender: "other", content: firstTurn.reply }];

  for (const budget of ["About 2.5k EUR", "Between 1,800 and 2,250 Canadian dollars each", "My budget is flexible", "I don't have a fixed budget yet", "1750£", "USD875"]) {
    assert.match(generateFallbackDiscoveryReply(budget, history).reply, /Meals and dietary needs/, budget);
  }
});

test("rejects an impossible ISO date instead of rolling it into another month", () => {
  const trip = getPlanningBrief("Plan a 3-day trip from JFK to Tokyo for 2 adults on 2027-02-30. Budget USD 3,000.", []);
  assert.notEqual(trip.startDate, "2027-03-02");
});

test("finds the place in natural requests with an action before the destination", () => {
  for (const request of ["I want to explore Lisbon, Portugal for two days.", "I want to go to Lisbon.", "I'd like to travel to Lisbon for two days."]) {
    assert.equal(getPlanningBrief(request, []).destination, "Lisbon");
  }
});
