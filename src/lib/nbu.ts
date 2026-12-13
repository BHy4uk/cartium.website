// Today's NBU dollar rate, fetched once per build. Falls back to a fixed rate so a build never fails
// because the NBU service is slow; the browser refreshes the figures anyway (main.ts, uahLive).
import { NBU_USD_URL, UAH_FALLBACK_RATE } from './uah';

let pending: Promise<number> | undefined;

export function nbuRate(): Promise<number> {
  pending ??= fetch(NBU_USD_URL, { signal: AbortSignal.timeout(5000) })
    .then((r) => r.json())
    .then((d) => {
      const rate = Number(d?.[0]?.rate);
      return rate > 0 ? rate : UAH_FALLBACK_RATE;
    })
    .catch(() => UAH_FALLBACK_RATE);
  return pending;
}
