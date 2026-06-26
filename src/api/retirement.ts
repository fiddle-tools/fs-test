export interface RetirementInput {
  currentAge: number;
  currentAssets: number;
  annualContribution: number;
  annualExpenses: number;
  expectedAnnualReturn?: number;
  inflationRate?: number;
  withdrawalRate?: number;
  maxAge?: number;
}

export interface RetirementAssumptions {
  expectedAnnualReturn: number;
  inflationRate: number;
  realReturn: number;
  withdrawalRate: number;
  maxAge: number;
}

export interface RetirementResult {
  achievable: boolean;
  retirementAge: number | null;
  yearsToRetirement: number | null;
  targetNestEgg: number;
  projectedAssetsAtRetirement: number;
  assumptions: RetirementAssumptions;
}

interface ApiError {
  error: string;
  field?: string;
}

const ENDPOINT = "/api/retirement-age";

export async function calculateRetirementAge(input: RetirementInput): Promise<RetirementResult> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

  const data: unknown = await res.json().catch(() => null);

  if (!res.ok) {
    const message = (data as ApiError | null)?.error ?? `Request failed (${res.status})`;
    throw new Error(message);
  }

  return data as RetirementResult;
}
