// Enums must be exported directly, no 'import type' usage for values
export enum TransactionType {
  BUY = 'BUY',
  SELL = 'SELL',
  TRANSFER_IN = 'TRANSFER_IN',
  TRANSFER_OUT = 'TRANSFER_OUT'
}

export enum AssetCategory {
  COIN = 'COIN',
  TOKEN = 'TOKEN',
  STABLECOIN = 'STABLECOIN'
}

export interface CoinData {
  id: string;
  symbol: string;
  name: string;
  currentPrice: number;
  priceChange24h: number; // Percentage
  image: string;
  category: AssetCategory;
  history: { date: string; value: number }[]; // Mock history for charts
}

export interface Transaction {
  id: string;
  type: TransactionType;
  assetId: string;
  amount: number;
  pricePerUnit: number;
  fee: number;
  date: string;
  notes?: string;
}

export interface PortfolioPosition {
  assetId: string;
  totalAmount: number;
  averageBuyPrice: number;
  currentValue: number;
  totalCost: number;
  unrealizedPnL: number;
  unrealizedPnLPercent: number;
  allocationPercent: number;
}

export interface PortfolioSummary {
  totalValue: number;
  totalCost: number;
  totalPnL: number;
  totalPnLPercent: number;
  dayChange: number;
  dayChangePercent: number;
}

export interface AIAnalysisResult {
  riskScore: number;
  summary: string;
  opportunities: string[];
  risks: string[];
}