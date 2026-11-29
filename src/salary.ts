import { assertAmount, assertRate, toPeso } from "./internal";

/**
 * Net monthly salary (sueldo líquido) of an employee in Chile, for one regular month without bonuses or overtime.
 *
 * - Taxable pay (imponible): gross up to the taxable cap, in UF.
 * - Pension (AFP): taxable × (10 % + the AFP's commission). The disability insurance (SIS) and the employer
 *   contributions of the 2025 pension reform are paid by the employer and do not touch the net.
 * - Health: 7 % of taxable pay (Fonasa), or the Isapre plan in UF if higher.
 * - Unemployment insurance: the employee's share, on gross up to its own cap (0 % on fixed-term contracts).
 * - Income tax (impuesto único de segunda categoría): monthly brackets in UTM on gross minus pension, health (counted
 *   up to 7 % of the taxable cap) and unemployment insurance (LIR art. 42 No. 1).
 * - Caps convert to pesos with the UF of the last day of the pay month (Superintendencia de Pensiones); if it is not
 *   known yet, pass the current UF.
 * - Non-taxable allowances (meals, transport) are added at the end.
 * Everything is rounded to the peso, as on a payslip.
 */

export interface TaxBracket {
    /** Upper limit in UTM (Infinity for the last bracket). */
    upToUtm: number;
    rate: number;
    deductionUtm: number;
}

export interface SalaryParams {
    /** UF of the day: converts an Isapre plan to pesos. */
    uf: number;
    /** UF for the caps (the last day of the month). Defaults to `uf`. */
    ufForCaps?: number;
    /** UTM of the month. */
    utm: number;
    taxableCapUf: number;
    unemploymentCapUf: number;
    /** Mandatory pension contribution (10 %). */
    pensionRate: number;
    unemploymentRate: { indefinite: number; fixedTerm: number };
    brackets: readonly TaxBracket[];
}

export interface SalaryInput {
    gross: number;
    /** The AFP's commission as a fraction, e.g. 0.0127 for Habitat. See AFP_COMMISSIONS. */
    afpCommission: number;
    health: { type: "fonasa" } | { type: "isapre"; planUf: number };
    contract: "indefinite" | "fixed-term";
    /** Non-taxable allowances, such as meals and transport. */
    nonTaxable?: number;
}

export interface Payslip {
    gross: number;
    taxable: number;
    pension: number;
    health: number;
    unemployment: number;
    taxBase: number;
    incomeTax: number;
    nonTaxable: number;
    net: number;
    /** Rate of the income-tax bracket (0 when exempt). */
    bracketRate: number;
}

export function incomeTax(taxBase: number, p: SalaryParams): { tax: number; rate: number } {
    assertAmount(taxBase, "taxBase");
    const inUtm = taxBase / p.utm;
    const bracket = p.brackets.find((b) => inUtm <= b.upToUtm) ?? p.brackets[p.brackets.length - 1]!;
    return { tax: Math.max(0, toPeso(taxBase * bracket.rate - bracket.deductionUtm * p.utm)), rate: bracket.rate };
}

export function netSalary(input: SalaryInput, p: SalaryParams): Payslip {
    assertAmount(input.gross, "gross");
    assertRate(input.afpCommission, "afpCommission");
    const gross = toPeso(input.gross);
    const ufCaps = p.ufForCaps ?? p.uf, taxableCap = toPeso(p.taxableCapUf * ufCaps);
    const taxable = Math.min(gross, taxableCap);
    const pension = toPeso(taxable * (p.pensionRate + input.afpCommission));
    const legalHealth = toPeso(taxable * 0.07);
    const health = input.health.type === "isapre" ? Math.max(legalHealth, toPeso(input.health.planUf * p.uf)) : legalHealth;
    const unemploymentRate = input.contract === "indefinite" ? p.unemploymentRate.indefinite : p.unemploymentRate.fixedTerm;
    const unemployment = toPeso(Math.min(gross, toPeso(p.unemploymentCapUf * ufCaps)) * unemploymentRate);
    const deductibleHealth = Math.min(health, toPeso(0.07 * taxableCap));
    const taxBase = Math.max(0, gross - pension - deductibleHealth - unemployment);
    const { tax, rate } = incomeTax(taxBase, p);
    const nonTaxable = toPeso(input.nonTaxable ?? 0);
    assertAmount(nonTaxable, "nonTaxable");
    return {
        gross, taxable, pension, health, unemployment, taxBase, incomeTax: tax, nonTaxable,
        net: gross - pension - health - unemployment - tax + nonTaxable, bracketRate: rate,
    };
}

/** The smallest gross whose net reaches `net` (binary search: net grows with gross). */
export function grossForNet(net: number, input: Omit<SalaryInput, "gross">, p: SalaryParams): number {
    assertAmount(net, "net");
    const netOf = (gross: number) => netSalary({ ...input, gross }, p).net;
    let low = 0, high = Math.max(1000, net * 3);
    while (netOf(high) < net) high *= 2;
    while (high - low > 1) {
        const mid = Math.floor((low + high) / 2);
        if (netOf(mid) < net) low = mid; else high = mid;
    }
    return high;
}
