import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { supabase } from '@/lib/supabase';
import { Product, Seller, Manufacturer, Place, Sale, Production, FinancialMetrics, MaterialItem, ProfitItem, ProfitCategory, FinancialHistoryEntry } from '@/types';
import { useAuth } from '@/contexts/AuthContext';

interface AppContextType {
  // Products/Stock
  products: Product[];
  addProduct: (code: string, name: string, price: number) => Promise<boolean>;
  toggleProductStatus: (productId: string) => Promise<void>;
  removeProduct: (productId: string) => Promise<boolean>;
  addStock: (productId: string, quantity: number) => Promise<void>;
  removeStock: (productId: string, quantity: number) => Promise<boolean>;
  removeStockAndAddRevenue: (productId: string, quantity: number, options: { placeId: string; responsibleName: string; }) => Promise<boolean>;
  addStockBatch: (items: Record<string, number>) => Promise<void>;
  removeStockBatchAndAddRevenue: (items: Record<string, number>, options: { placeId: string; responsibleName: string; }) => Promise<boolean>;

  // Locais
  places: Place[];
  addPlace: (name: string) => Promise<boolean>;
  togglePlaceStatus: (id: string) => Promise<void>;
  removePlace: (placeId: string) => Promise<void>;
  
  // Sellers
  sellers: Seller[];
  addSeller: (name: string) => Promise<void>;
  toggleSellerStatus: (id: string) => Promise<void>;
  paySeller: (id: string) => Promise<void>;
  
  // Manufacturers
  manufacturers: Manufacturer[];
  addManufacturer: (name: string) => Promise<void>;
  toggleManufacturerStatus: (id: string) => Promise<void>;
  payManufacturer: (id: string) => Promise<void>;
  
  // Sales
  sales: Sale[];
  addSale: (sellerId: string, productId: string, quantity: number, place: string) => Promise<boolean>;
  addSaleBatch: (sellerId: string, place: string, items: Record<string, number>) => Promise<boolean>;
  clearSalesHistory: () => Promise<void>;
  
  // Productions
  productions: Production[];
  addProduction: (manufacturerId: string, productId: string, quantity: number) => Promise<void>;
  addProductionBatch: (manufacturerId: string, items: Record<string, number>) => Promise<void>;
  clearProductionHistory: () => Promise<boolean>;
  
  // Financial
  financialMetrics: FinancialMetrics;
  clearFinancialMetrics: () => Promise<void>;
  updateFinancialMetrics: () => void;
  resetFinancialMetricsOnly: () => Promise<void>;
  clearMaterialItems: () => Promise<void>;
  clearProfitItems: () => Promise<void>;
  clearResumoMetrics: () => Promise<void>;
  clearLucroMetrics: () => Promise<void>;
  clearMaterialMetrics: () => Promise<void>;

  // Caixa de Material (controle separado)
  materialItems: MaterialItem[];
  addMaterialItem: (name: string, value: number) => Promise<void>;
  // Reforço de orçamento do Material
  materialBudgetExtra: number;
  materialSpentArchive: number;
  transferInvestmentsToMaterial: (name: string, value: number) => Promise<boolean>;

  // Lucros (controle separado)
  profitItems: ProfitItem[];
  addProfitItem: (name: string, value: number, category: ProfitCategory) => Promise<void>;
  profitSpentArchiveByCategory: Record<ProfitCategory, number>;

  // Histórico financeiro (persistente)
  financialHistory: FinancialHistoryEntry[];
  clearFinancialHistory: () => Promise<void>;

