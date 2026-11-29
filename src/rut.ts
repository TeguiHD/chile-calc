/**
 * RUT (Rol Único Tributario), Chile's national ID and tax number: a numeric body plus a check digit computed with
 * modulo 11 (weights 2 to 7 from the right; a result of 11 is "0" and 10 is "K").
 */

export type RutError = "invalid-characters" | "incomplete" | "letter-in-body" | "too-long" | "wrong-check-digit";

export interface RutResult {
    valid: boolean;
    /** Body without leading zeros. */
    body?: string;
    checkDigit?: string;
    /** The check digit the body should have, when the given one is wrong. */
    expected?: string;
    error?: RutError;
}

/** People's and companies' RUTs have at most 9 digits in the body (today they are below 100 million). */
const MAX_BODY_DIGITS = 9;

/** Keeps digits and K, uppercased: "12.345.678-k" → "12345678K". */
export function cleanRut(input: string): string {
    return input.toUpperCase().replace(/[^0-9K]/g, "");
}

/** The check digit for a body: "12345678" → "5". */
export function rutCheckDigit(body: string | number): string {
    const digits = String(body).replace(/\D/g, "");
    let sum = 0, weight = 2;
    for (let i = digits.length - 1; i >= 0; i--) {
        sum += Number(digits[i]) * weight;
        weight = weight === 7 ? 2 : weight + 1;
    }
    const rest = 11 - (sum % 11);
    return rest === 11 ? "0" : rest === 10 ? "K" : String(rest);
}

/** Validates what people type: with or without dots, hyphen or spaces, and a lowercase k. */
export function validateRut(input: string): RutResult {
    // Any letter other than K is an error, not something to drop silently: "12.345.678-X" is not a RUT.
    if (/[^0-9kK.\-\s]/.test(input)) return { valid: false, error: "invalid-characters" };
    const clean = cleanRut(input);
    if (clean.length < 2) return { valid: false, error: "incomplete" };
    const body = clean.slice(0, -1).replace(/^0+/, ""), checkDigit = clean.slice(-1);
    if (!body || !/^\d+$/.test(body)) return { valid: false, error: "letter-in-body" };
    if (body.length > MAX_BODY_DIGITS) return { valid: false, error: "too-long" };
    const expected = rutCheckDigit(body);
    if (checkDigit !== expected) return { valid: false, body, checkDigit, expected, error: "wrong-check-digit" };
    return { valid: true, body, checkDigit };
}

export function isValidRut(input: string): boolean {
    return validateRut(input).valid;
}

const withDots = (body: string) => body.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** "123456785" → "12.345.678-5" (or "12345678-5" with `dots: false`). Returns the cleaned input if it is too short. */
export function formatRut(input: string, options: { dots?: boolean } = {}): string {
    const clean = cleanRut(input);
    if (clean.length < 2) return clean;
    const body = clean.slice(0, -1).replace(/^0+/, "") || "0";
    return `${options.dots === false ? body : withDots(body)}-${clean.slice(-1)}`;
}

/** A random valid RUT between 1.000.000 and 29.999.999 (the range of people's RUTs), for testing forms. */
export function generateRut(random: () => number = secureRandom): string {
    const body = String(1_000_000 + Math.floor(random() * 29_000_000));
    return `${withDots(body)}-${rutCheckDigit(body)}`;
}

function secureRandom(): number {
    const c = (globalThis as { crypto?: Crypto }).crypto;
    if (c?.getRandomValues) return c.getRandomValues(new Uint32Array(1))[0]! / 2 ** 32;
    return Math.random();
}
