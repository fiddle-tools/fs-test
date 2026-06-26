"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { calculateRetirement, validateInput, ValidationError } = require("../src/retirement");

const base = {
  currentAge: 30,
  currentAssets: 50000,
  annualContribution: 20000,
  annualExpenses: 40000,
};

test("returns retirement age now when assets already exceed target", () => {
  const result = calculateRetirement({ ...base, currentAssets: 2000000 });
  assert.equal(result.achievable, true);
  assert.equal(result.retirementAge, 30);
  assert.equal(result.yearsToRetirement, 0);
});

test("target nest egg follows the withdrawal rate (25x at 4%)", () => {
  const result = calculateRetirement(base);
  assert.equal(result.targetNestEgg, 1000000); // 40000 / 0.04
});

test("projects a future retirement age and reaches the target", () => {
  const result = calculateRetirement(base);
  assert.equal(result.achievable, true);
  assert.ok(result.retirementAge > 30);
  assert.ok(result.projectedAssetsAtRetirement >= result.targetNestEgg);
  assert.equal(result.yearsToRetirement, result.retirementAge - 30);
});

test("reports not achievable when contributions cannot reach target by maxAge", () => {
  const result = calculateRetirement({
    currentAge: 60,
    currentAssets: 1000,
    annualContribution: 100,
    annualExpenses: 200000,
    maxAge: 65,
  });
  assert.equal(result.achievable, false);
  assert.equal(result.retirementAge, null);
  assert.equal(result.yearsToRetirement, null);
});

test("rejects missing required fields", () => {
  assert.throws(() => validateInput({ currentAge: 30 }), ValidationError);
});

test("rejects non-numeric fields", () => {
  assert.throws(() => validateInput({ ...base, currentAssets: "lots" }), ValidationError);
});

test("rejects out-of-range withdrawal rate", () => {
  assert.throws(() => validateInput({ ...base, withdrawalRate: 1.5 }), ValidationError);
});

test("applies inflation to produce a lower real return", () => {
  const result = calculateRetirement({ ...base, expectedAnnualReturn: 0.07, inflationRate: 0.03 });
  assert.ok(result.assumptions.realReturn < 0.07);
});
