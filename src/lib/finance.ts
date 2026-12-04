/** Compound interest with optional monthly contributions (pure, unit-tested). */

export interface CompoundInput {
  principal: number;
  annualRatePct: number;
  years: number;
  compoundsPerYear: number;
  monthlyContribution: number;
}

export interface YearRow { year: number; balance: number; contributed: number; interest: number }

export function compoundInterest(i: CompoundInput): { finalBalance: number; totalContributed: number; totalInterest: number; rows: YearRow[] } {
  const r = i.annualRatePct / 100;
  // effective monthly rate from nominal annual rate compounded n times per year
  const monthlyRate = Math.pow(1 + r / i.compoundsPerYear, i.compoundsPerYear / 12) - 1;
  let balance = i.principal;
  let contributed = i.principal;
  const rows: YearRow[] = [];
  const months = Math.round(i.years * 12);
  for (let m = 1; m <= months; m++) {
    balance = balance * (1 + monthlyRate) + i.monthlyContribution;
    contributed += i.monthlyContribution;
    if (m % 12 === 0 || m === months) {
      rows.push({ year: Math.ceil(m / 12), balance, contributed, interest: balance - contributed });
    }
  }
  return { finalBalance: balance, totalContributed: contributed, totalInterest: balance - contributed, rows };
}
