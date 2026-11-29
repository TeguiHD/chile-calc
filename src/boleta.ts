import { assertAmount, assertRate, toPeso } from "./internal";

/**
 * Boleta de honorarios: the invoice a freelancer issues in Chile. The client withholds a share of the gross and pays
 * it to the SII (the tax service); the freelancer receives the rest. Computed to the peso: withholding = gross × rate,
 * rounded (the SII does not publish a rounding rule).
 */
export interface Boleta {
    gross: number;
    withholding: number;
    net: number;
}

/**
 * Withholding rate by year. Law 21.133, fifth transitory article (gradual rise to the 17 % of LIR art. 74 No. 2);
 * 15.25 % for 2026 confirmed by the SII on 2025-12-26.
 */
export const HONORARIOS_WITHHOLDING: Readonly<Record<number, number>> = Object.freeze({ 2025: 0.145, 2026: 0.1525, 2027: 0.16, 2028: 0.17 });

/** The rate for a year; 17 % from 2028 on. Years before 2025 are not covered. */
export function honorariosWithholding(year: number): number {
    if (!Number.isInteger(year) || year < 2025) throw new RangeError(`only years from 2025 are covered (got ${year})`);
    return HONORARIOS_WITHHOLDING[Math.min(year, 2028)]!;
}

export function boletaFromGross(gross: number, rate: number): Boleta {
    assertAmount(gross, "gross");
    assertRate(rate, "rate");
    const g = toPeso(gross), withholding = toPeso(g * rate);
    return { gross: g, withholding, net: g - withholding };
}

/** The gross to invoice so that you receive exactly `net`, adjusting the rounding to the peso. */
export function boletaFromNet(net: number, rate: number): Boleta {
    assertAmount(net, "net");
    assertRate(rate, "rate");
    const target = toPeso(net);
    let gross = toPeso(target / (1 - rate));
    for (let i = 0; i < 4; i++) {
        const b = boletaFromGross(gross, rate);
        if (b.net === target) return b;
        gross += b.net < target ? 1 : -1;
    }
    return boletaFromGross(gross, rate);
}
