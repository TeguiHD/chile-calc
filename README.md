# chile-calc

Chilean payroll and tax math for JavaScript: RUT validation, net salary (*sueldo líquido*), monthly income tax, freelance invoices (*boletas de honorarios*) and IVA. No dependencies, fully typed, rounded to the peso the way Chilean documents are, and every legal parameter says where it comes from.

It is the code behind the calculators on [nicoholas.dev](https://nicoholas.dev/herramientas), extracted so other projects can use it.

```bash
npm install chile-calc
```

## RUT

The RUT (*Rol Único Tributario*) is Chile's national ID and tax number.

```js
import { validateRut, formatRut, isValidRut, generateRut } from "chile-calc";

validateRut("12.345.678-5");   // { valid: true, body: "12345678", checkDigit: "5" }
validateRut("12.345.678-9");   // { valid: false, body: "12345678", checkDigit: "9", expected: "5", error: "wrong-check-digit" }
formatRut("123456785");        // "12.345.678-5"
isValidRut(" 6-k ");           // true
generateRut();                 // a random valid RUT, for testing forms
```

It accepts what people actually type (dots or not, hyphen or not, spaces, lowercase `k`) and rejects other letters instead of dropping them silently. Errors are codes, so you can show your own messages: `invalid-characters`, `incomplete`, `letter-in-body`, `too-long`, `wrong-check-digit`.

## Net salary

```js
import { netSalary, grossForNet, salaryParams, AFP_COMMISSIONS } from "chile-calc";

const params = salaryParams({ uf: 41384.81, utm: 72440 }); // today's UF, this month's UTM

const payslip = netSalary({
  gross: 1_500_000,
  afpCommission: AFP_COMMISSIONS.habitat,
  health: { type: "fonasa" },        // or { type: "isapre", planUf: 4.2 }
  contract: "indefinite",            // or "fixed-term"
  nonTaxable: 0,                     // meals and transport allowances
}, params);

payslip.net;        // 1207390
payslip.incomeTax;  // 9560

grossForNet(1_000_000, { afpCommission: AFP_COMMISSIONS.modelo, health: { type: "fonasa" }, contract: "indefinite" }, params);
// the smallest gross that pays at least 1,000,000 net
```

What it covers: pension (10 % plus the AFP's commission), health (7 % for Fonasa, or the Isapre plan if higher), the employee's unemployment insurance, and the monthly income tax (*impuesto único de segunda categoría*), with the taxable caps in UF. It does not cover bonuses (*gratificación*), overtime or voluntary savings (APV).

UF and UTM are Chile's inflation-indexed units. They change every day and every month, so you pass them in; the [Banco Central](https://si3.bcentral.cl/indicadoressiete/secure/indicadoresdiarios.aspx) and the [SII](https://www.sii.cl/valores_y_fechas/) publish them. For the caps, the rule is the UF of the last day of the pay month: pass it as `ufForCaps` when you know it.

## Boleta de honorarios

```js
import { boletaFromGross, boletaFromNet, honorariosWithholding } from "chile-calc";

const rate = honorariosWithholding(2026);   // 0.1525
boletaFromGross(100_000, rate);             // { gross: 100000, withholding: 15250, net: 84750 }
boletaFromNet(500_000, rate);               // the gross to invoice to receive exactly 500,000
```

The withholding rises every year under Law 21.133: 14.5 % in 2025, 15.25 % in 2026, 16 % in 2027 and 17 % from 2028.

## IVA

```js
import { addIva, removeIva } from "chile-calc";

addIva(10_000);     // { net: 10000, iva: 1900, gross: 11900 }
removeIva(47);      // { net: 39, iva: 8, gross: 47 }
```

`removeIva` rounds the net, so net plus IVA always adds up to the gross you started with.

## Where the numbers come from

| Parameter | Value | Source |
| --- | --- | --- |
| Taxable cap (pension and health) | 90 UF from 2026-02-01 | Superintendencia de Pensiones, Res. 237/2026 |
| Unemployment insurance cap | 135.2 UF from 2026-02-01 | Superintendencia de Pensiones, Res. 236/2026 |
| Unemployment insurance, employee | 0.6 % indefinite, 0 % fixed-term | Law 19.728, art. 5 |
| Pension contribution | 10 % | DL 3.500, art. 17 |
| Income-tax brackets | 8 brackets in UTM | Ley sobre Impuesto a la Renta, art. 43 No. 1 |
| AFP commissions | as of November 2026 | Superintendencia de Pensiones |
| Honorarios withholding | 14.5 % to 17 % (2025–2028) | Law 21.133 and the SII |
| IVA | 19 % | DL 825, art. 14 |

`SALARY_RULES.validFrom` and `SALARY_RULES.sources` expose the same information at runtime. These values change: caps every February, the withholding every January, and AFP commissions whenever an AFP changes them. Releases follow semver, and a rule change is a minor release with its date in the [changelog](CHANGELOG.md).

This library does the arithmetic the law describes. It is not tax advice.

## Development

```bash
npm install
npm test          # vitest
npm run typecheck
npm run build     # ESM + CommonJS + type declarations in dist/
```

## License

MIT, by [Nicoholas Lopetegui](https://nicoholas.dev).
