import { useState } from "react";
import type { FormEvent } from "react";
import { calculateRetirementAge } from "./api/retirement";
import type { RetirementInput, RetirementResult } from "./api/retirement";

interface FieldDef {
  name: keyof RetirementInput;
  label: string;
  required: boolean;
  placeholder?: string;
}

const FIELDS: FieldDef[] = [
  { name: "currentAge", label: "Current age", required: true },
  { name: "currentAssets", label: "Current assets", required: true },
  { name: "annualContribution", label: "Annual contribution", required: true },
  { name: "annualExpenses", label: "Annual expenses in retirement", required: true },
  { name: "expectedAnnualReturn", label: "Expected annual return (e.g. 0.05)", required: false, placeholder: "0.05" },
  { name: "inflationRate", label: "Inflation rate (e.g. 0.025)", required: false, placeholder: "0" },
  { name: "withdrawalRate", label: "Withdrawal rate (e.g. 0.04)", required: false, placeholder: "0.04" },
  { name: "maxAge", label: "Max age", required: false, placeholder: "100" },
];

type FormState = Record<keyof RetirementInput, string>;

const EMPTY_FORM: FormState = {
  currentAge: "",
  currentAssets: "",
  annualContribution: "",
  annualExpenses: "",
  expectedAnnualReturn: "",
  inflationRate: "",
  withdrawalRate: "",
  maxAge: "",
};

function toInput(form: FormState): RetirementInput {
  const input: Record<string, number> = {};
  for (const field of FIELDS) {
    const value = form[field.name].trim();
    if (value !== "") {
      input[field.name] = Number(value);
    }
  }
  return input as unknown as RetirementInput;
}

export function App() {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [result, setResult] = useState<RetirementResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(name: keyof RetirementInput, value: string) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await calculateRetirementAge(toInput(form));
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Retirement Age Calculator</h1>

      <form onSubmit={onSubmit}>
        {FIELDS.map((field) => (
          <div key={field.name}>
            <label htmlFor={field.name}>
              {field.label}
              {field.required ? " *" : ""}
            </label>
            <br />
            <input
              id={field.name}
              type="number"
              step="any"
              required={field.required}
              placeholder={field.placeholder}
              value={form[field.name]}
              onChange={(e) => update(field.name, e.target.value)}
            />
          </div>
        ))}
        <br />
        <button type="submit" disabled={loading}>
          {loading ? "Calculating..." : "Calculate"}
        </button>
      </form>

      {error && (
        <p role="alert">
          <strong>Error:</strong> {error}
        </p>
      )}

      {result && (
        <section aria-live="polite">
          <h2>Result</h2>
          {result.achievable ? (
            <ul>
              <li>Retirement age: {result.retirementAge}</li>
              <li>Years to retirement: {result.yearsToRetirement}</li>
              <li>Target nest egg: {result.targetNestEgg}</li>
              <li>Projected assets at retirement: {result.projectedAssetsAtRetirement}</li>
            </ul>
          ) : (
            <p>Not achievable before age {result.assumptions.maxAge} with these inputs.</p>
          )}
          <h3>Assumptions used</h3>
          <pre>{JSON.stringify(result.assumptions, null, 2)}</pre>
        </section>
      )}
    </main>
  );
}
