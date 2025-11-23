import { CoinData, AssetCategory } from "../types";

// Mock data generator for history (kept for chart visualization)
const generateHistory = (startPrice: number, days: number = 30) => {
  const history = [];
  let currentPrice = startPrice;
  const now = new Date();
  
  for (let i = days; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    
    // Random walk
    const change = (Math.random() - 0.5) * (startPrice * 0.1); 
    currentPrice += change;
    if (currentPrice < 0) currentPrice = 0.01;

    history.push({
      date: date.toISOString().split('T')[0],
      value: Number(currentPrice.toFixed(2))
    });
  }
  return history;
};

// Helper to create a new asset on the fly
export const createNewAsset = (name: string, symbol: string, price: number): CoinData => {
  return {
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    symbol: symbol.toUpperCase(),
    name: name,
    currentPrice: price,
    priceChange24h: 0,
    image: `https://ui-avatars.com/api/?name=${symbol}&background=6366f1&color=fff&rounded=true&bold=true`,
    category: AssetCategory.TOKEN,
    history: generateHistory(price)
  };
};

// Initial Mock Data (Used for first paint before API load)
export const MOCK_COINS: Record<string, CoinData> = {
  bitcoin: {
    id: 'bitcoin',
    symbol: 'BTC',
    name: 'Bitcoin',
    currentPrice: 64230.50,
    priceChange24h: 2.4,
    category: AssetCategory.COIN,
    image: 'https://cryptologos.cc/logos/bitcoin-btc-logo.png',
    history: generateHistory(62000)
  },
  ethereum: {
    id: 'ethereum',
    symbol: 'ETH',
    name: 'Ethereum',
    currentPrice: 3450.20,
    priceChange24h: -1.2,
    category: AssetCategory.COIN,
    image: 'https://cryptologos.cc/logos/ethereum-eth-logo.png',
    history: generateHistory(3500)
  },
  solana: {
    id: 'solana',
    symbol: 'SOL',
    name: 'Solana',
    currentPrice: 145.80,
    priceChange24h: 5.7,
    category: AssetCategory.COIN,
    image: 'https://cryptologos.cc/logos/solana-sol-logo.png',
    history: generateHistory(130)
  },
  tether: {
    id: 'tether',
    symbol: 'USDT',
    name: 'Tether',
    currentPrice: 1.00,
    priceChange24h: 0.01,
    category: AssetCategory.STABLECOIN,
    image: 'https://cryptologos.cc/logos/tether-usdt-logo.png',
    history: generateHistory(1)
  },
  chainlink: {
    id: 'chainlink',
    symbol: 'LINK',
    name: 'Chainlink',
    currentPrice: 18.40,
    priceChange24h: 1.5,
    category: AssetCategory.TOKEN,
    image: 'https://cryptologos.cc/logos/chainlink-link-logo.png',
    history: generateHistory(17)
  }
};

export const getCoinData = async (): Promise<Record<string, CoinData>> => {
  // Simulate network latency for initial load
  return new Promise((resolve) => {
    setTimeout(() => resolve(MOCK_COINS), 500);
  });
};

// Function to update prices using CoinGecko API (Supports Frontend Calls)
export const updateCoinPrices = async (currentCoins: Record<string, CoinData>): Promise<Record<string, CoinData>> => {
  // CoinGecko allows client-side requests. We use the IDs from our coin objects.
  const ids = Object.keys(currentCoins).join(',');

  try {
    console.log("Fetching real-time prices from CoinGecko...");
    
    const response = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`
    );

    if (!response.ok) {
      throw new Error(`API Error: ${response.status}`);
    }

    const data = await response.json();
    const newCoins = { ...currentCoins };

    // Update prices from API response
    Object.keys(newCoins).forEach(coinId => {
      const marketData = data[coinId];
      if (marketData) {
        newCoins[coinId] = {
          ...newCoins[coinId],
          currentPrice: marketData.usd,
          priceChange24h: marketData.usd_24h_change
        };
      }
    });

    console.log("Prices updated successfully.");
    return newCoins;

  } catch (error) {
    console.error("CoinGecko fetch failed:", error);
    
    // Fallback: Simulate live market movement ONLY if API fails (e.g. Rate Limit)
    // This ensures the app doesn't crash on network error
    const simulatedCoins = { ...currentCoins };
    Object.keys(simulatedCoins).forEach(key => {
      const coin = simulatedCoins[key];
      const volatility = 0.01; 
      const change = 1 + (Math.random() * volatility * 2 - volatility);
      
      coin.currentPrice = coin.currentPrice * change;
      coin.priceChange24h = coin.priceChange24h + (Math.random() * 0.5 - 0.25);
    });

    return simulatedCoins;
  }
};