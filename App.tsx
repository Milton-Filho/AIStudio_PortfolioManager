import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Transaction, 
  PortfolioPosition, 
  PortfolioSummary, 
  TransactionType, 
  CoinData,
  AIAnalysisResult
} from './types';
import { getCoinData, updateCoinPrices, MOCK_COINS, createNewAsset } from './services/marketData';
import { analyzePortfolio } from './services/geminiService';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  AreaChart, Area, PieChart, Pie, Cell, Legend
} from 'recharts';
import { 
  LayoutDashboard, 
  Plus, 
  Wallet, 
  TrendingUp, 
  PieChart as PieIcon,
  BrainCircuit,
  X,
  ArrowUpRight,
  ArrowDownRight,
  History,
  Trash2,
  RefreshCw,
  Globe,
  Search
} from 'lucide-react';

// --- COMPONENTS DEFINITIONS ---

// 1. Navbar/Sidebar Component
const Sidebar = ({ activeTab, setActiveTab }: { activeTab: string, setActiveTab: (t: string) => void }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'portfolio', label: 'Holdings', icon: Wallet },
    { id: 'analytics', label: 'AI Analytics', icon: BrainCircuit },
    { id: 'transactions', label: 'Transactions', icon: History },
  ];

  return (
    <div className="fixed left-0 top-0 h-full w-20 md:w-64 bg-slate-900 border-r border-slate-800 flex flex-col z-20">
      <div className="h-20 flex items-center justify-center md:justify-start md:px-8 border-b border-slate-800">
        <div className="w-8 h-8 bg-indigo-500 rounded-lg mr-0 md:mr-3 flex items-center justify-center text-white font-bold">N</div>
        <span className="hidden md:block text-xl font-bold text-white tracking-tight">Nexus</span>
      </div>
      <nav className="flex-1 py-8 flex flex-col gap-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-center md:justify-start md:px-8 py-4 transition-all duration-200 border-l-4 ${
                isActive 
                  ? 'border-indigo-500 bg-slate-800/50 text-indigo-400' 
                  : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-slate-800/30'
              }`}
            >
              <Icon size={20} />
              <span className="hidden md:block ml-4 font-medium">{item.label}</span>
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t border-slate-800">
        <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-xl p-4 hidden md:block">
          <p className="text-xs text-indigo-100 font-medium mb-1">Pro Plan</p>
          <p className="text-xs text-indigo-200 opacity-70">Real-time Data Active</p>
        </div>
      </div>
    </div>
  );
};

// 2. Transaction Modal Component
interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (t: Omit<Transaction, 'id'>, newAsset?: CoinData) => void;
  coins: Record<string, CoinData>;
}

const TransactionModal: React.FC<TransactionModalProps> = ({ isOpen, onClose, onSave, coins }) => {
  const [isCustomAsset, setIsCustomAsset] = useState(false);
  const [formData, setFormData] = useState({
    type: TransactionType.BUY,
    assetId: 'bitcoin',
    amount: '',
    pricePerUnit: '',
    date: new Date().toISOString().split('T')[0]
  });
  
  // Custom asset form state
  const [customAsset, setCustomAsset] = useState({
    name: '',
    symbol: ''
  });

  // Reset state when opening
  useEffect(() => {
    if (isOpen) {
      setFormData({
        type: TransactionType.BUY,
        assetId: Object.keys(coins)[0] || 'bitcoin',
        amount: '',
        pricePerUnit: coins[Object.keys(coins)[0]]?.currentPrice.toString() || '',
        date: new Date().toISOString().split('T')[0]
      });
      setIsCustomAsset(false);
      setCustomAsset({ name: '', symbol: '' });
    }
  }, [isOpen, coins]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    let finalAssetId = formData.assetId;
    let newCoinData: CoinData | undefined;

    if (isCustomAsset) {
      if (!customAsset.name || !customAsset.symbol) return; // Basic validation
      
      const price = Number(formData.pricePerUnit);
      newCoinData = createNewAsset(customAsset.name, customAsset.symbol, price);
      finalAssetId = newCoinData.id;
    }

    onSave({
      type: formData.type,
      assetId: finalAssetId,
      amount: Number(formData.amount),
      pricePerUnit: Number(formData.pricePerUnit),
      fee: 0, // Simplified for MVP
      date: formData.date
    }, newCoinData);
    
    onClose();
  };

  const handleAssetChange = (assetId: string) => {
    setFormData(prev => ({
      ...prev,
      assetId,
      pricePerUnit: coins[assetId]?.currentPrice.toString() || ''
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-md p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-white">Add Transaction</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={24} /></button>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1">Type</label>
              <select 
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                value={formData.type}
                onChange={(e) => setFormData({...formData, type: e.target.value as TransactionType})}
              >
                <option value={TransactionType.BUY}>Buy</option>
                <option value={TransactionType.SELL}>Sell</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1">Date</label>
              <input 
                type="date"
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                value={formData.date}
                onChange={(e) => setFormData({...formData, date: e.target.value})}
              />
            </div>
          </div>

          {/* Asset Selection / Creation Toggle */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-sm text-slate-400">Asset</label>
              <button 
                type="button"
                onClick={() => setIsCustomAsset(!isCustomAsset)}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
              >
                {isCustomAsset ? 'Select existing' : 'Add custom asset'}
              </button>
            </div>

            {!isCustomAsset ? (
              <select 
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                value={formData.assetId}
                onChange={(e) => handleAssetChange(e.target.value)}
              >
                {Object.values(coins).map(coin => (
                  <option key={coin.id} value={coin.id}>{coin.name} ({coin.symbol})</option>
                ))}
              </select>
            ) : (
              <div className="grid grid-cols-2 gap-4 p-3 bg-slate-900/50 rounded-lg border border-slate-700/50">
                 <div>
                    <input 
                      type="text" required={isCustomAsset}
                      placeholder="Name (e.g. Cardanro)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-sm text-white focus:border-indigo-500 outline-none"
                      value={customAsset.name}
                      onChange={(e) => setCustomAsset({...customAsset, name: e.target.value})}
                    />
                 </div>
                 <div>
                    <input 
                      type="text" required={isCustomAsset}
                      placeholder="Symbol (ADA)"
                      className="w-full bg-slate-900 border border-slate-700 rounded-md p-2 text-sm text-white focus:border-indigo-500 outline-none uppercase"
                      value={customAsset.symbol}
                      onChange={(e) => setCustomAsset({...customAsset, symbol: e.target.value})}
                    />
                 </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-slate-400 mb-1">Quantity</label>
              <input 
                type="number" step="any" required
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="0.00"
                value={formData.amount}
                onChange={(e) => setFormData({...formData, amount: e.target.value})}
              />
            </div>
            <div>
              <label className="block text-sm text-slate-400 mb-1">Price per Coin ($)</label>
              <input 
                type="number" step="any" required
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2.5 text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                placeholder="0.00"
                value={formData.pricePerUnit}
                onChange={(e) => setFormData({...formData, pricePerUnit: e.target.value})}
              />
            </div>
          </div>

          <div className="pt-4">
            <button 
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-3 rounded-lg transition-colors"
            >
              {isCustomAsset ? 'Create Asset & Save' : 'Save Transaction'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// 3. AI Insights Component
const AIInsightsPanel = ({ positions }: { positions: PortfolioPosition[] }) => {
  const [analysis, setAnalysis] = useState<AIAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAnalysis = async () => {
    if (positions.length === 0) return;
    setLoading(true);
    try {
      const result = await analyzePortfolio(positions);
      setAnalysis(result);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-3xl font-bold text-white">AI Portfolio Architect</h2>
        <button 
          onClick={handleAnalysis}
          disabled={loading || positions.length === 0}
          className="flex items-center gap-2 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white px-6 py-3 rounded-xl font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
             <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
          ) : (
             <BrainCircuit size={20} />
          )}
          {loading ? 'Analyzing...' : 'Generate Report'}
        </button>
      </div>

      {!analysis && !loading && (
        <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-12 text-center">
          <BrainCircuit size={64} className="mx-auto text-slate-600 mb-4" />
          <h3 className="text-xl text-white font-medium mb-2">Unlock Gemini Intelligence</h3>
          <p className="text-slate-400 max-w-md mx-auto">
            Let our advanced AI analyze your holdings, assess risk exposure, and suggest rebalancing opportunities based on current market conditions.
          </p>
        </div>
      )}

      {analysis && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in">
          {/* Risk Score Card */}
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6">
            <h3 className="text-slate-400 text-sm font-medium uppercase tracking-wider mb-4">Risk Exposure</h3>
            <div className="flex items-center justify-between mb-4">
              <span className="text-5xl font-bold text-white">{analysis.riskScore}/10</span>
              <div className={`h-16 w-16 rounded-full flex items-center justify-center border-4 ${analysis.riskScore > 7 ? 'border-red-500 text-red-500' : analysis.riskScore > 4 ? 'border-yellow-500 text-yellow-500' : 'border-green-500 text-green-500'}`}>
                {analysis.riskScore > 7 ? 'High' : analysis.riskScore > 4 ? 'Med' : 'Low'}
              </div>
            </div>
            <p className="text-slate-300 text-sm leading-relaxed">{analysis.summary}</p>
          </div>

          {/* Opportunities */}
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6">
            <h3 className="text-indigo-400 text-sm font-medium uppercase tracking-wider mb-4">Strategic Opportunities</h3>
            <ul className="space-y-3">
              {analysis.opportunities.map((opp, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <div className="mt-1 min-w-[20px] h-[20px] rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-xs font-bold">
                    {idx + 1}
                  </div>
                  <span className="text-slate-200 text-sm">{opp}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Risks */}
          <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6">
            <h3 className="text-rose-400 text-sm font-medium uppercase tracking-wider mb-4">Identified Risks</h3>
            <ul className="space-y-3">
              {analysis.risks.map((risk, idx) => (
                <li key={idx} className="flex items-start gap-3">
                  <div className="mt-1 min-w-[20px] h-[20px] rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center text-xs font-bold">
                    !
                  </div>
                  <span className="text-slate-200 text-sm">{risk}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

// 4. Main Dashboard Components
const Dashboard = ({ 
  positions, 
  summary,
  coins,
  onRefreshPrices,
  isRefreshing
}: { 
  positions: PortfolioPosition[], 
  summary: PortfolioSummary,
  coins: Record<string, CoinData>,
  onRefreshPrices: () => void,
  isRefreshing: boolean
}) => {
  
  // Format data for chart
  const pieData = positions.map(p => ({
    name: coins[p.assetId]?.symbol || p.assetId,
    value: p.currentValue
  }));

  const COLORS = ['#6366f1', '#8b5cf6', '#ec4899', '#f43f5e', '#10b981', '#3b82f6'];

  // Simulated History Data construction based on coins history + holdings
  // In a real app, this would be computed by replaying transactions over time
  const historyChartData = useMemo(() => {
     if (positions.length === 0) return [];
     // Grab history from the first major asset for shape
     const dates = coins[positions[0].assetId]?.history.map(h => h.date) || [];
     
     return dates.map(date => {
        let total = 0;
        positions.forEach(pos => {
           const coinHist = coins[pos.assetId]?.history;
           const dayPoint = coinHist?.find(h => h.date === date);
           if (dayPoint) {
              total += dayPoint.value * pos.totalAmount;
           }
        });
        return { date, value: total };
     }).reverse(); // Recharts often expects chronological
  }, [positions, coins]);


  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto space-y-6">
      {/* New Explicit Dashboard Header with Update Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white">Dashboard</h2>
          <p className="text-slate-400 flex items-center gap-2 text-sm mt-1">
             Overview of your portfolio performance
          </p>
        </div>
        <button 
          onClick={onRefreshPrices}
          disabled={isRefreshing}
          className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white px-4 py-2.5 rounded-xl font-medium transition-all disabled:opacity-50 hover:border-indigo-500 group"
        >
          <RefreshCw size={18} className={`group-hover:text-indigo-400 ${isRefreshing ? 'animate-spin text-indigo-400' : 'text-slate-400'}`} />
          <span className="group-hover:text-white">Sync Prices</span>
        </button>
      </div>

      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="md:col-span-2 bg-gradient-to-r from-slate-800 to-slate-900 border border-slate-700 rounded-2xl p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl -mr-16 -mt-16"></div>
          <div className="flex justify-between items-start mb-2">
            <p className="text-slate-400 font-medium">Total Net Worth</p>
          </div>
          <h1 className="text-4xl font-bold text-white mb-4">
            ${summary.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </h1>
          <div className="flex items-center gap-2">
            <span className={`flex items-center px-2 py-1 rounded-md text-sm font-bold ${summary.dayChange >= 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
              {summary.dayChange >= 0 ? <TrendingUp size={16} className="mr-1" /> : <TrendingUp size={16} className="mr-1 rotate-180" />}
              {Math.abs(summary.dayChangePercent).toFixed(2)}% (24h)
            </span>
            <span className="text-slate-500 text-sm">
              {summary.dayChange >= 0 ? '+' : ''}${Math.abs(summary.dayChange).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 flex flex-col justify-center">
          <p className="text-slate-400 font-medium mb-1">Total Profit/Loss</p>
          <p className={`text-2xl font-bold ${summary.totalPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {summary.totalPnL >= 0 ? '+' : ''}${Math.abs(summary.totalPnL).toLocaleString()}
          </p>
          <p className={`text-sm ${summary.totalPnLPercent >= 0 ? 'text-green-500/70' : 'text-red-500/70'}`}>
            {summary.totalPnLPercent.toFixed(2)}% All time
          </p>
        </div>

        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 flex flex-col justify-center">
           <p className="text-slate-400 font-medium mb-1">Top Performer (24h)</p>
           {positions.length > 0 ? (
             (() => {
                const top = [...positions].sort((a,b) => (coins[b.assetId].priceChange24h || 0) - (coins[a.assetId].priceChange24h || 0))[0];
                const coin = coins[top.assetId];
                return (
                  <>
                    <div className="flex items-center gap-3 mb-1">
                      <img src={coin.image} alt={coin.name} className="w-6 h-6 rounded-full" />
                      <span className="text-white font-bold">{coin.symbol}</span>
                    </div>
                    <span className="text-green-400 font-bold text-xl">+{coin.priceChange24h.toFixed(2)}%</span>
                  </>
                )
             })()
           ) : (
             <span className="text-slate-500">No assets</span>
           )}
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* History Chart */}
        <div className="lg:col-span-2 bg-slate-800 border border-slate-700 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-lg font-bold text-white">Portfolio History</h3>
            <div className="flex gap-2">
              {['1W', '1M', '3M', '1Y'].map(range => (
                <button key={range} className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${range === '1M' ? 'bg-indigo-500 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
                  {range}
                </button>
              ))}
            </div>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={historyChartData}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="#94a3b8" 
                  fontSize={12} 
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => val.split('-').slice(1).join('/')}
                />
                <YAxis 
                  stroke="#94a3b8" 
                  fontSize={12} 
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val) => `$${val > 1000 ? (val/1000).toFixed(1) + 'k' : val}`}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc' }}
                  itemStyle={{ color: '#818cf8' }}
                  formatter={(value: number) => [`$${value.toLocaleString()}`, 'Value']}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#6366f1" 
                  strokeWidth={2}
                  fillOpacity={1} 
                  fill="url(#colorValue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Allocation Chart */}
        <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6">
          <h3 className="text-lg font-bold text-white mb-6">Allocation</h3>
          <div className="h-[200px] w-full relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="rgba(0,0,0,0)" />
                  ))}
                </Pie>
                <Tooltip 
                   contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', color: '#f8fafc', borderRadius: '8px' }}
                   formatter={(val: number) => `$${val.toLocaleString()}`}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Text */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="text-center">
                <span className="block text-2xl font-bold text-white">{positions.length}</span>
                <span className="block text-xs text-slate-400">Assets</span>
              </div>
            </div>
          </div>
          <div className="mt-6 space-y-3">
             {positions.slice(0, 4).map((p, idx) => (
               <div key={p.assetId} className="flex items-center justify-between text-sm">
                 <div className="flex items-center gap-2">
                   <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }}></div>
                   <span className="text-slate-300">{coins[p.assetId]?.name}</span>
                 </div>
                 <span className="text-white font-medium">{p.allocationPercent.toFixed(1)}%</span>
               </div>
             ))}
          </div>
        </div>
      </div>

      {/* Invested Assets Table - NEW */}
      <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-700">
           <h3 className="text-lg font-bold text-white">Invested Assets</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-6 py-4 text-left">Ticker</th>
                <th className="px-6 py-4 text-right">Price</th>
                <th className="px-6 py-4 text-right">Invested</th>
                <th className="px-6 py-4 text-right">Avg. Price</th>
                <th className="px-6 py-4 text-right">P/L ($)</th>
                <th className="px-6 py-4 text-right">P/L (%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {positions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                    No assets found.
                  </td>
                </tr>
              ) : positions.map((pos) => {
                const coin = coins[pos.assetId];
                return (
                  <tr key={pos.assetId} className="hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <img src={coin?.image} alt={coin?.name} className="w-8 h-8 rounded-full" />
                        <div>
                          <div className="font-bold text-white">{coin?.symbol}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-slate-300">
                      ${coin?.currentPrice.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-slate-300">
                      ${pos.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-slate-300">
                      ${pos.averageBuyPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <span className={`font-bold ${pos.unrealizedPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {pos.unrealizedPnL >= 0 ? '+' : ''}${Math.abs(pos.unrealizedPnL).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                       <span className={`flex items-center justify-end text-xs font-bold px-2 py-1 rounded ${pos.unrealizedPnLPercent >= 0 ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                          {pos.unrealizedPnLPercent >= 0 ? <ArrowUpRight size={14} className="mr-1" /> : <ArrowDownRight size={14} className="mr-1" />}
                          {Math.abs(pos.unrealizedPnLPercent).toFixed(2)}%
                       </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// 5. Holdings List Component
const HoldingsTable = ({ positions, coins }: { positions: PortfolioPosition[], coins: Record<string, CoinData> }) => {
  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-white">Your Assets</h2>
      </div>
      <div className="bg-slate-800 border border-slate-700 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wider font-semibold">
              <tr>
                <th className="px-6 py-4 text-left">Asset</th>
                <th className="px-6 py-4 text-right">Price</th>
                <th className="px-6 py-4 text-right">Balance</th>
                <th className="px-6 py-4 text-right">Value</th>
                <th className="px-6 py-4 text-right">Avg. Cost</th>
                <th className="px-6 py-4 text-right">PnL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {positions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                    No assets found. Add a transaction to get started.
                  </td>
                </tr>
              ) : positions.map((pos) => {
                const coin = coins[pos.assetId];
                return (
                  <tr key={pos.assetId} className="hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <img src={coin?.image} alt={coin?.name} className="w-8 h-8 rounded-full" />
                        <div>
                          <div className="font-bold text-white">{coin?.name}</div>
                          <div className="text-xs text-slate-400">{coin?.symbol}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-slate-300">
                      ${coin?.currentPrice.toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-white font-medium">
                      {pos.totalAmount.toLocaleString()} {coin?.symbol}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-white font-bold">
                      ${pos.currentValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                     <td className="px-6 py-4 whitespace-nowrap text-right text-slate-400">
                      ${pos.averageBuyPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className={`flex flex-col items-end ${pos.unrealizedPnL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        <span className="font-bold">{pos.unrealizedPnL >= 0 ? '+' : ''}${Math.abs(pos.unrealizedPnL).toLocaleString()}</span>
                        <span className="text-xs flex items-center bg-current/10 px-1.5 py-0.5 rounded mt-1">
                          {pos.unrealizedPnLPercent >= 0 ? <ArrowUpRight size={12} className="mr-0.5" /> : <ArrowDownRight size={12} className="mr-0.5" />}
                          {Math.abs(pos.unrealizedPnLPercent).toFixed(2)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// 6. Transactions List Component
const TransactionList = ({ transactions, coins, onDelete }: { transactions: Transaction[], coins: Record<string, CoinData>, onDelete: (id: string) => void }) => {
  return (
    <div className="p-6 md:p-10 max-w-7xl mx-auto">
      <h2 className="text-2xl font-bold text-white mb-6">Transaction History</h2>
      <div className="space-y-4">
        {transactions.length === 0 ? (
          <div className="text-center text-slate-500 py-10">No transactions recorded.</div>
        ) : [...transactions].reverse().map(tx => (
          <div key={tx.id} className="bg-slate-800 border border-slate-700 p-4 rounded-xl flex items-center justify-between hover:border-slate-600 transition-colors">
            <div className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.type === TransactionType.BUY ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                 {tx.type === TransactionType.BUY ? <ArrowDownRight size={20} /> : <ArrowUpRight size={20} />}
              </div>
              <div>
                <p className="font-bold text-white">{tx.type} {coins[tx.assetId]?.name}</p>
                <p className="text-xs text-slate-400">{tx.date}</p>
              </div>
            </div>
            <div className="text-right flex items-center gap-6">
              <div>
                <p className="text-white font-medium">
                  {tx.type === TransactionType.BUY ? '+' : '-'}{tx.amount} {coins[tx.assetId]?.symbol}
                </p>
                <p className="text-xs text-slate-400">@ ${tx.pricePerUnit.toLocaleString()}</p>
              </div>
              <button 
                onClick={() => onDelete(tx.id)}
                className="text-slate-600 hover:text-red-400 transition-colors p-2"
                title="Delete Transaction"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// --- MAIN APP COMPONENT ---

const App = () => {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [coins, setCoins] = useState<Record<string, CoinData>>(MOCK_COINS);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Initialize with some dummy transactions for demo purposes
  const [transactions, setTransactions] = useState<Transaction[]>([
    { id: '1', type: TransactionType.BUY, assetId: 'bitcoin', amount: 0.5, pricePerUnit: 42000, fee: 0, date: '2023-11-15' },
    { id: '2', type: TransactionType.BUY, assetId: 'ethereum', amount: 5, pricePerUnit: 2200, fee: 0, date: '2023-12-01' },
    { id: '3', type: TransactionType.BUY, assetId: 'solana', amount: 100, pricePerUnit: 25, fee: 0, date: '2023-10-10' },
  ]);

  // Fetch mock market data on mount
  useEffect(() => {
    getCoinData().then(data => setCoins(data));
  }, []);

  // Compute Portfolio Logic (Memoized for performance)
  const portfolio = useMemo(() => {
    const posMap: Record<string, PortfolioPosition> = {};

    // 1. Aggregate Transactions
    transactions.forEach(tx => {
      // Safety check: ensure coin data exists or mock it if missing (edge case)
      if (!coins[tx.assetId]) {
         return; // Skip calculation if asset data is somehow missing
      }

      if (!posMap[tx.assetId]) {
        posMap[tx.assetId] = {
          assetId: tx.assetId,
          totalAmount: 0,
          totalCost: 0,
          averageBuyPrice: 0,
          currentValue: 0,
          unrealizedPnL: 0,
          unrealizedPnLPercent: 0,
          allocationPercent: 0
        };
      }

      const pos = posMap[tx.assetId];

      if (tx.type === TransactionType.BUY) {
        pos.totalAmount += tx.amount;
        pos.totalCost += (tx.amount * tx.pricePerUnit);
      } else if (tx.type === TransactionType.SELL) {
        pos.totalAmount -= tx.amount;
        pos.totalCost -= (tx.amount * pos.averageBuyPrice); // FIFO approximation for cost reduction
      }
      
      // Recalculate average buy price
      pos.averageBuyPrice = pos.totalAmount > 0 ? pos.totalCost / pos.totalAmount : 0;
    });

    // 2. Calculate Market Values
    const positionsArray = Object.values(posMap).filter(p => p.totalAmount > 0); // Remove sold out
    let totalValue = 0;
    let totalCost = 0;

    positionsArray.forEach(pos => {
      const currentPrice = coins[pos.assetId]?.currentPrice || 0;
      pos.currentValue = pos.totalAmount * currentPrice;
      pos.unrealizedPnL = pos.currentValue - pos.totalCost;
      pos.unrealizedPnLPercent = pos.totalCost > 0 ? (pos.unrealizedPnL / pos.totalCost) * 100 : 0;
      
      totalValue += pos.currentValue;
      totalCost += pos.totalCost;
    });

    // 3. Calculate Allocation
    positionsArray.forEach(pos => {
      pos.allocationPercent = totalValue > 0 ? (pos.currentValue / totalValue) * 100 : 0;
    });

    const totalPnL = totalValue - totalCost;
    const totalPnLPercent = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0;
    
    // Simulate day change based on top assets
    const dayChange = positionsArray.reduce((acc, pos) => {
      const changePct = coins[pos.assetId]?.priceChange24h || 0;
      return acc + (pos.currentValue * (changePct / 100));
    }, 0);
    const dayChangePercent = totalValue > 0 ? (dayChange / totalValue) * 100 : 0;

    return {
      positions: positionsArray,
      summary: {
        totalValue,
        totalCost,
        totalPnL,
        totalPnLPercent,
        dayChange,
        dayChangePercent
      }
    };
  }, [transactions, coins]);

  const handleAddTransaction = (txData: Omit<Transaction, 'id'>, newAsset?: CoinData) => {
    // If a new custom asset was created, add it to our coins database first
    if (newAsset) {
      setCoins(prev => ({
        ...prev,
        [newAsset.id]: newAsset
      }));
    }

    const newTx: Transaction = {
      ...txData,
      id: Math.random().toString(36).substr(2, 9)
    };
    setTransactions(prev => [...prev, newTx]);
  };

  const handleDeleteTransaction = (id: string) => {
    setTransactions(prev => prev.filter(t => t.id !== id));
  };

  const handleRefreshPrices = async () => {
    setIsRefreshing(true);
    try {
      const updatedCoins = await updateCoinPrices(coins);
      setCoins(updatedCoins);
    } catch (e) {
      console.error("Failed to update prices", e);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Render Content based on Tab
  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard 
            positions={portfolio.positions} 
            summary={portfolio.summary} 
            coins={coins} 
            onRefreshPrices={handleRefreshPrices}
            isRefreshing={isRefreshing}
          />
        );
      case 'portfolio':
        return <HoldingsTable positions={portfolio.positions} coins={coins} />;
      case 'transactions':
        return <TransactionList transactions={transactions} coins={coins} onDelete={handleDeleteTransaction} />;
      case 'analytics':
        return <AIInsightsPanel positions={portfolio.positions} />;
      default:
        return <Dashboard positions={portfolio.positions} summary={portfolio.summary} coins={coins} onRefreshPrices={handleRefreshPrices} isRefreshing={isRefreshing} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-900 text-slate-50 font-sans overflow-hidden">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      
      <main className="flex-1 md:ml-64 relative flex flex-col h-full overflow-hidden">
        {/* Top Bar Mobile Only mostly */}
        <header className="h-16 bg-slate-900/80 backdrop-blur border-b border-slate-800 flex items-center justify-between px-6 sticky top-0 z-10">
          <h1 className="text-lg font-bold text-white capitalize md:hidden">{activeTab}</h1>
          <div className="flex items-center gap-4 ml-auto">
            <button 
              onClick={() => setIsModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all shadow-lg shadow-indigo-600/20"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">Add Transaction</span>
            </button>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-400 to-indigo-500 border-2 border-slate-900"></div>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto pb-20">
          {renderContent()}
        </div>
      </main>

      <TransactionModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleAddTransaction}
        coins={coins}
      />
    </div>
  );
};

export default App;