import { describe, expect, test } from "vitest";
import { HONORARIOS_WITHHOLDING, IVA_RATE, addIva, boletaFromGross, boletaFromNet, honorariosWithholding, removeIva } from "../src/index";

describe("boleta de honorarios", () => {
    test("withholding by year under Law 21.133, settling at 17 % from 2028", () => {
        expect(HONORARIOS_WITHHOLDING).toEqual({ 2025: 0.145, 2026: 0.1525, 2027: 0.16, 2028: 0.17 });
        expect(honorariosWithholding(2026)).toBe(0.1525);
        expect(honorariosWithholding(2031)).toBe(0.17);
        expect(() => honorariosWithholding(2019)).toThrow(RangeError);
    });

    test("from gross: withholding rounded to the peso", () => {
        expect(boletaFromGross(100000, 0.1525)).toEqual({ gross: 100000, withholding: 15250, net: 84750 });
        expect(boletaFromGross(333333, 0.1525)).toEqual({ gross: 333333, withholding: 50833, net: 282500 });
    });

    test("from the net you want to receive: the gross to invoice, exact to the peso", () => {
        for (let net = 1; net < 3_000_000; net += 9_973) {
            const b = boletaFromNet(net, 0.1525);
            expect(b.net, String(net)).toBe(net);
            expect(b.gross - b.withholding).toBe(net);
        }
    });

    test("rejects amounts that are not finite and non-negative, and rates outside [0, 1)", () => {
        expect(() => boletaFromGross(-1, 0.1525)).toThrow(RangeError);
        expect(() => boletaFromGross(Number.NaN, 0.1525)).toThrow(RangeError);
        expect(() => boletaFromNet(1000, 1)).toThrow(RangeError);
    });
});

describe("IVA", () => {
    test("19 % by default; adding rounds the tax to the peso", () => {
        expect(IVA_RATE).toBe(0.19);
        expect(addIva(10000)).toEqual({ net: 10000, iva: 1900, gross: 11900 });
        expect(addIva(47)).toEqual({ net: 47, iva: 9, gross: 56 });
    });

    test("removing rounds the net, so net + IVA always equals the gross you started with", () => {
        expect(removeIva(11900)).toEqual({ net: 10000, iva: 1900, gross: 11900 });
        expect(removeIva(47)).toEqual({ net: 39, iva: 8, gross: 47 });
        for (let g = 1; g < 200_000; g += 997) {
            const r = removeIva(g);
            expect(r.net + r.iva, String(g)).toBe(g);
        }
    });

    test("a custom rate works too", () => {
        expect(addIva(1000, 0.1)).toEqual({ net: 1000, iva: 100, gross: 1100 });
    });
});
