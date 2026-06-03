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