  // Sync status
  isLoadingRemote: boolean;
  syncError: string | null;
  reloadFromSupabase: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { session, loading: authLoading } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [manufacturers, setManufacturers] = useState<Manufacturer[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [productions, setProductions] = useState<Production[]>([]);
  const [materialItems, setMaterialItems] = useState<MaterialItem[]>([]);
  const [profitItems, setProfitItems] = useState<ProfitItem[]>([]);
  const [manualRevenue, setManualRevenue] = useState(0);
  const [materialBudgetExtra, setMaterialBudgetExtra] = useState(0);
  const [materialSpentArchive, setMaterialSpentArchive] = useState(0);
  const [profitSpentArchiveByCategory, setProfitSpentArchiveByCategory] = useState<Record<ProfitCategory, number>>({
    reinforcement: 0,
    investments: 0,
    daniel: 0,
    danielMom: 0,
    operationalExpenses: 0,
  });
  const [financialHistory, setFinancialHistory] = useState<FinancialHistoryEntry[]>([]);
  const [isLoadingRemote, setIsLoadingRemote] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  const profitCategoryTitle: Record<ProfitCategory, string> = {
    reinforcement: 'Caixa de Reforço',
    investments: 'Investimentos',
    daniel: 'Daniel',
    danielMom: 'Maria Alzira',
    operationalExpenses: 'Despesas Operacionais',
  };

  const mapProducts = (rows: any[]): Product[] => rows.map(row => ({
    id: row.id,
    code: row.code,
    name: row.name,
    price: Number(row.price ?? 0),
    quantity: Number(row.quantity ?? 0),
    isActive: Boolean(row.is_active),
  }));

  const mapPlaces = (rows: any[]): Place[] => rows.map(row => ({
    id: row.id,
    name: row.name,
    isActive: Boolean(row.is_active),
  }));

  const mapSellers = (rows: any[]): Seller[] => rows.map(row => ({
    id: row.id,
    name: row.name,
    totalSales: 0, // recalculated after loading sales
    totalValue: Number(row.total_value ?? 0),
    lastPaidValue: Number(row.last_paid_value ?? 0),
    isActive: Boolean(row.is_active),
  }));

  const mapManufacturers = (rows: any[]): Manufacturer[] => rows.map(row => ({
    id: row.id,
    name: row.name,
    isActive: Boolean(row.is_active),
    totalProductions: Number(row.total_productions ?? 0),
    daysWorked: Number(row.days_worked ?? 0),
    daysPaid: Number(row.days_paid ?? 0),
  }));

  const mapMaterialItems = (rows: any[]): MaterialItem[] => rows.map(row => ({
    id: row.id,
    name: row.name,
    value: Number(row.value ?? 0),
    date: row.date,
  }));

  const normalizeProfitCategory = (category: unknown): ProfitCategory => {
    const value = String(category ?? '').trim();
    if (value === 'reinforcement') return 'reinforcement';
    if (value === 'investments') return 'investments';
    if (value === 'daniel') return 'daniel';
    if (value === 'danielMom') return 'danielMom';
    if (value === 'operationalExpenses' || value === 'operational_expenses') return 'operationalExpenses';
    return 'reinforcement';
  };

  const mapProfitItems = (rows: any[]): ProfitItem[] => rows.map(row => ({
    id: row.id,
    name: row.name,
    value: Number(row.value ?? 0),
    category: normalizeProfitCategory(row.category),
    date: row.date,
  }));

  const mapFinancialHistory = (rows: any[]): FinancialHistoryEntry[] => rows.map(row => ({
    id: row.id,
    type: row.type,
    title: row.title,
    description: row.description ?? undefined,
    value: Number(row.value ?? 0),
    flow: row.flow,
    date: row.date,
  }));

  const requireUserId = async (silent = false): Promise<string | null> => {
    const userId = session?.user?.id ?? null;
    if (!userId && !silent && !authLoading) {
      setSyncError('Usuário não autenticado');
    }
    return userId;
  };

  const toDbProfitCategory = (category: ProfitCategory) =>
    category === 'operationalExpenses' ? 'operational_expenses' : category;

  const reloadFromSupabase = async () => {
    setIsLoadingRemote(true);
    setSyncError(null);
    try {
      const userId = await requireUserId(true);
      if (!userId) {
        setProducts([]);
        setPlaces([]);
        setSellers([]);
        setManufacturers([]);
        setSales([]);
        setProductions([]);
        setMaterialItems([]);
        setProfitItems([]);
        setFinancialHistory([]);
        setManualRevenue(0);
        setMaterialBudgetExtra(0);
        setMaterialSpentArchive(0);
        setProfitSpentArchiveByCategory({
          reinforcement: 0,
          investments: 0,
          daniel: 0,
          danielMom: 0,
          operationalExpenses: 0,
        });
        return;
      }

      const [productsRes, placesRes, sellersRes, manufacturersRes, salesRes, productionsRes, materialRes, profitRes, historyRes] = await Promise.all([
        supabase.from('products').select('*').or(`user_id.eq.${userId},user_id.is.null`).order('created_at', { ascending: true }),
        supabase.from('places').select('*').or(`user_id.eq.${userId},user_id.is.null`).order('created_at', { ascending: true }),
        supabase.from('sellers').select('*').or(`user_id.eq.${userId},user_id.is.null`).order('created_at', { ascending: true }),
        supabase.from('manufacturers').select('*').or(`user_id.eq.${userId},user_id.is.null`).order('created_at', { ascending: true }),
        supabase.from('sales').select('*').or(`user_id.eq.${userId},user_id.is.null`).order('created_at', { ascending: true }),
        supabase.from('productions').select('*').or(`user_id.eq.${userId},user_id.is.null`).order('created_at', { ascending: true }),
        supabase.from('material_items').select('*').or(`user_id.eq.${userId},user_id.is.null`).order('date', { ascending: false }),
        supabase.from('profit_items').select('*').or(`user_id.eq.${userId},user_id.is.null`).order('date', { ascending: false }),
        supabase.from('financial_history').select('*').or(`user_id.eq.${userId},user_id.is.null`).order('date', { ascending: false }),
      ]);

      const queryErrors = [
        productsRes.error,
        placesRes.error,
        sellersRes.error,
        manufacturersRes.error,
        salesRes.error,
        productionsRes.error,
        materialRes.error,
        profitRes.error,
        historyRes.error,
      ].filter(Boolean);

      if (queryErrors.length > 0) {
        throw new Error(queryErrors.map(err => err!.message).join(' | '));
      }

      const productsData = mapProducts(productsRes.data ?? []);
      const placesData = mapPlaces(placesRes.data ?? []);
      const sellersData = mapSellers(sellersRes.data ?? []);
      const manufacturersData = mapManufacturers(manufacturersRes.data ?? []);
      const materialData = mapMaterialItems(materialRes.data ?? []);
      const profitData = mapProfitItems(profitRes.data ?? []);
      const historyData = mapFinancialHistory(historyRes.data ?? []);

      const placeIndex = new Map(placesData.map(p => [p.id, p.name] as const));

      const salesData: Sale[] = (salesRes.data ?? []).map((row: any) => {
        const quantity = Number(row.quantity ?? 0);
        const totalValue = Number(row.total_value ?? 0);
        const product = productsData.find(p => p.id === row.product_id);
        const unitPrice = quantity > 0 ? totalValue / quantity : product?.price;
        return {
          id: row.id,
          sellerId: row.seller_id ?? '',
          productId: row.product_id ?? '',
          quantity,
          unitPrice: unitPrice ?? 0,
          totalValue,
          placeId: row.place_id ?? null,
          placeName: row.place_id ? placeIndex.get(row.place_id) : undefined,
          isWithdrawal: Boolean(row.is_withdrawal),
          responsibleName: row.responsible_name ?? undefined,
          date: row.date,
        };
      });

      const productionsData: Production[] = (productionsRes.data ?? []).map((row: any) => ({
        id: row.id,
        manufacturerId: row.manufacturer_id ?? '',
        productId: row.product_id ?? '',
        quantity: Number(row.quantity ?? 0),
        date: row.date,
      }));

      // Recalcular totalSales e totalValue dos vendedores a partir das vendas
      const sellerTotals = new Map<string, { totalSales: number; totalValue: number }>();
      salesData.forEach(sale => {
        if (sale.isWithdrawal) return;
        const prev = sellerTotals.get(sale.sellerId) ?? { totalSales: 0, totalValue: 0 };
        sellerTotals.set(sale.sellerId, {
          totalSales: prev.totalSales + sale.quantity,
          totalValue: prev.totalValue + sale.totalValue,
        });
      });

      const sellersWithTotals = sellersData.map(s => {
        const totals = sellerTotals.get(s.id) ?? { totalSales: 0, totalValue: 0 };
        return { ...s, totalSales: totals.totalSales, totalValue: totals.totalValue };
      });

      // Reforços/archives não existem como colunas; mantemos 0 até termos origem no DB
      setProducts(productsData);
      setPlaces(placesData);
      setSellers(sellersWithTotals);
      setManufacturers(manufacturersData);
      setSales(salesData);
      setProductions(productionsData);
      setMaterialItems(materialData);
      setProfitItems(profitData);
      setFinancialHistory(historyData);
      setMaterialBudgetExtra(0);
      setMaterialSpentArchive(0);
      setProfitSpentArchiveByCategory({
        reinforcement: 0,
        investments: 0,
        daniel: 0,
        danielMom: 0,
        operationalExpenses: 0,
      });

      const manualFromHistory = historyData
        .filter(h => h.type === 'receita' && h.description === 'Entrada direta no faturamento')
        .reduce((acc, h) => acc + h.value, 0);
      setManualRevenue(manualFromHistory);

      recalcFinancial(salesData, manufacturersData, manualFromHistory);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar dados do Supabase';
      setSyncError(message);
    } finally {
      setIsLoadingRemote(false);
    }
  };

  useEffect(() => {
    if (authLoading) return;

    if (!session) {
      setProducts([]);
      setPlaces([]);
      setSellers([]);
      setManufacturers([]);
      setSales([]);
      setProductions([]);
      setMaterialItems([]);
      setProfitItems([]);
      setFinancialHistory([]);
      setManualRevenue(0);
      setMaterialBudgetExtra(0);
      setMaterialSpentArchive(0);
      setProfitSpentArchiveByCategory({
        reinforcement: 0,
        investments: 0,
        daniel: 0,
        danielMom: 0,
        operationalExpenses: 0,
      });
      setFinancialMetrics(calculateFinancialMetrics(0, 0, 0, 0));
      setSyncError(null);
      setIsLoadingRemote(false);
      return;
    }

    reloadFromSupabase();
  }, [authLoading, session?.user?.id]);

  const pushHistory = async (
    entry: Omit<FinancialHistoryEntry, 'id' | 'date' | 'created_at'> & { date?: string },
  ) => {
    const userId = await requireUserId();
    if (!userId) return;

    const payload = {
      type: entry.type,
      title: entry.title,
      description: entry.description ?? null,
      value: entry.value,
      flow: entry.flow,
      date: entry.date ?? new Date().toISOString(),
      user_id: userId,
    };

    const { data, error } = await supabase
      .from('financial_history')
      .insert(payload)
      .select()
      .single();

    if (error) {
      setSyncError(error.message);
      return;
    }

    const newEntry: FinancialHistoryEntry = {
      id: data.id,
      type: data.type,
      title: data.title,
      description: data.description ?? undefined,
      value: Number(data.value),
      flow: data.flow,
      date: data.date,
    };

    setFinancialHistory(prev => [newEntry, ...prev]);
  };

  const clearFinancialHistory = async () => {
    const userId = await requireUserId();
    if (!userId) return;

    const { error } = await supabase.from('financial_history').delete().eq('user_id', userId);
    if (error) {
      setSyncError(error.message);
      return;
    }
    setFinancialHistory([]);
  };

  const addProduct = async (code: string, name: string, price: number): Promise<boolean> => {
    const userId = await requireUserId();
    if (!userId) return false;

    const trimmedCode = code.trim().toUpperCase();
    const trimmedName = name.trim();

    if (!trimmedCode || !trimmedName) return false;
    if (!Number.isFinite(price) || price <= 0) return false;

    const codeAlreadyExists = products.some(
      p => p.code.trim().toUpperCase() === trimmedCode
    );
    if (codeAlreadyExists) return false;

    const { data, error } = await supabase
      .from('products')
      .insert({ code: trimmedCode, name: trimmedName, price, quantity: 0, is_active: true, user_id: userId })
      .select()
      .single();

    if (error) {
      setSyncError(error.message);
      return false;
    }

    const newProduct: Product = {
      id: data.id,
      code: data.code,
      name: data.name,
      quantity: data.quantity ?? 0,
      price: Number(data.price ?? price),
      isActive: Boolean(data.is_active),
    };

    setProducts(prev => [...prev, newProduct]);
    return true;
  };

  const toggleProductStatus = async (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const nextStatus = !product.isActive;
    setProducts(prev => prev.map(p => (p.id === productId ? { ...p, isActive: nextStatus } : p)));
    const { error } = await supabase
      .from('products')
      .update({ is_active: nextStatus })
      .eq('id', productId);
    if (error) setSyncError(error.message);
  };

  const removeProduct = async (productId: string): Promise<boolean> => {
    const product = products.find(p => p.id === productId);
    if (!product) return false;
    if (product.quantity > 0) return false;

    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (error) {
      setSyncError(error.message);
      return false;
    }

    setProducts(prev => prev.filter(p => p.id !== productId));
    return true;
  };

  const calculateFinancialMetrics = (
    sellerRevenue: number,
    withdrawalRevenue: number,
    manualRevenueValue: number,
    totalDaysWorked: number,
  ) => {
    const manufacturersCost = totalDaysWorked * 35; // R$35 por dia trabalhado

    // Nova regra:
    // 40% do faturamento → Caixa de Material (operationalCost)
    // 60% do faturamento → Caixa de Lucro, dividido em:
    //   50% Investimentos, 20% Reforço, 15% Daniel, 15% Mãe do Daniel
    // Descontar fabricantes e comissão de vendedores antes da divisão
    // Observação: retiradas não pagam comissão de vendedores.
    const safeSellerRevenue = Math.max(0, sellerRevenue);
    const safeWithdrawalRevenue = Math.max(0, withdrawalRevenue);
    const safeManualRevenue = Math.max(0, manualRevenueValue);

    const totalRevenue = safeSellerRevenue + safeWithdrawalRevenue + safeManualRevenue;

    const operationalCost = totalRevenue * 0.40;
    const profitPool = totalRevenue * 0.60;
    const sellerCommission = safeSellerRevenue * 0.1167;

    const profitBase = profitPool - manufacturersCost - sellerCommission;
    const profit = Math.max(0, profitBase);

    return {
      totalRevenue,
      manufacturersCost,
      profit,
      reinforcementFund: profit * 0.20,
      investments: profit * 0.50,
      daniel: profit * 0.15,
      danielMom: profit * 0.15,
      sellerCommission,
      operationalCost,
    };
  };

  const [financialMetrics, setFinancialMetrics] = useState<FinancialMetrics>(
    calculateFinancialMetrics(0, 0, 0, 0)
  );

  const recalcFinancial = (
    nextSales: Sale[] = sales,
    nextManufacturers: Manufacturer[] = manufacturers,
    nextManualRevenue: number = manualRevenue,
  ) => {
    const sellerRevenue = getSellerRevenue(nextSales);
    const withdrawalRevenue = getWithdrawalRevenue(nextSales);
    const totalDaysWorked = nextManufacturers.reduce((acc, m) => acc + m.daysWorked, 0);
    setFinancialMetrics(calculateFinancialMetrics(sellerRevenue, withdrawalRevenue, nextManualRevenue, totalDaysWorked));
  };

  const getSellerRevenue = (list: Sale[] = sales) =>
    list.filter(s => !s.isWithdrawal).reduce((acc, s) => acc + s.totalValue, 0);

  const getWithdrawalRevenue = (list: Sale[] = sales) =>
    list.filter(s => s.isWithdrawal).reduce((acc, s) => acc + s.totalValue, 0);

  const addStock = async (productId: string, quantity: number) => {
    await addStockBatch({ [productId]: quantity });
  };

  const addPlace = async (name: string): Promise<boolean> => {
    const userId = await requireUserId();
    if (!userId) return false;

    const trimmedName = name.trim();
    if (!trimmedName) return false;

    const exists = places.some(p => p.name.trim().toLowerCase() === trimmedName.toLowerCase());
    if (exists) return false;

    const { data, error } = await supabase
      .from('places')
      .insert({ name: trimmedName, is_active: true, user_id: userId })
      .select()
      .single();

    if (error) {
      setSyncError(error.message);
      return false;
    }

    const newPlace: Place = {
      id: data.id,
      name: data.name,
      isActive: Boolean(data.is_active),
    };

    setPlaces(prev => [...prev, newPlace]);
    return true;
  };

  const togglePlaceStatus = async (id: string) => {
    const place = places.find(p => p.id === id);
    if (!place) return;
    const nextStatus = !place.isActive;
    setPlaces(prev => prev.map(p => (p.id === id ? { ...p, isActive: nextStatus } : p)));
    const { error } = await supabase.from('places').update({ is_active: nextStatus }).eq('id', id);
    if (error) setSyncError(error.message);
  };

  const removePlace = async (placeId: string) => {
    const { error } = await supabase.from('places').delete().eq('id', placeId);
    if (error) {
      setSyncError(error.message);
      return;
    }
    setPlaces(prev => prev.filter(p => p.id !== placeId));
  };

  const addStockBatch = async (items: Record<string, number>) => {
    const entries = Object.entries(items).filter(([, q]) => q > 0);
    if (entries.length === 0) return;

    const updates: Array<Promise<any>> = [];

    setProducts(prev => prev.map(p => {
      const addQty = items[p.id] ?? 0;
      if (addQty > 0) {
        updates.push(
          (async () =>
            await supabase
              .from('products')
              .update({ quantity: p.quantity + addQty })
              .eq('id', p.id)
          )()
        );
        return { ...p, quantity: p.quantity + addQty };
      }
      return p;
    }));

    const results = await Promise.all(updates);
    const failed = results.find(r => r.error);
    if (failed?.error) setSyncError(failed.error.message);
  };

  const removeStock = async (productId: string, quantity: number): Promise<boolean> => {
    const product = products.find(p => p.id === productId);
    if (!product || product.quantity < quantity) return false;
    const nextQty = product.quantity - quantity;
    setProducts(prev => prev.map(p => p.id === productId ? { ...p, quantity: nextQty } : p));
    const { error } = await supabase.from('products').update({ quantity: nextQty }).eq('id', productId);
    if (error) {
      setSyncError(error.message);
      return false;
    }
    return true;
  };

  const removeStockAndAddRevenue = async (
    productId: string,
    quantity: number,
    options: { placeId: string; responsibleName: string },
  ): Promise<boolean> => {
    return removeStockBatchAndAddRevenue({ [productId]: quantity }, options);
  };

  const removeStockBatchAndAddRevenue = async (
    items: Record<string, number>,
    options: { placeId: string; responsibleName: string },
  ): Promise<boolean> => {
    const userId = await requireUserId();
    if (!userId) return false;

    const entries = Object.entries(items).filter(([, q]) => q > 0);
    if (entries.length === 0) return false;

    const place = places.find(p => p.id === options.placeId);
    const responsibleName = options.responsibleName.trim();
    if (!place || !responsibleName) return false;

    for (const [productId, qty] of entries) {
      const product = products.find(p => p.id === productId);
      if (!product || product.quantity < qty) return false;
    }

    const date = new Date().toISOString();

    const salesPayload = entries.map(([productId, qty]) => {
      const product = products.find(p => p.id === productId)!;
      const totalValue = product.price * qty;
      return {
        seller_id: null,
        product_id: productId,
        place_id: place.id,
        quantity: qty,
        total_value: totalValue,
        is_withdrawal: true,
        responsible_name: responsibleName,
        date,
        user_id: userId,
      };
    });

    const { data, error } = await supabase
      .from('sales')
      .insert(salesPayload)
      .select();

    if (error) {
      setSyncError(error.message);
      return false;
    }

    const insertedSales: Sale[] = (data ?? []).map((row: any) => {
      const totalValue = Number(row.total_value ?? 0);
      const quantity = Number(row.quantity ?? 0);
      const product = products.find(p => p.id === row.product_id);
      const unitPrice = quantity > 0 ? totalValue / quantity : product?.price;
      return {
        id: row.id,
        sellerId: row.seller_id ?? '',
        productId: row.product_id ?? '',
        quantity,
        unitPrice: unitPrice ?? 0,
        totalValue,
        placeId: row.place_id ?? null,
        placeName: place.name,
        isWithdrawal: true,
        responsibleName,
        date: row.date,
      };
    });

    const updates: Array<Promise<any>> = [];

    setProducts(prev => prev.map(p => {
      const removeQty = items[p.id] ?? 0;
      if (removeQty > 0) {
        updates.push(
          (async () =>
            await supabase
              .from('products')
              .update({ quantity: p.quantity - removeQty })
              .eq('id', p.id)
          )()
        );
        return { ...p, quantity: p.quantity - removeQty };
      }
      return p;
    }));

    const results = await Promise.all(updates);
    const failed = results.find(r => r.error);
    if (failed?.error) {
      setSyncError(failed.error.message);
      return false;
    }

    setSales(prev => [...prev, ...insertedSales]);

    const totalValue = insertedSales.reduce((acc, s) => acc + s.totalValue, 0);

    await pushHistory({
      type: 'receita',
      title: 'Retirada registrada',
      description: `${responsibleName} — ${place.name}`,
      value: totalValue,
      flow: 'in',
      date,
    });

    if (totalValue > 0) updateFinancialMetricsWithWithdrawal(totalValue);

    return true;
  };

  const addSeller = async (name: string) => {
    const userId = await requireUserId();
    if (!userId) return;

    const trimmed = name.trim();
    if (!trimmed) return;
    const { data, error } = await supabase
      .from('sellers')
      .insert({ name: trimmed, is_active: true, total_value: 0, last_paid_value: 0, user_id: userId })
      .select()
      .single();
    if (error) {
      setSyncError(error.message);
      return;
    }
    const newSeller: Seller = {
      id: data.id,
      name: data.name,
      totalSales: 0,
      totalValue: Number(data.total_value ?? 0),
      lastPaidValue: Number(data.last_paid_value ?? 0),
      isActive: Boolean(data.is_active),
    };
    setSellers(prev => [...prev, newSeller]);
  };

  const paySeller = async (id: string) => {
    const seller = sellers.find(s => s.id === id);
    if (!seller) return;
    const { error } = await supabase
      .from('sellers')
      .update({ last_paid_value: seller.totalValue })
      .eq('id', id);
    if (error) {
      setSyncError(error.message);
      return;
    }
    setSellers(prev => prev.map(s =>
      s.id === id ? { ...s, lastPaidValue: s.totalValue } : s
    ));
  };

  const toggleSellerStatus = async (id: string) => {
    const seller = sellers.find(s => s.id === id);
    if (!seller) return;
    const nextStatus = !seller.isActive;
    const { error } = await supabase.from('sellers').update({ is_active: nextStatus }).eq('id', id);
    if (error) {
      setSyncError(error.message);
      return;
    }
    setSellers(prev => prev.map(s => 
      s.id === id ? { ...s, isActive: nextStatus } : s
    ));
  };

  const addManufacturer = async (name: string) => {
    const userId = await requireUserId();
    if (!userId) return;

    const trimmed = name.trim();
    if (!trimmed) return;
    const { data, error } = await supabase
      .from('manufacturers')
      .insert({ name: trimmed, is_active: true, days_worked: 0, days_paid: 0, total_productions: 0, user_id: userId })
      .select()
      .single();
    if (error) {
      setSyncError(error.message);
      return;
    }
    const newManufacturer: Manufacturer = {
      id: data.id,
      name: data.name,
      isActive: Boolean(data.is_active),
      totalProductions: Number(data.total_productions ?? 0),
      daysWorked: Number(data.days_worked ?? 0),
      daysPaid: Number(data.days_paid ?? 0),
    };
    setManufacturers(prev => [...prev, newManufacturer]);
  };

  const payManufacturer = async (id: string) => {
    const manufacturer = manufacturers.find(m => m.id === id);
    if (!manufacturer) return;
    const { error } = await supabase
      .from('manufacturers')
      .update({ days_paid: manufacturer.daysWorked })
      .eq('id', id);
    if (error) {
      setSyncError(error.message);
      return;
    }
    setManufacturers(prev => prev.map(m =>
      m.id === id ? { ...m, daysPaid: m.daysWorked } : m
    ));
  };

  const toggleManufacturerStatus = async (id: string) => {
    const manufacturer = manufacturers.find(m => m.id === id);
    if (!manufacturer) return;
    const nextStatus = !manufacturer.isActive;
    const { error } = await supabase.from('manufacturers').update({ is_active: nextStatus }).eq('id', id);
    if (error) {
      setSyncError(error.message);
      return;
    }
    setManufacturers(prev => prev.map(m => 
      m.id === id ? { ...m, isActive: nextStatus } : m
    ));
  };

  const addSale = async (sellerId: string, productId: string, quantity: number, place: string): Promise<boolean> => {
    return addSaleBatch(sellerId, place, { [productId]: quantity });
  };

  const addSaleBatch = async (sellerId: string, place: string, items: Record<string, number>): Promise<boolean> => {
    const userId = await requireUserId();
    if (!userId) return false;

    const entries = Object.entries(items).filter(([, q]) => q > 0);
    if (entries.length === 0) return false;

    for (const [productId, qty] of entries) {
      const product = products.find(p => p.id === productId);
      if (!product || product.quantity < qty) return false;
    }

    const placeId = places.find(p => p.name === place)?.id ?? null;
    const date = new Date().toISOString();

    const salesPayload = entries.map(([productId, qty]) => {
      const product = products.find(p => p.id === productId)!;
      const totalValue = product.price * qty;
      return {
        seller_id: sellerId,
        product_id: productId,
        place_id: placeId,
        quantity: qty,
        total_value: totalValue,
        date,
        user_id: userId,
      };
    });

    const { data, error } = await supabase
      .from('sales')
      .insert(salesPayload)
      .select();

    if (error) {
      setSyncError(error.message);
      return false;
    }

    const insertedSales: Sale[] = (data ?? []).map((row: any) => {
      const totalValue = Number(row.total_value ?? 0);
      const quantity = Number(row.quantity ?? 0);
      const product = products.find(p => p.id === row.product_id);
      const unitPrice = quantity > 0 ? totalValue / quantity : product?.price;
      return {
        id: row.id,
        sellerId: row.seller_id ?? '',
        productId: row.product_id ?? '',
        quantity,
        unitPrice: unitPrice ?? 0,
        totalValue,
        placeId: row.place_id ?? null,
        placeName: place,
        date: row.date,
      };
    });

    // Update stock
    await Promise.all(
      entries.map(async ([productId, qty]) => {
        const product = products.find(p => p.id === productId)!;
        const nextQty = product.quantity - qty;
        const { error: updErr } = await supabase.from('products').update({ quantity: nextQty }).eq('id', productId);
        if (updErr) setSyncError(updErr.message);
      })
    );

    setProducts(prev => prev.map(p => {
      const soldQty = items[p.id] ?? 0;
      return soldQty > 0 ? { ...p, quantity: p.quantity - soldQty } : p;
    }));

    setSales(prev => [...prev, ...insertedSales]);

    const totalUnits = entries.reduce((acc, [, qty]) => acc + qty, 0);
    const totalValue = insertedSales.reduce((acc, s) => acc + s.totalValue, 0);

    const sellerName = sellers.find(s => s.id === sellerId)?.name ?? 'Vendedor';
    await pushHistory({
      type: 'receita',
      title: 'Venda registrada',
      description: `${sellerName} — ${place}`,
      value: totalValue,
      flow: 'in',
    });

    setSellers(prev => prev.map(s =>
      s.id === sellerId
        ? { ...s, totalSales: s.totalSales + totalUnits, totalValue: s.totalValue + totalValue }
        : s
    ));

    const seller = sellers.find(s => s.id === sellerId);
    const nextTotalValue = (seller?.totalValue ?? 0) + totalValue;
    const { error: sellerUpdateErr } = await supabase
      .from('sellers')
      .update({ total_value: nextTotalValue })
      .eq('id', sellerId);
    if (sellerUpdateErr) setSyncError(sellerUpdateErr.message);

    if (totalValue > 0) updateFinancialMetricsWithSellerSale(totalValue);

    return true;
  };

  const updateFinancialMetricsWithSellerSale = (saleValue: number) => {
    const totalDaysWorked = manufacturers.reduce((acc, m) => acc + m.daysWorked, 0);
    const sellerRevenue = getSellerRevenue() + saleValue;
    const withdrawalRevenue = getWithdrawalRevenue();

    setFinancialMetrics(() =>
      calculateFinancialMetrics(sellerRevenue, withdrawalRevenue, manualRevenue, totalDaysWorked)
    );
  };

  const updateFinancialMetricsWithWithdrawal = (withdrawalValue: number) => {
    const totalDaysWorked = manufacturers.reduce((acc, m) => acc + m.daysWorked, 0);
    const sellerRevenue = getSellerRevenue();
    const withdrawalRevenue = getWithdrawalRevenue() + withdrawalValue;

    setFinancialMetrics(() =>
      calculateFinancialMetrics(sellerRevenue, withdrawalRevenue, manualRevenue, totalDaysWorked)
    );
  };

  const updateFinancialMetricsWithManualRevenue = async (value: number) => {
    const totalDaysWorked = manufacturers.reduce((acc, m) => acc + m.daysWorked, 0);
    const sellerRevenue = getSellerRevenue();
    const withdrawalRevenue = getWithdrawalRevenue();

    setManualRevenue(prevManual => {
      const nextManual = prevManual + value;
      setFinancialMetrics(() =>
        calculateFinancialMetrics(sellerRevenue, withdrawalRevenue, nextManual, totalDaysWorked)
      );
      return nextManual;
    });

    await pushHistory({
      type: 'receita',
      title: 'Receita manual',
      description: 'Entrada direta no faturamento',
      value,
      flow: 'in',
    });
  };

  const clearSalesHistory = async () => {
    const userId = await requireUserId();
    if (!userId) return;

    const { error } = await supabase.from('sales').delete().eq('user_id', userId);
    if (error) {
      setSyncError(error.message);
      return;
    }
    const { error: sellerErr } = await supabase
      .from('sellers')
      .update({ total_value: 0, last_paid_value: 0 })
      .eq('user_id', userId);
    if (sellerErr) setSyncError(sellerErr.message);
    setSales([]);
    setSellers(prev => prev.map(s => ({ ...s, totalSales: 0, totalValue: 0, lastPaidValue: 0 })));
  };

  const addProduction = async (manufacturerId: string, productId: string, quantity: number) => {
    await addProductionBatch(manufacturerId, { [productId]: quantity });
  };

  const addProductionBatch = async (manufacturerId: string, items: Record<string, number>) => {
    const userId = await requireUserId();
    if (!userId) return;

    const entries = Object.entries(items).filter(([, q]) => q > 0);
    if (entries.length === 0) return;

    const date = new Date().toISOString();

    const payload = entries.map(([productId, qty]) => ({
      manufacturer_id: manufacturerId,
      product_id: productId,
      quantity: qty,
      date,
      user_id: userId,
    }));

    const { data, error } = await supabase
      .from('productions')
      .insert(payload)
      .select();

    if (error) {
      setSyncError(error.message);
      return;
    }

    const newProductions: Production[] = (data ?? []).map((row: any) => ({
      id: row.id,
      manufacturerId: row.manufacturer_id ?? '',
      productId: row.product_id ?? '',
      quantity: Number(row.quantity ?? 0),
      date: row.date,
    }));

    // Update stock
    await Promise.all(
      entries.map(async ([productId, qty]) => {
        const product = products.find(p => p.id === productId)!;
        const nextQty = product.quantity + qty;
        const { error: updErr } = await supabase.from('products').update({ quantity: nextQty }).eq('id', productId);
        if (updErr) setSyncError(updErr.message);
      })
    );

    const totalProduced = entries.reduce((acc, [, qty]) => acc + qty, 0);

    const manufacturer = manufacturers.find(m => m.id === manufacturerId);
    if (manufacturer) {
      const { error: manErr } = await supabase
        .from('manufacturers')
        .update({
          total_productions: manufacturer.totalProductions + totalProduced,
          days_worked: manufacturer.daysWorked + 1,
        })
        .eq('id', manufacturerId);
      if (manErr) setSyncError(manErr.message);
    }

    setProducts(prev => prev.map(p => {
      const addQty = items[p.id] ?? 0;
      return addQty > 0 ? { ...p, quantity: p.quantity + addQty } : p;
    }));

    setProductions(prev => [...prev, ...newProductions]);

    setManufacturers(prev => prev.map(m =>
      m.id === manufacturerId
        ? { ...m, totalProductions: m.totalProductions + totalProduced, daysWorked: m.daysWorked + 1 }
        : m
    ));

    const nextTotalDaysWorked = manufacturers.reduce((acc, m) => acc + m.daysWorked, 0) + 1;
    const sellerRevenue = getSellerRevenue();
    const withdrawalRevenue = getWithdrawalRevenue();
    setFinancialMetrics(() => calculateFinancialMetrics(sellerRevenue, withdrawalRevenue, manualRevenue, nextTotalDaysWorked));
  };

  const clearProductionHistory = async (): Promise<boolean> => {
    const userId = await requireUserId();
    if (!userId) return false;

    const hasUnpaidManufacturer = manufacturers.some(m => m.daysWorked > m.daysPaid);
    if (hasUnpaidManufacturer) return false;

    const { error: prodErr } = await supabase.from('productions').delete().eq('user_id', userId);
    if (prodErr) {
      setSyncError(prodErr.message);
      return false;
    }

    const { error: manErr } = await supabase
      .from('manufacturers')
      .update({ total_productions: 0, days_worked: 0, days_paid: 0 })
      .eq('user_id', userId);
    if (manErr) setSyncError(manErr.message);

    setProductions([]);
    setManufacturers(prev => prev.map(m => ({ ...m, totalProductions: 0, daysWorked: 0, daysPaid: 0 })));
    return true;
  };

  const clearProfitItems = async () => {
    const userId = await requireUserId();
    if (!userId) return;

    const { error } = await supabase.from('profit_items').delete().eq('user_id', userId);
    if (error) setSyncError(error.message);
    setProfitSpentArchiveByCategory(prev => {
      const delta = profitItems.reduce((acc, item) => {
        acc[item.category] += item.value;
        return acc;
      }, {
        reinforcement: 0,
        investments: 0,
        daniel: 0,
        danielMom: 0,
        operationalExpenses: 0,
      } as Record<ProfitCategory, number>);
      return {
        reinforcement: prev.reinforcement + delta.reinforcement,
        investments: prev.investments + delta.investments,
        daniel: prev.daniel + delta.daniel,
        danielMom: prev.danielMom + delta.danielMom,
        operationalExpenses: prev.operationalExpenses + delta.operationalExpenses,
      };
    });
    setProfitItems([]);
  };

  const clearMaterialItems = async () => {
    const delta = materialItems.reduce((acc, it) => acc + it.value, 0);
    const userId = await requireUserId();
    if (!userId) return;

    const { error } = await supabase.from('material_items').delete().eq('user_id', userId);
    if (error) setSyncError(error.message);
    setMaterialSpentArchive(prev => prev + delta);
    setMaterialItems([]);
    setMaterialBudgetExtra(0);
  };

  const resetFinancialMetricsOnly = async () => {
    setManualRevenue(0);
    setFinancialMetrics(prev => ({
      totalRevenue: 0,
      manufacturersCost: 0,
      profit: prev.profit,
      reinforcementFund: 0,
      investments: 0,
      daniel: 0,
      danielMom: 0,
      sellerCommission: 0,
      operationalCost: prev.operationalCost,
    }));
  };

  const clearFinancialMetrics = async () => {
    await resetFinancialMetricsOnly();
    await clearMaterialItems();
    await clearProfitItems();
  };

  const clearResumoMetrics = async () => {
    setManualRevenue(0);
    setFinancialMetrics(calculateFinancialMetrics(0, 0, 0, 0));
    const spent = materialItems.reduce((acc, it) => acc + it.value, 0);
    setMaterialBudgetExtra(prev => Math.max(prev, spent));

    maybeClearWholeFinancialPage();
  };

  const clearLucroMetrics = async () => {
    await clearProfitItems();
    maybeClearWholeFinancialPage();
  };

  const clearMaterialMetrics = async () => {
    await clearMaterialItems();
    maybeClearWholeFinancialPage();
  };

  const maybeClearWholeFinancialPage = () => {
    // Se resumo zerado, sem itens de lucro e sem itens de material,
    // considera limpar também o histórico de vendas e totais relacionados.
    const resumoZero = financialMetrics.totalRevenue === 0 && financialMetrics.profit === 0;
    const semLucros = profitItems.length === 0;
    const semMaterial = materialItems.length === 0;

    if (resumoZero && semLucros && semMaterial) {
      // limpar histórico de vendas e resetar vendedores
      clearSalesHistory();
    }
  };

  const updateFinancialMetrics = () => {
    const sellerRevenue = getSellerRevenue();
    const withdrawalRevenue = getWithdrawalRevenue();
    const totalDaysWorked = manufacturers.reduce((acc, m) => acc + m.daysWorked, 0);
    setFinancialMetrics(calculateFinancialMetrics(sellerRevenue, withdrawalRevenue, manualRevenue, totalDaysWorked));
  };

  const addMaterialItem = async (name: string, value: number) => {
    const userId = await requireUserId();
    if (!userId) return;

    const trimmedName = name.trim();
    if (!trimmedName) return;
    if (!Number.isFinite(value) || value <= 0) return;

    const { data, error } = await supabase
      .from('material_items')
      .insert({ name: trimmedName, value, date: new Date().toISOString(), user_id: userId })
      .select()
      .single();

    if (error) {
      setSyncError(error.message);
      return;
    }

    const newItem: MaterialItem = {
      id: data.id,
      name: data.name,
      value: Number(data.value ?? value),
      date: data.date,
    };

    setMaterialItems(prev => [newItem, ...prev]);
    await pushHistory({
      type: 'material',
      title: trimmedName,
      description: 'Saída do Caixa de Material',
      value,
      flow: 'out',
      date: newItem.date,
    });
  };

  const addProfitItem = async (name: string, value: number, category: ProfitCategory) => {
    const userId = await requireUserId();
    if (!userId) return;

    const trimmedName = name.trim();
    if (!trimmedName) return;
    if (!Number.isFinite(value) || value <= 0) return;

    const { data, error } = await supabase
      .from('profit_items')
      .insert({ name: trimmedName, value, category: toDbProfitCategory(category), date: new Date().toISOString(), user_id: userId })
      .select()
      .single();

    if (error) {
      setSyncError(error.message);
      return;
    }

    const newItem: ProfitItem = {
      id: data.id,
      name: data.name,
      value: Number(data.value ?? value),
      date: data.date,
      category: normalizeProfitCategory(data.category),
    };

    setProfitItems(prev => [newItem, ...prev]);
    await pushHistory({
      type: 'lucro',
      title: trimmedName,
      description: `Lançamento em ${profitCategoryTitle[category]}`,
      value,
      flow: 'out',
      date: newItem.date,
    });
  };

  // Transfere parte de "Investimentos" para aumentar o orçamento do Caixa de Material.
  // Registra a transferência como gasto na categoria "investments" (reduzindo o lucro disponível)
  // e adiciona o mesmo valor ao orçamento extra do Material.
  const transferInvestmentsToMaterial = async (name: string, value: number): Promise<boolean> => {
    const userId = await requireUserId();
    if (!userId) return false;

    const trimmedName = name.trim();
    if (!trimmedName) return false;
    if (!Number.isFinite(value) || value <= 0) return false;

    const date = new Date().toISOString();
    const { data, error } = await supabase
      .from('profit_items')
      .insert({ name: trimmedName, value, category: 'investments', date, user_id: userId })
      .select()
      .single();

    if (error) {
      setSyncError(error.message);
      return false;
    }

    const item: ProfitItem = {
      id: data.id,
      name: data.name,
      value: Number(data.value ?? value),
      date: data.date,
      category: normalizeProfitCategory(data.category),
    };

    setProfitItems(prev => [item, ...prev]);
    setMaterialBudgetExtra(prev => prev + value);
    await pushHistory({
      type: 'transferencia',
      title: trimmedName,
      description: 'Investimentos → Caixa de Material',
      value,
      flow: 'transfer',
      date,
    });

    return true;
  };

  // reloadFromSupabase já é chamado no primeiro useEffect

  return (
    <AppContext.Provider value={{
      products,
      addProduct,
      toggleProductStatus,
      removeProduct,
      addStock,
      removeStock,
      removeStockAndAddRevenue,
      addStockBatch,
      removeStockBatchAndAddRevenue,
      places,
      addPlace,
      togglePlaceStatus,
      removePlace,
      sellers,
      addSeller,
      toggleSellerStatus,
      paySeller,
      manufacturers,
      addManufacturer,
      toggleManufacturerStatus,
      payManufacturer,
      sales,
      addSale,
      addSaleBatch,
      clearSalesHistory,
      productions,
      addProduction,
      addProductionBatch,
      clearProductionHistory,
      financialMetrics,
      clearFinancialMetrics,
      clearResumoMetrics,
      clearLucroMetrics,
      clearMaterialMetrics,
      updateFinancialMetrics,
      resetFinancialMetricsOnly,
      clearMaterialItems,
      clearProfitItems,
      materialItems,
      addMaterialItem,
      materialBudgetExtra,
      materialSpentArchive,
      transferInvestmentsToMaterial,
      profitItems,
      addProfitItem,
      profitSpentArchiveByCategory,
      financialHistory,
      clearFinancialHistory,
      isLoadingRemote,
      syncError,
      reloadFromSupabase,
    }}>
      {children}
    </AppContext.Provider>
  );
};
