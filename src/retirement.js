"use strict";

/**
 * Retirement model
 * ----------------
 * A person can retire once their invested assets can fund their desired annual
 * spending indefinitely at a "safe withdrawal rate" (SWR). The target nest egg
 * is therefore: annualExpenses / withdrawalRate  (e.g. 4% SWR => 25x expenses).
 *
 * Starting from current assets, we grow the portfolio year by year at the real
 * (inflation-adjusted) rate of return and add the annual contribution, until the
 * portfolio reaches the target or we hit a hard age ceiling.
 */

const DEFAULTS = Object.freeze({
  expectedAnnualReturn: 0.05, // nominal, before inflation
  inflationRate: 0.0,
  withdrawalRate: 0.04, // 4% rule
  maxAge: 100,
});

const FIELDS = Object.freeze({
  required: ["currentAge", "currentAssets", "annualContribution", "annualExpenses"],
  optional: ["expectedAnnualReturn", "inflationRate", "withdrawalRate", "maxAge"],
});

class ValidationError extends Error {
  constructor(message, field) {
    super(message);
    this.name = "ValidationError";
    this.field = field;
  }
}

function isFiniteNumber(value) {
  return typeof value === "number" && Number.isFinite(value);
}

function validateInput(raw) {
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ValidationError("Request body must be a JSON object", "body");
  }

  for (const field of FIELDS.required) {
    if (!(field in raw)) {
      throw new ValidationError(`Missing required field: ${field}`, field);
    }
  }

  const input = { ...DEFAULTS };
  for (const field of [...FIELDS.required, ...FIELDS.optional]) {
    if (field in raw) {
      if (!isFiniteNumber(raw[field])) {
        throw new ValidationError(`Field "${field}" must be a finite number`, field);
      }
      input[field] = raw[field];
    }
  }

  if (input.currentAge < 0 || input.currentAge > input.maxAge) {
    throw new ValidationError(`currentAge must be between 0 and maxAge (${input.maxAge})`, "currentAge");
  }
  if (input.currentAssets < 0) {
    throw new ValidationError("currentAssets must be >= 0", "currentAssets");
  }
  if (input.annualContribution < 0) {
    throw new ValidationError("annualContribution must be >= 0", "annualContribution");
  }
  if (input.annualExpenses <= 0) {
    throw new ValidationError("annualExpenses must be > 0", "annualExpenses");
  }
  if (input.withdrawalRate <= 0 || input.withdrawalRate >= 1) {
    throw new ValidationError("withdrawalRate must be between 0 and 1 (exclusive)", "withdrawalRate");
  }

  return input;
}

/**
 * @param {object} raw - request payload
 * @returns {object} calculation result
 */
function calculateRetirement(raw) {
  const input = validateInput(raw);

  const realReturn = (1 + input.expectedAnnualReturn) / (1 + input.inflationRate) - 1;
  const targetNestEgg = input.annualExpenses / input.withdrawalRate;

  let assets = input.currentAssets;
  let age = input.currentAge;

  // Already there.
  if (assets >= targetNestEgg) {
    return buildResult({ input, realReturn, targetNestEgg, retirementAge: age, finalAssets: assets, achievable: true, yearsToRetirement: 0 });
  }

  while (age < input.maxAge) {
    assets = assets * (1 + realReturn) + input.annualContribution;
    age += 1;
    if (assets >= targetNestEgg) {
      return buildResult({
        input,
        realReturn,
        targetNestEgg,
        retirementAge: age,
        finalAssets: assets,
        achievable: true,
        yearsToRetirement: age - input.currentAge,
      });
    }
  }

  // Not reachable by maxAge.
  return buildResult({
    input,
    realReturn,
    targetNestEgg,
    retirementAge: null,
    finalAssets: assets,
    achievable: false,
    yearsToRetirement: null,
  });
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function buildResult({ input, realReturn, targetNestEgg, retirementAge, finalAssets, achievable, yearsToRetirement }) {
  return {
    achievable,
    retirementAge,
    yearsToRetirement,
    targetNestEgg: round2(targetNestEgg),
    projectedAssetsAtRetirement: round2(finalAssets),
    assumptions: {
      expectedAnnualReturn: input.expectedAnnualReturn,
      inflationRate: input.inflationRate,
      realReturn: round2(realReturn * 10000) / 10000,
      withdrawalRate: input.withdrawalRate,
      maxAge: input.maxAge,
    },
  };
}

module.exports = { calculateRetirement, validateInput, ValidationError, DEFAULTS, FIELDS };
