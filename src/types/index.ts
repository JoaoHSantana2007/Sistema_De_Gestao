export interface Product {
  id: string;
  code: string;
  name: string;
  quantity: number;
  price: number;
  isActive: boolean;
}

export interface Seller {
  id: string;
  name: string;
  totalSales: number;
  totalValue: number;
  lastPaidValue: number;
  isActive: boolean;
}

export interface Manufacturer {
  id: string;
  name: string;
  totalProductions: number;
  daysWorked: number;
  daysPaid: number;
  isActive: boolean;
}

export interface Place {
  id: string;
  name: string;
  isActive: boolean;
}

export interface Sale {
  id: string;
  sellerId: string;
  productId: string;
  quantity: number;
  unitPrice?: number;
  totalValue: number;
  placeId: string | null;
  placeName?: string;
  isWithdrawal?: boolean;
  responsibleName?: string;
  date: string;
}

export interface Production {
  id: string;
  manufacturerId: string;
  productId: string;
  quantity: number;
  date: string;
}

export interface FinancialMetrics {
  totalRevenue: number;
  manufacturersCost: number;
  profit: number;
  reinforcementFund: number;
  investments: number;
  daniel: number;
  danielMom: number;
  sellerCommission: number;
  operationalCost: number;
}

export interface MaterialItem {
  id: string;
  name: string;
  value: number;
  date: string;
}

export interface ProfitItem {
  id: string;
  name: string;
  value: number;
  date: string;
  category: ProfitCategory;
}

export type ProfitCategory = 'reinforcement' | 'investments' | 'daniel' | 'danielMom' | 'operationalExpenses';

export type FinancialHistoryType =
  | 'receita'
  | 'lucro'
  | 'material'
  | 'transferencia'
  | 'ajuste';

export type FinancialHistoryFlow = 'in' | 'out' | 'transfer';

export interface FinancialHistoryEntry {
  id: string;
  type: FinancialHistoryType;
  title: string;
  description?: string;
  value: number;
  flow: FinancialHistoryFlow;
  date: string;
}

export type StockStatus = 'normal' | 'low' | 'critical';

export const getStockStatus = (quantity: number): StockStatus => {
  if (quantity <= 5) return 'critical';
  if (quantity <= 10) return 'low';
  return 'normal';
};

export const DEFAULT_PLACES = [
  'Lugar 01',
  'Lugar 02',
  'Lugar 03',
  'Lugar 04',
  'Lugar 05',
];

export const PRDUTO_TYPES = [
  { id: '1', code: 'DIN001', name: 'Prduto 01', price: 6.00 },
  { id: '2', code: 'DIN002', name: 'Prduto 02', price: 6.00 },
  { id: '3', code: 'DIN003', name: 'Prduto 03', price: 6.00 },
  { id: '4', code: 'DIN004', name: 'Prduto 04', price: 6.00 },
  { id: '5', code: 'DIN005', name: 'Prduto 05', price: 6.00 },
];
