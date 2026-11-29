import { describe, expect, test } from "vitest";
import { cleanRut, formatRut, generateRut, isValidRut, rutCheckDigit, validateRut } from "../src/index";

describe("rutCheckDigit", () => {
    test("modulo 11 with weights 2..7 from the right; 10 is K and 11 is 0", () => {
        expect(rutCheckDigit("12345678")).toBe("5");
        expect(rutCheckDigit(7654321)).toBe("6");
        expect(rutCheckDigit("6")).toBe("K");
        const withZero = Array.from({ length: 200 }, (_, i) => String(1_000_000 + i)).find((b) => rutCheckDigit(b) === "0");
        expect(withZero).toBeDefined();
    });
});

describe("validateRut", () => {
    test("accepts what people type: dots or not, hyphen or not, spaces, lowercase k", () => {
        for (const ok of ["12.345.678-5", "12345678-5", "123456785", " 12 345 678 - 5 ", "6-k", "6-K", "00012.345.678-5"]) {
            expect(validateRut(ok), ok).toEqual(expect.objectContaining({ valid: true }));
        }
        expect(validateRut("12.345.678-5")).toEqual({ valid: true, body: "12345678", checkDigit: "5" });
    });

    test("a wrong check digit says which one it should be", () => {
        expect(validateRut("12.345.678-9")).toEqual({ valid: false, body: "12345678", checkDigit: "9", expected: "5", error: "wrong-check-digit" });
    });

    test("every rejection carries a machine-readable error code", () => {
        expect(validateRut("12.345.678-X").error).toBe("invalid-characters");
        expect(validateRut("abc").error).toBe("invalid-characters");
        expect(validateRut("").error).toBe("incomplete");
        expect(validateRut("1-").error).toBe("incomplete");
        expect(validateRut("1234K5678-5").error).toBe("letter-in-body");
        expect(validateRut("1234567890123-1").error).toBe("too-long");
    });

    test("isValidRut is the boolean shortcut", () => {
        expect(isValidRut("12.345.678-5")).toBe(true);
        expect(isValidRut("12.345.678-4")).toBe(false);
    });
});

describe("cleanRut and formatRut", () => {
    test("clean keeps digits and an uppercase K", () => {
        expect(cleanRut(" 12.345.678-k ")).toBe("12345678K");
    });
    test("format adds dots and a hyphen, and can skip the dots", () => {
        expect(formatRut("123456785")).toBe("12.345.678-5");
        expect(formatRut("6k")).toBe("6-K");
        expect(formatRut("0007654321-6")).toBe("7.654.321-6");
        expect(formatRut("12.345.678-5", { dots: false })).toBe("12345678-5");
    });
});

describe("generateRut", () => {
    test("generates valid, varied RUTs in the range used by people", () => {
        const many = new Set(Array.from({ length: 60 }, () => generateRut()));
        expect(many.size).toBeGreaterThan(50);
        for (const r of many) {
            expect(isValidRut(r), r).toBe(true);
            const body = Number(cleanRut(r).slice(0, -1));
            expect(body).toBeGreaterThanOrEqual(1_000_000);
            expect(body).toBeLessThan(30_000_000);
        }
    });
    test("a custom random source makes it deterministic", () => {
        expect(generateRut(() => 0)).toBe("1.000.000-9");
    });
});
