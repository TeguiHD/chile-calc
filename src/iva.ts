import { assertAmount, assertRate, toPeso } from "./internal";

/** IVA (Impuesto al Valor Agregado), Chile's value-added tax: 19 % (DL 825, art. 14). */
export const IVA_RATE = 0.19;

export interface IvaBreakdown {
    net: number;
    iva: number;
    gross: number;
}

/** Adds IVA to a net amount, rounding the tax to the peso as on a receipt. */
export function addIva(net: number, rate: number = IVA_RATE): IvaBreakdown {
    assertAmount(net, "net");
    assertRate(rate, "rate");
    const n = toPeso(net), iva = toPeso(n * rate);
    return { net: n, iva, gross: n + iva };
}

/** Splits a gross amount into net and IVA. The net is rounded, so net + IVA always equals the gross. */
export function removeIva(gross: number, rate: number = IVA_RATE): IvaBreakdown {
    assertAmount(gross, "gross");
    assertRate(rate, "rate");
    const g = toPeso(gross), net = toPeso(g / (1 + rate));
    return { net, iva: g - net, gross: g };
}
