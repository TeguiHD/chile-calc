import { describe, expect, test } from "vitest";
import { AFP_COMMISSIONS, SALARY_RULES, grossForNet, incomeTax, netSalary, salaryParams, type SalaryParams } from "../src/index";

// Round numbers so every case can be checked by hand. The current values live in SALARY_RULES.
const P: SalaryParams = {
    uf: 40000, utm: 70000, taxableCapUf: 90, unemploymentCapUf: 135, pensionRate: 0.1,
    unemploymentRate: { indefinite: 0.006, fixedTerm: 0 },
    brackets: SALARY_RULES.brackets,
};
const base = { afpCommission: 0.0145, health: { type: "fonasa" as const }, contract: "indefinite" as const };

describe("netSalary", () => {
    test("a low salary pays no income tax: only pension, health and unemployment insurance", () => {
        const r = netSalary({ ...base, gross: 800000 }, P);
        expect([r.pension, r.health, r.unemployment, r.incomeTax]).toEqual([91600, 56000, 4800, 0]);
        expect(r.net).toBe(800000 - 91600 - 56000 - 4800);
    });

    test("income tax applies the bracket to the base after contributions", () => {
        const r = netSalary({ ...base, gross: 2000000 }, P);
        const taxBase = 2000000 - 229000 - 140000 - 12000; // 23.13 UTM, 4 % bracket
        expect(r.taxBase).toBe(taxBase);
        expect(r.incomeTax).toBe(Math.round(taxBase * 0.04 - 0.54 * 70000));
        expect(r.bracketRate).toBe(0.04);
    });

    test("above the cap, pension and health use the cap but income tax uses the whole salary", () => {
        const r = netSalary({ ...base, afpCommission: 0.01, contract: "fixed-term", gross: 5000000 }, P);
        const cap = 90 * 40000;
        expect(r.taxable).toBe(cap);
        expect(r.pension).toBe(Math.round(cap * 0.11));
        expect(r.health).toBe(Math.round(cap * 0.07));
        expect(r.unemployment).toBe(0); // fixed-term: the employer pays it
        expect(r.taxBase).toBe(5000000 - r.pension - r.health);
    });

    test("Isapre: the plan is deducted when above 7 %, and tax deducts health only up to 7 % of the cap", () => {
        const r = netSalary({ ...base, afpCommission: 0.01, health: { type: "isapre", planUf: 4 }, gross: 1500000 }, P);
        expect(r.health).toBe(160000);
        expect(r.taxBase).toBe(1500000 - r.pension - 160000 - r.unemployment);
        const pricey = netSalary({ ...base, afpCommission: 0.01, health: { type: "isapre", planUf: 8 }, gross: 5000000 }, P);
        expect(pricey.health).toBe(320000);
        expect(pricey.taxBase).toBe(5000000 - pricey.pension - Math.round(0.07 * 90 * 40000) - pricey.unemployment);
    });

    test("caps convert with the UF of the last day of the month when given", () => {
        expect(netSalary({ ...base, afpCommission: 0.01, gross: 5000000 }, { ...P, ufForCaps: 41000 }).taxable).toBe(90 * 41000);
    });

    test("non-taxable allowances (meals, transport) are added at the end", () => {
        const without = netSalary({ ...base, gross: 1200000 }, P);
        const withAllowance = netSalary({ ...base, gross: 1200000, nonTaxable: 80000 }, P);
        expect(withAllowance.net - without.net).toBe(80000);
    });

    test("verified case with the 2026 rules: CLP 1,500,000 gross, Habitat, Fonasa, indefinite → 1,207,390 net", () => {
        const p = salaryParams({ uf: 41384.81, utm: 72440 });
        const r = netSalary({ gross: 1500000, afpCommission: AFP_COMMISSIONS.habitat, health: { type: "fonasa" }, contract: "indefinite" }, p);
        expect([r.pension, r.health, r.unemployment, r.incomeTax, r.net]).toEqual([169050, 105000, 9000, 9560, 1207390]);
    });

    test("rejects a negative or non-finite gross", () => {
        expect(() => netSalary({ ...base, gross: -1 }, P)).toThrow(RangeError);
        expect(() => netSalary({ ...base, gross: Number.POSITIVE_INFINITY }, P)).toThrow(RangeError);
    });
});

describe("incomeTax", () => {
    test("exempt up to 13.5 UTM, then by bracket", () => {
        expect(incomeTax(13.5 * 70000, P)).toEqual({ tax: 0, rate: 0 });
        expect(incomeTax(400 * 70000, P).rate).toBe(0.4);
    });
});

describe("grossForNet", () => {
    test("round trip to the peso across the brackets", () => {
        for (const target of [600000, 1000000, 2500000, 6000000, 12000000]) {
            const gross = grossForNet(target, base, P);
            const net = netSalary({ ...base, gross }, P).net;
            expect(Math.abs(net - target), String(target)).toBeLessThanOrEqual(1);
            expect(netSalary({ ...base, gross: gross - 1 }, P).net).toBeLessThan(target);
        }
    });
});

describe("rules and sources", () => {
    test("every legal parameter says when it applies and where it comes from", () => {
        expect(SALARY_RULES.validFrom).toBe("2026-02-01");
        expect(SALARY_RULES.sources.length).toBeGreaterThan(2);
        expect(Object.keys(AFP_COMMISSIONS).sort()).toEqual(["capital", "cuprum", "habitat", "modelo", "planvital", "provida", "uno"]);
    });
});
