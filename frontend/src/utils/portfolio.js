export function isIndianSymbol(symbol) {
  return symbol.includes(".");
}

export function filterByRegion(holdings, region) {
  return holdings.filter((item) =>
    region === "India" ? isIndianSymbol(item.symbol) : !isIndianSymbol(item.symbol)
  );
}

export function effectivePrice(item) {
  const live = Number(item.current_price);
  if (!Number.isNaN(live) && live > 0) return live;
  const avg = Number(item.average_price);
  if (!Number.isNaN(avg) && avg > 0) return avg;
  return 0;
}

/** Per-holding: total cost, market value, and total return on the position */
export function holdingStats(item) {
  const price = effectivePrice(item);
  const totalCost = item.quantity * item.average_price;
  const totalValue = item.quantity * price;
  const profitLoss = totalValue - totalCost;
  const profitLossPercent = totalCost > 0 ? (profitLoss / totalCost) * 100 : 0;
  return { price, totalCost, totalValue, profitLoss, profitLossPercent };
}

export function regionPortfolioValue(holdings) {
  return holdings.reduce((sum, item) => sum + holdingStats(item).totalValue, 0);
}

/** Total account P/L: cash + holdings vs starting balance */
export function totalAccountStats(walletBalance, holdings, initialBalance) {
  const portfolioValue = regionPortfolioValue(holdings);
  const profitLoss = (walletBalance + portfolioValue) - initialBalance;
  const profitLossPercent =
    initialBalance > 0 ? (profitLoss / initialBalance) * 100 : 0;
  return { portfolioValue, profitLoss, profitLossPercent };
}

export function currencyForRegion(region) {
  return region === "India" ? "₹" : "$";
}

export function currencyForSymbol(symbol) {
  return symbol && symbol.includes(".") ? "₹" : "$";
}

export function fmtMoney(value, sign = "$") {
  const n = Number(value || 0);
  const s = Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${n < 0 ? "-" : ""}${sign}${s}`;
}

export function fmtPct(value, digits = 2) {
  const n = Number(value || 0);
  return `${n >= 0 ? "+" : ""}${n.toFixed(digits)}%`;
}

/** Rough market-hours check (ignores exchange holidays). */
export function marketStatus(region) {
  const now = new Date();
  const tz = region === "India" ? "Asia/Kolkata" : "America/New_York";
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, weekday: "short", hour: "numeric", minute: "numeric", hour12: false,
  }).formatToParts(now);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  const day = get("weekday");
  const mins = Number(get("hour")) * 60 + Number(get("minute"));
  const [open, close] = region === "India" ? [9 * 60 + 15, 15 * 60 + 30] : [9 * 60 + 30, 16 * 60];
  const isOpen = !["Sat", "Sun"].includes(day) && mins >= open && mins < close;
  return { isOpen, label: `${region === "India" ? "NSE" : "NYSE"} ${isOpen ? "Open" : "Closed"}` };
}
