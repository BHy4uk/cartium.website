// Hryvnia equivalents of the dollar prices, at the NBU rate. Shared by the build (prices are in the
// HTML from the first paint) and main.ts (which refreshes them with today's rate in the browser).

export const NBU_USD_URL = 'https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?valcode=USD&json';

// Used only if the NBU service is down at build time. NBU rate for 14.12.2026.
export const UAH_FALLBACK_RATE = 45.2412;

export const uah = (usd: number, rate: number) => `${Math.round(usd * rate).toLocaleString('uk-UA')} грн`;

// The line under a plan's price, for each billing period.
export function billedText(period: 'monthly' | 'yearly', monthly: number, yearly: number, rate: number) {
  return period === 'monthly'
    ? `≈ ${uah(monthly, rate)} на місяць за курсом НБУ`
    : `$${yearly} за рік (≈ ${uah(yearly, rate)}), економія $${monthly * 12 - yearly}`;
}
