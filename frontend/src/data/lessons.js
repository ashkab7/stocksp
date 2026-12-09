// Learning content. Block types: p (paragraph), h (subheading), list, tip, example, warn.
// Each lesson ends with a short quiz; `answer` is the index of the correct option.

export const MODULES = [
  {
    id: "basics",
    title: "Stock Market Basics",
    icon: "🏛️",
    level: "Beginner",
    lessons: [
      {
        id: "basics-what-is-stock",
        title: "What is a stock?",
        minutes: 4,
        content: [
          { type: "p", text: "A stock (also called a share or equity) is a tiny piece of ownership in a company. If a company is split into 1,000,000 shares and you own 1,000, you own 0.1% of that business." },
          { type: "p", text: "Companies sell shares to the public in an IPO (Initial Public Offering) to raise money for growth. After that, shares trade between investors on a stock exchange, and the company doesn't receive that money." },
          { type: "h", text: "How you make (or lose) money" },
          { type: "list", items: [
            "Capital gains: you sell for more than you paid. Buy at $100, sell at $130 = $30 profit per share.",
            "Dividends: some companies share part of their profit with shareholders, often every quarter.",
            "Losses: if the price falls below what you paid and you sell, you lose money. A stock can fall all the way to zero.",
          ] },
          { type: "example", text: "You buy 10 shares of AAPL at $180 ($1,800). A year later it's $200, so your position is worth $2,000. That $200 is an unrealized gain until you sell. Once you sell, it becomes a realized gain." },
          { type: "tip", text: "In StockSim, the Positions page shows unrealized P/L (open positions) and History shows realized P/L (closed trades)." },
        ],
        quiz: [
          { q: "Owning a share of a company means you...", options: ["Lent money to the company", "Own a small part of the company", "Work for the company", "Are guaranteed a profit"], answer: 1, explain: "A share is partial ownership. Lending money is a bond, and no profit is guaranteed." },
          { q: "A gain on a stock you still hold is called...", options: ["Realized", "Dividend", "Unrealized", "Interest"], answer: 2, explain: "It's only realized once you sell." },
          { q: "When you buy a share from another investor on the exchange, the company receives your money.", options: ["True", "False"], answer: 1, explain: "Only in an IPO or new share issue does the company get the money. Afterwards, money flows between investors." },
        ],
      },
      {
        id: "basics-exchanges",
        title: "Exchanges, tickers and market hours",
        minutes: 4,
        content: [
          { type: "p", text: "Stocks trade on exchanges. In the US the big ones are the NYSE and NASDAQ. In India they are the NSE (National Stock Exchange) and BSE (Bombay Stock Exchange)." },
          { type: "p", text: "Every stock has a ticker symbol: AAPL is Apple, TSLA is Tesla. In StockSim, Indian NSE stocks end in .NS, like RELIANCE.NS or TCS.NS." },
          { type: "h", text: "Market hours" },
          { type: "list", items: [
            "US (NYSE/NASDAQ): 9:30 AM to 4:00 PM New York time, Monday to Friday.",
            "India (NSE/BSE): 9:15 AM to 3:30 PM IST, Monday to Friday.",
            "Outside these hours prices barely move, and the last price you see is usually the previous close.",
          ] },
          { type: "tip", text: "The green/grey badge next to the StockSim logo shows whether the selected market is open right now." },
        ],
        quiz: [
          { q: "Which ticker in StockSim is an Indian NSE stock?", options: ["MSFT", "INFY.NS", "NVDA", "^GSPC"], answer: 1, explain: "The .NS suffix marks NSE-listed stocks." },
          { q: "NSE regular trading hours are...", options: ["9:30 to 4:00 IST", "9:15 to 3:30 IST", "24 hours", "10:00 to 5:00 IST"], answer: 1, explain: "NSE runs 9:15 AM to 3:30 PM IST on weekdays." },
        ],
      },
      {
        id: "basics-indices",
        title: "Market indices: NIFTY, SENSEX, S&P 500, NASDAQ",
        minutes: 4,
        content: [
          { type: "p", text: "An index tracks a basket of stocks to show how a whole market or sector is doing. When people say 'the market is up 1%', they usually mean an index." },
          { type: "list", items: [
            "NIFTY 50: 50 of the largest companies on the NSE.",
            "SENSEX: 30 large, well-established companies on the BSE.",
            "S&P 500: 500 large US companies, the most-watched US benchmark.",
            "NASDAQ Composite: thousands of NASDAQ-listed stocks, heavy in technology.",
            "Dow Jones: 30 large US 'blue-chip' companies.",
          ] },
          { type: "p", text: "Indices are a benchmark. If your portfolio returned 8% but the S&P 500 returned 15%, you actually underperformed simply holding the market." },
          { type: "tip", text: "The index strip on the Dashboard and Market pages updates live. Click any index to open its chart." },
        ],
        quiz: [
          { q: "Why are indices useful to a trader?", options: ["They pay dividends", "They're a benchmark to compare your returns", "They never go down", "They replace stop-losses"], answer: 1, explain: "Comparing to an index tells you whether your stock picking added value." },
          { q: "How many companies are in the NIFTY 50?", options: ["30", "50", "100", "500"], answer: 1, explain: "As the name says, 50." },
        ],
      },
      {
        id: "basics-price",
        title: "Why prices move: bid, ask and OHLC",
        minutes: 5,
        content: [
          { type: "p", text: "A price is simply the last price at which a buyer and a seller agreed to trade. More eager buyers push prices up; more eager sellers push them down." },
          { type: "list", items: [
            "Bid: the highest price a buyer is currently willing to pay.",
            "Ask: the lowest price a seller is currently willing to accept.",
            "Spread: the gap between bid and ask. Liquid stocks have tiny spreads.",
            "Volume: how many shares changed hands. High volume means strong interest.",
          ] },
          { type: "h", text: "OHLC: the four prices of a day" },
          { type: "list", items: [
            "Open: the first traded price of the session.",
            "High: the highest price reached.",
            "Low: the lowest price reached.",
            "Close: the last price of the session. 'Prev close' is yesterday's close, used to compute today's % change.",
          ] },
          { type: "example", text: "A stock opens at 100, rises to 106 (high), dips to 98 (low) and closes at 104. Yesterday it closed at 101, so today's change is +3 (+2.97%)." },
          { type: "p", text: "News, earnings reports, interest rates, economic data and overall market mood all shift supply and demand." },
        ],
        quiz: [
          { q: "Today's % change is calculated against...", options: ["Today's open", "Yesterday's close", "Today's high", "The 52-week low"], answer: 1, explain: "Daily change = (current price − previous close) / previous close." },
          { q: "The bid is...", options: ["The lowest price a seller accepts", "The highest price a buyer pays", "The closing price", "The average price"], answer: 1, explain: "Bid = buyers' best price; ask = sellers' best price." },
        ],
      },
    ],
  },
  {
    id: "orders",
    title: "Placing Orders",
    icon: "🧾",
    level: "Beginner",
    lessons: [
      {
        id: "orders-market-limit",
        title: "Market vs limit orders",
        minutes: 5,
        content: [
          { type: "p", text: "A market order buys or sells immediately at the best available price. It's fast and guaranteed to fill, but you don't control the exact price." },
          { type: "p", text: "A limit order only executes at your price or better. A limit buy at $95 fills only if the price drops to $95 or lower. A limit sell at $120 fills only at $120 or higher." },
          { type: "list", items: [
            "Use market orders when you want in or out right now.",
            "Use limit orders when the price matters more than speed.",
            "A limit order may never fill if the price never reaches your level.",
          ] },
          { type: "tip", text: "In StockSim, open any Buy button, pick LIMIT, and set your price. Pending orders appear on the Orders page and are checked every minute." },
        ],
        quiz: [
          { q: "Which order is guaranteed to execute (if the market is open)?", options: ["Limit", "Market", "Stop-limit", "None"], answer: 1, explain: "A market order takes whatever price is available, so it fills." },
          { q: "A limit BUY at 50 when the stock trades at 55 will fill when...", options: ["Immediately", "The price rises to 60", "The price falls to 50 or lower", "Never"], answer: 2, explain: "A limit buy fills at your limit or lower." },
        ],
      },
      {
        id: "orders-stops",
        title: "Stop-loss, stop-limit and trailing stops",
        minutes: 6,
        content: [
          { type: "p", text: "A stop-loss is an order to sell if the price falls to a level you choose. It caps how much you can lose on a trade, so one bad trade can't wreck your account." },
          { type: "example", text: "You buy at ₹1,000 and set a stop-loss at ₹950. If the price falls to ₹950, the stock is sold automatically, limiting your loss to about 5%." },
          { type: "list", items: [
            "Stop (stop-loss): becomes a market order when the stop price is hit. Fills for sure, but in a fast fall the fill can be below your stop.",
            "Stop-limit: when the stop is hit, a limit order is placed at your limit price. You never fill worse than the limit, but you might not fill at all if the price gaps past it.",
            "Trailing stop: the stop follows the price upward by a fixed %. If you set 5% and the stock rises from 100 to 120, the stop moves from 95 to 114. It never moves down.",
            "Buy stop (breakout): buys when the price rises above a level, used to enter strong moves.",
          ] },
          { type: "h", text: "Take-profit and brackets" },
          { type: "p", text: "A take-profit is a limit sell above the current price. Combining a stop-loss and a take-profit is called a bracket. When one fills, the other is cancelled (One-Cancels-Other, or OCO)." },
          { type: "tip", text: "When you buy in StockSim, fill in 'Protect this trade' to attach a stop-loss and take-profit. Or use the SL/TP button on the Positions page for stocks you already own." },
          { type: "warn", text: "Placing a stop too close to the current price gets you stopped out by normal day-to-day noise. Many traders use 5 to 10% for swing trades." },
        ],
        quiz: [
          { q: "The main purpose of a stop-loss is to...", options: ["Increase profits", "Limit losses", "Pay lower fees", "Buy cheaper"], answer: 1, explain: "It automatically exits a losing trade at a level you chose in advance." },
          { q: "A 10% trailing stop on a stock that climbs from 200 to 250 will sit at...", options: ["180", "200", "225", "250"], answer: 2, explain: "250 × (1 − 10%) = 225. It trails the highest price." },
          { q: "In a bracket order, when the take-profit fills, the stop-loss is...", options: ["Kept", "Doubled", "Cancelled", "Converted to a buy"], answer: 2, explain: "That's OCO: One-Cancels-Other." },
        ],
      },
      {
        id: "orders-lifecycle",
        title: "Order status and confirmations",
        minutes: 3,
        content: [
          { type: "p", text: "After you place an order it moves through a lifecycle:" },
          { type: "list", items: [
            "Pending: waiting for the trigger price.",
            "Executed (filled): the trade happened. You see the execution price and quantity in History.",
            "Cancelled: you cancelled it, or the other side of a bracket filled, or you no longer hold the shares.",
            "Rejected: it couldn't execute, e.g. not enough cash when it triggered.",
          ] },
          { type: "tip", text: "Always read the confirmation screen before you confirm. StockSim shows the order summary and estimated cost first." },
        ],
        quiz: [
          { q: "A pending limit buy triggers but you don't have enough cash. Its status becomes...", options: ["Executed", "Pending", "Rejected", "Cancelled"], answer: 2, explain: "It's rejected because it can't be paid for." },
        ],
      },
    ],
  },
  {
    id: "charts",
    title: "Reading Charts",
    icon: "📈",
    level: "Intermediate",
    lessons: [
      {
        id: "charts-candles",
        title: "Candlesticks, timeframes and volume",
        minutes: 5,
        content: [
          { type: "p", text: "Each candlestick shows the open, high, low and close for one period (a 5-minute bar, a day, a week). The thick body spans open to close; the thin wicks reach the high and low." },
          { type: "list", items: [
            "Green candle: closed higher than it opened (buyers won the period).",
            "Red candle: closed lower than it opened (sellers won).",
            "Long wicks: price was pushed far but rejected, a sign of indecision.",
          ] },
          { type: "p", text: "Timeframes change the story: a stock can be falling on the 1D chart but in a strong uptrend on the 1Y chart. Check a longer timeframe before acting on a short one." },
          { type: "p", text: "Volume bars at the bottom show participation. Big price moves on high volume are more meaningful than moves on thin volume." },
          { type: "tip", text: "Click any stock to open its chart. Switch between 1D, 1W, 1M, 1Y and 5Y, and between Candles, Line and Area." },
        ],
        quiz: [
          { q: "A red candle means the period...", options: ["Had high volume", "Closed below its open", "Hit a new high", "Was cancelled"], answer: 1, explain: "Red = close < open." },
          { q: "A breakout on high volume is generally considered...", options: ["Less reliable", "More reliable", "Irrelevant", "A sell signal"], answer: 1, explain: "Volume confirms conviction behind the move." },
        ],
      },
      {
        id: "charts-trend",
        title: "Trends, support and resistance",
        minutes: 5,
        content: [
          { type: "p", text: "An uptrend makes higher highs and higher lows; a downtrend makes lower highs and lower lows. 'The trend is your friend' because trading with it raises your odds." },
          { type: "list", items: [
            "Support: a price level where buying has repeatedly stopped declines, a 'floor'.",
            "Resistance: a level where selling has repeatedly capped rallies, a 'ceiling'.",
            "When resistance breaks, it often becomes new support (and vice versa).",
            "Trendlines connect swing lows (uptrend) or swing highs (downtrend).",
          ] },
          { type: "tip", text: "In the chart, use '╱ Trendline' (click two points) and '━ Support/Resistance' (click a price) to draw. Your drawings are saved per stock." },
          { type: "example", text: "A stock bounced off ₹500 three times this year. That's support. Many traders put a stop-loss just below it, e.g. ₹485." },
        ],
        quiz: [
          { q: "Higher highs and higher lows describe...", options: ["A downtrend", "An uptrend", "A sideways market", "A gap"], answer: 1, explain: "That's the definition of an uptrend." },
          { q: "A logical stop-loss for a long trade sits...", options: ["Just above resistance", "Just below support", "At the current price", "Anywhere"], answer: 1, explain: "If support breaks, the trade idea is probably wrong." },
        ],
      },
      {
        id: "charts-indicators",
        title: "Indicators: SMA, EMA, RSI and MACD",
        minutes: 7,
        content: [
          { type: "h", text: "Moving averages (SMA and EMA)" },
          { type: "p", text: "A Simple Moving Average (SMA) is the average closing price over N periods, e.g. SMA 50. An Exponential Moving Average (EMA) weighs recent prices more, so it reacts faster." },
          { type: "list", items: [
            "Price above a rising 50-day average: generally bullish.",
            "Golden cross: the 20/50-day average crosses above a longer one, a bullish signal.",
            "Death cross: the opposite, bearish.",
          ] },
          { type: "h", text: "RSI (Relative Strength Index)" },
          { type: "p", text: "RSI measures how strong recent gains are versus losses on a 0 to 100 scale (usually 14 periods). Above 70 is 'overbought', below 30 is 'oversold'. Strong trends can stay overbought for a long time, so don't short just because RSI is 75." },
          { type: "h", text: "MACD" },
          { type: "p", text: "MACD = EMA 12 − EMA 26. Its 'signal line' is a 9-period EMA of MACD. MACD crossing above the signal suggests momentum turning up; crossing below suggests it's fading. The histogram shows the gap between them." },
          { type: "warn", text: "Indicators are derived from past prices. They describe; they don't predict. Use them together with trend, support/resistance and risk management." },
          { type: "tip", text: "The AI bot uses exactly these tools. Read its trade log to see real examples of SMA, momentum and RSI-based decisions." },
        ],
        quiz: [
          { q: "RSI of 25 usually signals the stock is...", options: ["Overbought", "Oversold", "Neutral", "Delisted"], answer: 1, explain: "Below 30 = oversold." },
          { q: "Which moving average reacts faster to new prices?", options: ["SMA", "EMA", "They are identical", "Neither"], answer: 1, explain: "EMA weights recent prices more heavily." },
          { q: "MACD crossing above its signal line is commonly read as...", options: ["Bearish", "Bullish momentum", "A dividend", "A stop-loss trigger"], answer: 1, explain: "It suggests upward momentum is building." },
        ],
      },
    ],
  },
  {
    id: "fundamentals",
    title: "Fundamentals",
    icon: "🏢",
    level: "Intermediate",
    lessons: [
      {
        id: "fund-valuation",
        title: "Market cap, EPS and P/E ratio",
        minutes: 5,
        content: [
          { type: "list", items: [
            "Market capitalization = share price × number of shares. Large-cap companies are big and stable; small-caps are riskier but can grow faster.",
            "EPS (earnings per share) = net profit ÷ number of shares.",
            "P/E ratio = price ÷ EPS. It tells you how much investors pay for ₹1 or $1 of earnings.",
            "Dividend yield = annual dividend ÷ price.",
          ] },
          { type: "example", text: "A stock at $50 with EPS of $2.50 has a P/E of 20. Investors pay $20 for each $1 of yearly profit. A high P/E means the market expects strong growth (or the stock is expensive)." },
          { type: "p", text: "Compare P/E within the same industry. Tech companies often have higher P/Es than banks or utilities." },
        ],
        quiz: [
          { q: "Price $80, EPS $4. P/E is...", options: ["4", "20", "80", "320"], answer: 1, explain: "80 ÷ 4 = 20." },
          { q: "Market cap measures...", options: ["Daily volume", "Total value of all shares", "Profit", "Debt"], answer: 1, explain: "Price × shares outstanding." },
        ],
      },
      {
        id: "fund-investing-vs-trading",
        title: "Investing vs trading",
        minutes: 4,
        content: [
          { type: "list", items: [
            "Long-term investing: buy good businesses and hold for years. Relies on fundamentals and compounding.",
            "Swing trading: hold for days to weeks, riding a trend. Mix of charts and news.",
            "Day trading: in and out within the day. Very demanding; most beginners lose money doing it.",
          ] },
          { type: "p", text: "Pick a style that fits your time and temperament, and judge yourself against an index over months, not days." },
        ],
        quiz: [
          { q: "Holding a quality company for several years is called...", options: ["Day trading", "Scalping", "Long-term investing", "Shorting"], answer: 2, explain: "That's investing." },
        ],
      },
    ],
  },
  {
    id: "risk",
    title: "Risk Management & Psychology",
    icon: "🛡️",
    level: "Essential",
    lessons: [
      {
        id: "risk-sizing",
        title: "Position sizing and diversification",
        minutes: 6,
        content: [
          { type: "p", text: "Professional traders focus on not losing big. A 50% loss needs a 100% gain just to get back to even." },
          { type: "h", text: "The 1-2% rule" },
          { type: "p", text: "Risk no more than 1 to 2% of your account on any single trade. Risk = (entry − stop) × shares." },
          { type: "example", text: "Account $100,000, max risk 1% = $1,000. Entry $50, stop $46, so risk per share = $4. Position size = 1,000 ÷ 4 = 250 shares." },
          { type: "h", text: "Diversification" },
          { type: "p", text: "Spread money across several stocks and sectors so one bad event doesn't sink you. The Allocation chart on the Positions page shows how concentrated you are." },
          { type: "warn", text: "Averaging down (buying more of a falling loser) without a plan is one of the most common ways accounts get destroyed." },
        ],
        quiz: [
          { q: "Account $50,000, risking 1%, entry 100, stop 95. Max shares?", options: ["50", "100", "500", "1000"], answer: 1, explain: "Risk $500 ÷ $5 per share = 100 shares." },
          { q: "After a 50% loss you need a gain of ___ to break even.", options: ["50%", "75%", "100%", "150%"], answer: 2, explain: "Half your money has to double to get back." },
        ],
      },
      {
        id: "risk-psychology",
        title: "Trading psychology and keeping a plan",
        minutes: 4,
        content: [
          { type: "list", items: [
            "Fear makes you sell winners too early; greed makes you hold losers too long.",
            "FOMO (fear of missing out) leads to chasing stocks that already ran up.",
            "Revenge trading after a loss usually makes things worse.",
            "Write a plan before each trade: why you're buying, where you'll take profit, where you're wrong (stop-loss).",
          ] },
          { type: "tip", text: "Your History page shows win rate and realized P/L. Review it weekly. A 40% win rate can still be very profitable if winners are bigger than losers." },
        ],
        quiz: [
          { q: "Which is a sign of emotional trading?", options: ["Setting a stop-loss", "Doubling size right after a loss to 'win it back'", "Reviewing your trades", "Diversifying"], answer: 1, explain: "That's revenge trading." },
        ],
      },
    ],
  },
  {
    id: "practice",
    title: "Practice in StockSim",
    icon: "🎮",
    level: "Hands-on",
    lessons: [
      {
        id: "practice-first-trade",
        title: "Your first protected trade",
        minutes: 5,
        content: [
          { type: "list", items: [
            "1. Check the index strip on the Dashboard. Is the overall market up or down today?",
            "2. Open Market, pick a large company and click it to open the chart. Look at 1Y: is it trending up?",
            "3. Turn on SMA 50 and RSI. Is price above the SMA 50? Is RSI below 70?",
            "4. Click Buy, choose a quantity that risks about 1% (see the Risk lesson) and add a stop-loss below recent support plus a take-profit.",
            "5. Review the confirmation, then confirm. Check Positions to see your new position and its exits.",
            "6. Set a price alert for a level you care about on the Alerts page.",
          ] },
          { type: "tip", text: "Then head to the AI Bot page and start a race. See whether your decisions beat a disciplined rules-based trader." },
        ],
        quiz: [
          { q: "Before buying, you should decide...", options: ["Only the entry", "Entry, stop-loss and target", "Nothing, just react", "Only the target"], answer: 1, explain: "Plan the whole trade before you enter." },
        ],
      },
      {
        id: "practice-bot",
        title: "Learning from the AI bot",
        minutes: 3,
        content: [
          { type: "p", text: "The AI bot follows strict rules with no emotions: equal position sizes, a fixed stop-loss, a take-profit, and signals from moving averages, momentum and RSI." },
          { type: "list", items: [
            "Momentum Rider buys strength and sells when trends break.",
            "Dip Buyer buys oversold stocks and sells into rebounds.",
            "Balanced AI combines everything into one score.",
          ] },
          { type: "p", text: "Read the reason behind each bot trade. If the bot is beating you, ask what it does differently: does it cut losses faster? Does it hold winners longer?" },
        ],
        quiz: [
          { q: "One big advantage of a rules-based bot is that it...", options: ["Never loses", "Ignores emotions and follows its risk rules", "Knows the future", "Trades for free in real life"], answer: 1, explain: "Discipline is its edge, not prediction." },
        ],
      },
    ],
  },
];

