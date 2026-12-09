// Technical indicators on [{time, open, high, low, close, volume}] bars.

export function sma(bars, period) {
  const out = [];
  let sum = 0;
  for (let i = 0; i < bars.length; i++) {
    sum += bars[i].close;
    if (i >= period) sum -= bars[i - period].close;
    if (i >= period - 1) out.push({ time: bars[i].time, value: sum / period });
  }
  return out;
}

function emaValues(values, period) {
  const k = 2 / (period + 1);
  const out = new Array(values.length).fill(null);
  if (values.length < period) return out;
  let prev = values.slice(0, period).reduce((a, b) => a + b, 0) / period;
  out[period - 1] = prev;
  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

export function ema(bars, period) {
  const vals = emaValues(bars.map((b) => b.close), period);
  return bars.map((b, i) => ({ time: b.time, value: vals[i] })).filter((p) => p.value != null);
}

/** Wilder's RSI */
export function rsi(bars, period = 14) {
  const out = [];
  if (bars.length <= period) return out;
  let gain = 0, loss = 0;
  for (let i = 1; i <= period; i++) {
    const d = bars[i].close - bars[i - 1].close;
    if (d >= 0) gain += d; else loss -= d;
  }
  gain /= period; loss /= period;
  const val = () => (loss === 0 ? 100 : 100 - 100 / (1 + gain / loss));
  out.push({ time: bars[period].time, value: val() });
  for (let i = period + 1; i < bars.length; i++) {
    const d = bars[i].close - bars[i - 1].close;
    gain = (gain * (period - 1) + Math.max(d, 0)) / period;
    loss = (loss * (period - 1) + Math.max(-d, 0)) / period;
    out.push({ time: bars[i].time, value: val() });
  }
  return out;
}

/** MACD(12, 26, 9): returns {macd, signal, histogram} series */
export function macd(bars, fast = 12, slow = 26, signalPeriod = 9) {
  const closes = bars.map((b) => b.close);
  const f = emaValues(closes, fast);
  const s = emaValues(closes, slow);
  const line = bars.map((b, i) => (f[i] != null && s[i] != null ? { time: b.time, value: f[i] - s[i] } : null)).filter(Boolean);
  const sig = emaValues(line.map((p) => p.value), signalPeriod);
  const signal = [], histogram = [];
  line.forEach((p, i) => {
    if (sig[i] == null) return;
    signal.push({ time: p.time, value: sig[i] });
    const h = p.value - sig[i];
    histogram.push({ time: p.time, value: h, color: h >= 0 ? "rgba(79,179,127,0.6)" : "rgba(224,102,95,0.6)" });
  });
  return { macd: line, signal, histogram };
}
