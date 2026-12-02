const assert = require("node:assert/strict");
const { test } = require("node:test");

global.window = global;
require("../js/domain.js");
const { daysBetween, shiftedSeriesStart, remainingOccurrenceCount } = global.MGDomain;

const monthly = (fields = {}) => ({
  id: "s", start_date: "2026-01-31", frequency: "monthly", interval_value: 1,
  end_mode: "after_occurrences", occurrence_count: 6, business_day_adjustment: "none", ...fields,
});

test("daysBetween counts calendar days across month, leap day and year boundaries", () => {
  assert.equal(daysBetween("2026-01-02", "2026-01-10"), 8);
  assert.equal(daysBetween("2026-01-10", "2026-01-02"), -8);
  assert.equal(daysBetween("2028-02-28", "2028-03-01"), 2);
  assert.equal(daysBetween("2027-02-28", "2027-03-01"), 1);
  assert.equal(daysBetween("2026-12-31", "2027-01-01"), 1);
  assert.equal(daysBetween("2026-04-30", "2026-04-30"), 0);
});

test("moving one occurrence of a whole-series edit moves the series start by the same days", () => {
  assert.equal(shiftedSeriesStart("2026-12-02", "2027-01-02", "2027-01-10"), "2026-12-10");
  assert.equal(shiftedSeriesStart("2026-12-02", "2026-12-02", "2026-11-28"), "2026-11-28");
  assert.equal(shiftedSeriesStart("2026-12-31", "2027-02-28", "2027-03-01"), "2027-01-01");
  assert.equal(shiftedSeriesStart("2026-12-02", "2027-01-02", "2027-01-02"), "2026-12-02", "same date keeps the start");
});

test("a fixed-count series split from an occurrence keeps only the occurrences left", () => {
  assert.equal(remainingOccurrenceCount(monthly(), "2026-01-31", 6), 6, "cut on the first occurrence");
  assert.equal(remainingOccurrenceCount(monthly(), "2026-02-28", 6), 5, "28-day February after a day-31 start");
  assert.equal(remainingOccurrenceCount(monthly(), "2026-04-30", 6), 3);
  assert.equal(remainingOccurrenceCount(monthly({ start_date: "2026-11-15" }), "2027-01-15", 3), 1, "across the year");
});

test("the remaining count is at least one even when the person lowers the total", () => {
  assert.equal(remainingOccurrenceCount(monthly(), "2026-04-30", 2), 1);
  assert.equal(remainingOccurrenceCount(monthly(), "2026-04-30", ""), 1);
});
