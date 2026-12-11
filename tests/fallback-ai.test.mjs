import assert from "node:assert/strict";
import test from "node:test";
import { generateFallbackDiscoveryReply, generateFallbackItinerary } from "../src/lib/fallback-ai.ts";

function generate(request) {
  const reply = generateFallbackItinerary(request, [], {});
  return JSON.parse(reply.match(/```json\s*([\s\S]*?)```/)[1]);
}

function refine(trip, request) {
  const reply = generateFallbackItinerary(`Traveler request: ${request}\n\nCurrent itinerary JSON: ${JSON.stringify(trip)}`, [], {});
  return { summary: reply.split("```json")[0].trim(), trip: JSON.parse(reply.match(/```json\s*([\s\S]*?)```/)[1]) };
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
  const preferences = replyTo("3000$ usd");
  assert.match(preferences.reply, /allergies/);
  assert.match(preferences.reply, /wheelchair access/);
  assert.match(preferences.reply, /pace.*transport.*lodging/);
  assert.match(preferences.reply, /must-see.*avoid.*backup plan/);
  const ready = replyTo("Vegan meals, peanut allergy, wheelchair access, relaxed pace, trains, a private room, and rainy-day backups");
  assert.equal(ready.readyToBuild, true);
  assert.match(ready.reply, /Select Build with estimates/);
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

  const reply = generateFallbackItinerary("Build with estimates", history, {});
  const trip = JSON.parse(reply.match(/```json\s*([\s\S]*?)```/)[1]);
  const expected = new Date();
  expected.setDate(expected.getDate() + 14);
  assert.equal(trip.startDate, [expected.getFullYear(), expected.getMonth() + 1, expected.getDate()].map(part => String(part).padStart(2, "0")).join("-"));
  assert.equal(trip.duration, 7);
  assert.equal(trip.originCode, "JFK");
  assert.match(trip.itinerary[0].activities[0].description, /2-traveler/);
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
  const trip = generate("Plan a 3-day trip from JFK to Tokyo for 2 adults on 2027-02-30. Budget USD 3,000.");
  assert.notEqual(trip.startDate, "2027-03-02");
});

test("adds named lunch and dinner venues on every day and repairs the old placeholder", () => {
  const original = generate("Plan a 7-day trip to Japan from Newark for 2 adults starting 2027-04-10. Budget $3,000.");
  const request = "add restaurants for lunch and dinner on each day";
  original.itinerary[1].activities.push({
    time: "16:00",
    name: "Restaurants for lunch and dinner on each day",
    description: "Added per your request: curated visit to restaurants for lunch and dinner on each day in Tokyo, Japan.",
    type: "restaurant",
    locationQuery: "restaurants for lunch and dinner on each day, Tokyo, Japan",
    estimatedCost: 45,
    rating: 4.8,
  });

  const { summary, trip } = refine(original, request);
  assert.match(summary, /lunch and dinner at named restaurants on every day/);
  assert.equal(trip.itinerary.length, 7);
  assert.deepEqual(trip.itinerary.map(day => day.date), original.itinerary.map(day => day.date));

  const cities = ["Tokyo", "Tokyo", "Kyoto", "Kyoto", "Osaka", "Tokyo", "Tokyo"];
  for (const day of trip.itinerary) {
    const lunch = day.activities.filter(activity => activity.description.startsWith("Lunch suggestion."));
    const dinner = day.activities.filter(activity => activity.description.startsWith("Dinner suggestion."));
    assert.equal(lunch.length, 1, `Day ${day.day} lunch`);
    assert.equal(dinner.length, 1, `Day ${day.day} dinner`);
    assert.notEqual(lunch[0].name, dinner[0].name);
    for (const meal of [...lunch, ...dinner]) {
      assert.equal(meal.type, "restaurant");
      assert.equal(meal.locationQuery, `${meal.name}, ${cities[day.day - 1]}, Japan`);
      assert.match(meal.bookingUrl, /^https:\/\//);
      assert.match(meal.description, /2 travelers/);
      assert.equal(meal.rating, undefined);
      assert.equal(meal.lat, undefined);
    }
    assert.ok(day.activities.every(activity => !activity.name.includes("on each day")));
  }

  const nonMeals = plan => plan.itinerary.flatMap(day => day.activities.filter(activity => activity.type !== "restaurant"));
  assert.deepEqual(nonMeals(trip), nonMeals(original));
  const costs = trip.itinerary.flatMap(day => day.activities).reduce((sum, activity) => sum + activity.estimatedCost, 0);
  assert.equal(trip.totalEstimatedCost, costs);
  assert.deepEqual(refine(trip, request).trip, trip);
});

test("respects a single requested day and reports unavailable meals without a placeholder", () => {
  const original = generate("Plan a 3-day trip to Japan from Newark for 2 adults starting 2027-04-10. Budget $3,000.");
  const { summary, trip } = refine(original, "add a vegan dinner on day 3");
  assert.match(summary, /dinner at named restaurants on Day 3/);
  assert.deepEqual(trip.itinerary.slice(0, 2), original.itinerary.slice(0, 2));
  assert.ok(trip.itinerary[2].activities.some(activity => activity.name === "AIN SOPH. Journey Kyoto"));

  const unavailable = refine(trip, "add breakfast every day");
  assert.match(unavailable.summary, /guest suggestions.*Day 1, Day 2, Day 3/);
  assert.deepEqual(unavailable.trip, trip);
});
