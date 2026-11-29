import type { SalaryParams, TaxBracket } from "./salary";

/**
 * Chilean payroll rules in force from 2026-02-01, checked against primary sources on 2026-11-22.
 * Review every year: caps change in February, the honorarios withholding in January, and AFP commissions whenever an
 * AFP changes them. UF and UTM change daily and monthly, so they are not here: pass them to `salaryParams`.
 */
export const SALARY_RULES = Object.freeze({
    validFrom: "2026-02-01",
    /** 90 UF for pension and health (Superintendencia de Pensiones, Res. 237/2026). */
    taxableCapUf: 90,
    /** 135.2 UF for unemployment insurance (Res. 236/2026). */
    unemploymentCapUf: 135.2,
    /** DL 3.500, art. 17. */
    pensionRate: 0.1,
    /** Law 19.728, art. 5: 0.6 % on indefinite contracts; the employer pays it all on fixed-term ones. */
    unemploymentRate: Object.freeze({ indefinite: 0.006, fixedTerm: 0 }),
    /** Monthly income-tax brackets in UTM, LIR art. 43 No. 1. */
    brackets: Object.freeze<TaxBracket[]>([
        { upToUtm: 13.5, rate: 0, deductionUtm: 0 },
        { upToUtm: 30, rate: 0.04, deductionUtm: 0.54 },
        { upToUtm: 50, rate: 0.08, deductionUtm: 1.74 },
        { upToUtm: 70, rate: 0.135, deductionUtm: 4.49 },
        { upToUtm: 90, rate: 0.23, deductionUtm: 11.14 },
        { upToUtm: 120, rate: 0.304, deductionUtm: 17.8 },
        { upToUtm: 310, rate: 0.35, deductionUtm: 23.32 },
        { upToUtm: Infinity, rate: 0.4, deductionUtm: 38.82 },
    ]),
    sources: Object.freeze([
        "Superintendencia de Pensiones: caps of 90 UF and 135.2 UF from 2026-02-01 (Res. 237 and 236/2026)",
        "SII: monthly income-tax table, Ley sobre Impuesto a la Renta art. 43 No. 1",
        "Law 19.728: unemployment insurance, employee share",
        "DL 3.500 art. 17: 10 % mandatory pension contribution",
    ]),
});

/** AFP commissions on taxable pay, as published by the Superintendencia de Pensiones for November 2026. */
export const AFP_COMMISSIONS = Object.freeze({
    capital: 0.0144,
    cuprum: 0.0144,
    habitat: 0.0127,
    modelo: 0.0058,
    planvital: 0.0116,
    provida: 0.0145,
    uno: 0.0046,
});

/** The current rules plus the day's UF and the month's UTM (and, if known, the UF of the month's last day). */
export function salaryParams(values: { uf: number; utm: number; ufForCaps?: number }): SalaryParams {
    const { validFrom: _v, sources: _s, ...rules } = SALARY_RULES;
    return { ...rules, ...values };
}
