import { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";
import {
  filterByRegion,
  totalAccountStats,
  holdingStats,
  currencyForRegion,
} from "../utils/portfolio";

export default function Portfolio() {
  const [portfolio, setPortfolio] = useState([]);
  const [walletBalance, setWalletBalance] = useState(0);
  const [initialBalance, setInitialBalance] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [region, setRegion] = useState(localStorage.getItem('marketRegion') || 'US');

  const fetchPortfolio = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get("http://127.0.0.1:5000/stock/portfolio", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setWalletBalance(response.data.wallet_balance || 0);
      setInitialBalance(
        response.data.initial_balance || response.data.wallet_balance || 0
      );
      setPortfolio(response.data.holdings || []);
    } catch (error) {
      console.log(error);
      toast.error("Failed to load portfolio");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPortfolio();
    const handleRegion = () => {
      setRegion(localStorage.getItem('marketRegion') || 'US');
    };
    window.addEventListener('regionChange', handleRegion);
    return () => window.removeEventListener('regionChange', handleRegion);
  }, []);

  const filteredPortfolio = filterByRegion(portfolio, region);
  const {
    portfolioValue: totalPortfolioValue,
    profitLoss: overallProfitLoss,
    profitLossPercent: overallProfitLossPercentage,
  } = totalAccountStats(walletBalance, filteredPortfolio, initialBalance);
  const isOverallProfit = overallProfitLoss >= 0;
  const currencySign = currencyForRegion(region);

  return (
    <div className="min-h-screen bg-[#020617] text-white">
      <Navbar />

      <div className="max-w-7xl mx-auto px-6 py-10">
        <h1 className="text-5xl font-bold text-green-400 mb-4">My Portfolio</h1>
        <p className="text-slate-400 text-xl mb-8">Detailed breakdown of your holdings and performance.</p>

        {!isLoading && filteredPortfolio.length > 0 && (
          <div className="bg-slate-800 rounded-3xl p-8 mb-10 flex flex-col md:flex-row justify-between items-center border border-slate-700">
            <div>
              <p className="text-slate-400 text-lg mb-2">Portfolio Value ({region})</p>
              <h2 className="text-5xl font-bold">{currencySign}{totalPortfolioValue.toFixed(2)}</h2>
            </div>
            <div className="text-right mt-6 md:mt-0">
              <p className="text-slate-400 text-lg mb-2">Total Profit / Loss ({region})</p>
              <h2 className={`text-5xl font-bold ${isOverallProfit ? "text-green-400" : "text-red-400"}`}>
                {isOverallProfit ? "+" : ""}{currencySign}{overallProfitLoss.toFixed(2)}
              </h2>
              <p className={`text-2xl mt-2 font-semibold ${isOverallProfit ? "text-green-400" : "text-red-400"}`}>
                ({isOverallProfit ? "+" : ""}{overallProfitLossPercentage.toFixed(2)}%)
              </p>
            </div>
          </div>
        )}

        {isLoading ? (
          <p className="text-slate-400 text-2xl">Loading portfolio...</p>
        ) : filteredPortfolio.length === 0 ? (
          <div className="bg-slate-800 rounded-3xl p-12 text-center">
            <h2 className="text-3xl font-bold text-slate-300 mb-4">No {region === 'India' ? 'Indian' : 'US'} holdings yet</h2>
            <p className="text-slate-500 text-xl">Head over to the Dashboard to buy your first stock.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {filteredPortfolio.map((item, index) => {
              const { price: currentPrice, totalValue: currentValue, totalCost, profitLoss, profitLossPercent: profitLossPercentage } = holdingStats(item);
              const isProfit = profitLoss >= 0;

              return (
                <div key={index} className="bg-slate-800 rounded-3xl p-8 flex flex-col md:flex-row justify-between items-center">
                  
                  <div className="flex-1 mb-6 md:mb-0">
                    <h3 className="text-4xl font-bold mb-2">{item.symbol}</h3>
                    <div className="text-slate-400 text-lg">
                      <span className="mr-6">Shares: <strong className="text-white">{item.quantity}</strong></span>
                      <span>Avg Cost: <strong className="text-white">{currencySign}{Number(item.average_price || 0).toFixed(2)}</strong></span>
                    </div>
                  </div>

                  <div className="flex-1 flex justify-around text-center w-full md:w-auto">
                    <div>
                      <p className="text-slate-400 mb-1">Current Price</p>
                      <p className="text-2xl font-bold">{currencySign}{Number(currentPrice || 0).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 mb-1">Total Value</p>
                      <p className="text-2xl font-bold">{currencySign}{Number(currentValue || 0).toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-slate-400 mb-1">Total P/L</p>
                      <p className={`text-2xl font-bold ${isProfit ? "text-green-400" : "text-red-400"}`}>
                        {isProfit ? "+" : ""}{currencySign}{Number(profitLoss || 0).toFixed(2)} 
                        <span className="text-lg ml-2">({isProfit ? "+" : ""}{Number(profitLossPercentage || 0).toFixed(2)}%)</span>
                      </p>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
