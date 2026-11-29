/** Rounds to the whole peso. `toPrecision(15)` first removes float noise such as 15249.999999999998. */
export const toPeso = (n: number): number => Math.round(Number(n.toPrecision(15)));

export function assertAmount(value: number, name: string): void {
    if (!Number.isFinite(value) || value < 0) throw new RangeError(`${name} must be a finite, non-negative number (got ${value})`);
}

export function assertRate(value: number, name: string): void {
    if (!Number.isFinite(value) || value < 0 || value >= 1) throw new RangeError(`${name} must be in [0, 1) (got ${value})`);
}