export const GLOSSARY = [
  ["Ask", "Lowest price a seller will accept."],
  ["Average price", "Your average cost per share across all buys of a stock."],
  ["Bear market", "A prolonged fall, typically 20% or more from a peak."],
  ["Bid", "Highest price a buyer will pay."],
  ["Bracket order", "A position with both a stop-loss and a take-profit; one cancels the other."],
  ["Bull market", "A prolonged rise in prices."],
  ["Candlestick", "Chart bar showing open, high, low and close for a period."],
  ["Dividend", "Part of company profit paid to shareholders."],
  ["EMA", "Exponential moving average; weighs recent prices more."],
  ["EPS", "Earnings per share = net profit ÷ shares outstanding."],
  ["Index", "A basket of stocks tracking a market, e.g. NIFTY 50, S&P 500."],
  ["Limit order", "Executes only at your price or better."],
  ["Liquidity", "How easily a stock can be bought/sold without moving the price."],
  ["MACD", "Momentum indicator: EMA12 − EMA26 with a 9-period signal line."],
  ["Market cap", "Share price × number of shares."],
  ["Market order", "Executes immediately at the best available price."],
  ["OCO", "One-Cancels-Other: two linked orders where filling one cancels the other."],
  ["OHLC", "Open, High, Low, Close of a period."],
  ["P/E ratio", "Price ÷ EPS; how much investors pay per unit of earnings."],
  ["Portfolio", "All the investments you hold."],
  ["Realized P/L", "Profit or loss locked in by selling."],
  ["Resistance", "Price level where rallies tend to stall."],
  ["RSI", "Relative Strength Index (0 to 100); >70 overbought, <30 oversold."],
  ["SMA", "Simple moving average of closing prices."],
  ["Spread", "Difference between bid and ask."],
  ["Stop-limit order", "When the stop is hit, places a limit order instead of a market order."],
  ["Stop-loss", "Sells automatically if price falls to a set level."],
  ["Support", "Price level where declines tend to stop."],
  ["Take-profit", "Limit sell above the current price to lock in gains."],
  ["Trailing stop", "Stop-loss that moves up with the price by a fixed %."],
  ["Unrealized P/L", "Paper profit or loss on positions you still hold."],
  ["Volatility", "How much and how fast a price swings."],
  ["Volume", "Number of shares traded in a period."],
];
