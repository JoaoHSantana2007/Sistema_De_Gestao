import React, { useMemo, useState } from "react";
import { useApp } from "@/contexts/AppContext";
import { MetricCard } from "@/components/MetricCard";
import {
  DollarSign,
  TrendingUp,
  Wallet,
  PiggyBank,
  Trash2,
} from "lucide-react";
import type { ProfitCategory } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
} from "@/components/ui/pagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import type { TooltipProps } from "recharts";

export const Financeiro: React.FC = () => {
  const {
    financialMetrics,
    sales,
    products,
    sellers,
    manufacturers,
    materialItems,
    addMaterialItem,
    materialBudgetExtra,
    profitItems,
    addProfitItem,
    transferInvestmentsToMaterial,
    places,
    clearResumoMetrics,
    clearLucroMetrics,
    clearMaterialMetrics,
    materialSpentArchive,
    profitSpentArchiveByCategory,
  } = useApp();
  const [materialName, setMaterialName] = useState("");
  const [materialValue, setMaterialValue] = useState("");
  const [materialPage, setMaterialPage] = useState(1);

  const [profitName, setProfitName] = useState("");
  const [profitValue, setProfitValue] = useState("");
  const [profitPage, setProfitPage] = useState(1);
  const [profitCategory, setProfitCategory] =
    useState<ProfitCategory>("reinforcement");
  const [transferValue, setTransferValue] = useState("");

  const COMMISSION_RATE = 0.1167;
  const DAILY_RATE = 35;
  const PROFIT_SPLIT = {
    reinforcement: 0.2,
    investments: 0.5,
    daniel: 0.15,
    danielMom: 0.15,
  } as const;

  const formatQty = (value: number) =>
    value.toLocaleString("pt-BR", { maximumFractionDigits: 0 });

  const manufacturersPaidValue = useMemo(
    () =>
      manufacturers.reduce(
        (acc, m) => acc + Math.max(0, m.daysPaid) * DAILY_RATE,
        0,
      ),
    [manufacturers],
  );

  const manufacturersPendingValue = useMemo(
    () =>
      manufacturers.reduce(
        (acc, m) => acc + Math.max(0, m.daysWorked - m.daysPaid) * DAILY_RATE,
        0,
      ),
    [manufacturers],
  );

  const manufacturersTotalValue = useMemo(
    () => manufacturersPaidValue + manufacturersPendingValue,
    [manufacturersPaidValue, manufacturersPendingValue],
  );

  const materialSpent = useMemo(
    () => materialSpentArchive + materialItems.reduce((acc, item) => acc + item.value, 0),
    [materialSpentArchive, materialItems],
  );

  const materialBudget =
    financialMetrics.operationalCost + (materialBudgetExtra ?? 0);
  const materialAvailable = materialBudget - materialSpent;

  const profitSpent = useMemo(() => {
    const archiveTotal = Object.values(profitSpentArchiveByCategory).reduce(
      (acc, v) => acc + v,
      0,
    );
    const current = profitItems.reduce((acc, item) => acc + item.value, 0);
    return archiveTotal + current;
  }, [profitItems, profitSpentArchiveByCategory]);

  const operationalExpensesSpent = useMemo(
    () =>
      profitSpentArchiveByCategory.operationalExpenses +
      profitItems
        .filter((i) => i.category === "operationalExpenses")
        .reduce((acc, item) => acc + item.value, 0),
    [profitItems, profitSpentArchiveByCategory.operationalExpenses],
  );

  const profitNet = useMemo(
    () => Math.max(0, financialMetrics.profit - profitSpent),
    [financialMetrics.profit, profitSpent],
  );

  const nonOperationalProfitSpent = useMemo(
    () => Math.max(0, profitSpent - operationalExpensesSpent),
    [profitSpent, operationalExpensesSpent],
  );

  const profitAvailable = useMemo(
    () =>
      Math.max(
        0,
        financialMetrics.profit -
          operationalExpensesSpent -
          nonOperationalProfitSpent,
      ),
    [financialMetrics.profit, operationalExpensesSpent, nonOperationalProfitSpent],
  );

  const profitForCategoryDistribution = useMemo(
    () => Math.max(0, financialMetrics.profit - operationalExpensesSpent),
    [financialMetrics.profit, operationalExpensesSpent],
  );

  const profitSpentByCategory = useMemo(() => {
    const base: Record<ProfitCategory, number> = {
      reinforcement: profitSpentArchiveByCategory.reinforcement,
      investments: profitSpentArchiveByCategory.investments,
      daniel: profitSpentArchiveByCategory.daniel,
      danielMom: profitSpentArchiveByCategory.danielMom,
      operationalExpenses: profitSpentArchiveByCategory.operationalExpenses,
    };
    return profitItems.reduce((acc, item) => {
      acc[item.category] += item.value;
      return acc;
    }, base);
  }, [profitItems, profitSpentArchiveByCategory]);

  const profitPlannedByCategory: Record<ProfitCategory, number> = {
    reinforcement: profitForCategoryDistribution * PROFIT_SPLIT.reinforcement,
    investments: profitForCategoryDistribution * PROFIT_SPLIT.investments,
    daniel: profitForCategoryDistribution * PROFIT_SPLIT.daniel,
    danielMom: profitForCategoryDistribution * PROFIT_SPLIT.danielMom,
    operationalExpenses: profitSpentByCategory.operationalExpenses,
  };

  const profitAvailableByCategory: Record<ProfitCategory, number> = {
    reinforcement: Math.max(
      0,
      profitPlannedByCategory.reinforcement -
        profitSpentByCategory.reinforcement,
    ),
    investments: Math.max(
      0,
      profitPlannedByCategory.investments - profitSpentByCategory.investments,
    ),
    daniel: Math.max(
      0,
      profitPlannedByCategory.daniel - profitSpentByCategory.daniel,
    ),
    danielMom: Math.max(
      0,
      profitPlannedByCategory.danielMom - profitSpentByCategory.danielMom,
    ),
    operationalExpenses: profitAvailable,
  };

  const categoryMaxAvailableNow: Record<ProfitCategory, number> = useMemo(
    () => ({
      reinforcement: Math.min(profitAvailableByCategory.reinforcement, profitNet),
      investments: Math.min(profitAvailableByCategory.investments, profitNet),
      daniel: Math.min(profitAvailableByCategory.daniel, profitNet),
      danielMom: Math.min(profitAvailableByCategory.danielMom, profitNet),
      operationalExpenses: profitAvailableByCategory.operationalExpenses,
    }),
    [profitAvailableByCategory, profitNet],
  );

  const profitCategoryLabel: Record<ProfitCategory, string> = {
    reinforcement: "Caixa de Reforço",
    investments: "Investimentos",
    daniel: "Daniel",
    danielMom: "Maria Alzira",
    operationalExpenses: "Despesas Operacionais",
  };

  const operationalMaxWithdraw = profitAvailable;

  const PAGE_SIZE = 10;
  const materialTotalPages = Math.max(
    1,
    Math.ceil(materialItems.length / PAGE_SIZE),
  );
  const materialSafePage = Math.min(
    Math.max(materialPage, 1),
    materialTotalPages,
  );
  const materialPageItems = materialItems.slice(
    (materialSafePage - 1) * PAGE_SIZE,
    materialSafePage * PAGE_SIZE,
  );

  const profitTotalPages = Math.max(
    1,
    Math.ceil(profitItems.length / PAGE_SIZE),
  );
  const profitSafePage = Math.min(Math.max(profitPage, 1), profitTotalPages);
  const profitPageItems = profitItems.slice(
    (profitSafePage - 1) * PAGE_SIZE,
    profitSafePage * PAGE_SIZE,
  );

  const sellerCommissionValue =
    sales.length === 0 ? 0 : financialMetrics.sellerCommission;

  const sellerCommissionPaidValue = useMemo(() => {
    if (sales.length === 0) return 0;
    const paidBase = sellers.reduce(
      (acc, s) => acc + Math.max(0, Math.min(s.lastPaidValue, s.totalValue)),
      0,
    );
    return paidBase * COMMISSION_RATE;
  }, [sales.length, sellers]);

  const sellerCommissionPendingValue = useMemo(() => {
    if (sales.length === 0) return 0;
    const pendingBase = sellers.reduce(
      (acc, s) => acc + Math.max(0, s.totalValue - s.lastPaidValue),
      0,
    );
    return pendingBase * COMMISSION_RATE;
  }, [sales.length, sellers]);

  // Vendas por lugar
  const salesByPlace = places.map((place) => {
    const placeSales = sales.filter((s) => s.placeId === place.id || s.placeName === place.name);
    const total = placeSales.reduce((acc, s) => acc + s.totalValue, 0);
    const quantidade = placeSales.reduce((acc, s) => acc + s.quantity, 0);
    return {
      name: place.name.replace("Lugar ", ""),
      valor: total,
      quantidade,
    };
  });

  // Vendas por prduto
  const salesByProduct = products.map((p) => {
    const productSales = sales.filter((s) => s.productId === p.id);
    const total = productSales.reduce((acc, s) => acc + s.totalValue, 0);
    const quantidade = productSales.reduce((acc, s) => acc + s.quantity, 0);
    return {
      name: p.name.replace("Prduto ", ""),
      valor: total,
      quantidade,
    };
  });

  // Vendas por vendedor
  const salesBySeller = sellers.map((seller) => {
    const sellerSales = sales.filter((s) => s.sellerId === seller.id);
    const quantidade = sellerSales.reduce((acc, s) => acc + s.quantity, 0);
    const valor = sellerSales.reduce((acc, s) => acc + s.totalValue, 0) || seller.totalValue;
    return {
      name: seller.name,
      valor,
      quantidade,
    };
  });

  const SalesTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0].payload as { valor: number; quantidade?: number };

    return (
      <div className="rounded-lg border border-border bg-background/90 p-3 shadow-lg">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-sm text-foreground">
          Valor: <span className="font-semibold">R$ {item.valor.toFixed(2)}</span>
        </p>
        <p className="text-sm text-foreground">
          Quantidade: <span className="font-semibold">{formatQty(item.quantidade ?? 0)}</span>
        </p>
      </div>
    );
  };

  const handleAddMaterialItem = async () => {
    const name = materialName.trim();
    const value = Number(materialValue.replace(",", "."));

    if (!name) {
      toast.error("Informe o nome do item");
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Informe um valor válido");
      return;
    }

    if (value > materialAvailable) {
      toast.error("Valor maior que o disponível no Caixa de Material");
      return;
    }

    await addMaterialItem(name, value);
    setMaterialName("");
    setMaterialValue("");
    setMaterialPage(1);
    toast.success("Item adicionado ao Caixa de Material");
  };

  const handleAddProfitItem = async () => {
    const name = profitName.trim();
    const value = Number(profitValue.replace(",", "."));
    const isOperationalSplit = profitCategory === "operationalExpenses";
    const availableInCategory = isOperationalSplit
      ? operationalMaxWithdraw
      : categoryMaxAvailableNow[profitCategory];

    if (!name) {
      toast.error("Informe o nome do item");
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Informe um valor válido");
      return;
      // Métrica de lucro no resumo é fixa (varia apenas com vendas/retiradas que alteram financialMetrics)
      const profitNet = useMemo(
        () => Math.max(0, financialMetrics.profit),
        [financialMetrics.profit],
      );
      toast.error("Valor maior que o disponível na caixa selecionada");
      return;
    }

    if (availableInCategory <= 0) {
      toast.error("Sem saldo disponível nesta caixa de lucro");
      return;
    }

    if (value > availableInCategory) {
      toast.error("Valor maior que o disponível na caixa selecionada");
      return;
    }

    if (isOperationalSplit) {
      await addProfitItem(name, value, "operationalExpenses");
    } else {
      await addProfitItem(name, value, profitCategory);
    }
    setProfitName("");
    setProfitValue("");
    setProfitPage(1);
    toast.success("Item adicionado ao Caixa de Lucros");
  };

  const handleTransferToMaterial = async () => {
    const value = Number(transferValue.replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) {
      toast.error("Informe um valor válido para transferir");
      return;
    }
    const availableInInvestments = categoryMaxAvailableNow.investments;
    if (value > availableInInvestments) {
      toast.error("Valor maior que o disponível em Investimentos");
      return;
    }

    const ok = await transferInvestmentsToMaterial(
      "Transferência para Material",
      value,
    );
    if (ok) {
      setTransferValue("");
      toast.success("Transferido para o Caixa de Material");
    } else {
      toast.error("Não foi possível efetuar a transferência");
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Financeiro</h1>
          <p className="mt-1 text-muted-foreground">
            Métricas e distribuição financeira
          </p>
        </div>
      </div>

      <Tabs defaultValue="resumo" className="space-y-8">
        <TabsList>
          <TabsTrigger value="resumo">Resumo</TabsTrigger>
          <TabsTrigger value="lucros">Lucros</TabsTrigger>
          <TabsTrigger value="material">Caixa de Material</TabsTrigger>
        </TabsList>

        <TabsContent value="resumo" className="space-y-8">
          {/* Botão de limpar métricas do resumo desativado temporariamente */}
          {false && (
            <div className="flex justify-end">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="gap-2 text-critical hover:bg-critical/10 border border-critical/10 rounded-md"
                    aria-label="Limpar métricas do resumo"
                  >
                    <Trash2 className="h-4 w-4" />
                    Limpar Métricas
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Confirmar limpeza</AlertDialogTitle>
                    <AlertDialogDescription>
                      Isso irá limpar as métricas do Resumo. Esta ação não pode
                      ser desfeita.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={async () => {
                        await clearResumoMetrics();
                        toast.success("Métricas do Resumo limpas");
                      }}
                    >
                      Confirmar
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
          {/* Main Metrics */}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <MetricCard
              title="Faturamento Total"
              value={`R$ ${financialMetrics.totalRevenue.toFixed(2)}`}
              subtitle="Total de vendas"
              icon={DollarSign}
              variant="success"
            />
            <MetricCard
              title="Lucro"
              value={`R$ ${financialMetrics.profit.toFixed(2)}`}
              subtitle="Lucro total"
              icon={TrendingUp}
              variant="success"
            />
            {/*
            <MetricCard
              title="Custo Operacional"
              value={`R$ ${(operationalExpensesSpent).toFixed(2)}`}
              subtitle="Valor retirado dos investimentos"
              icon={Wallet}
              variant="critical"
            />
            */}
            <MetricCard
              title="Caixa de Material"
              value={`R$ ${financialMetrics.operationalCost.toFixed(2)}`}
              subtitle="Valor total"
              icon={PiggyBank}
            />
          </div>

          {/* Manufacturers */}
          <div className="chart-container">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  Fabricantes
                </h3>
                <p className="text-sm text-muted-foreground">
                  Calculado como R$35 por dia <br /> Enquanto o fabricante não
                  for pago, o prejuizo é adicionado ou faturamento <br /> Após o
                  pagamento dos fabricantes o prejuizo é removido
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Devendo</p>
                <p className="text-3xl font-bold text-warning">
                  {`R$ ${manufacturersPendingValue.toFixed(2)}`}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">Pago</p>
                <p className="text-2xl font-bold text-success">
                  {`R$ ${manufacturersPaidValue.toFixed(2)}`}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Total: {`R$ ${manufacturersTotalValue.toFixed(2)}`}
                </p>
              </div>
            </div>
          </div>

          {/* Seller Commission */}
          <div className="chart-container">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-foreground">
                  Comissão Vendedores
                </h3>
                <p className="text-sm text-muted-foreground">
                  Calculado como 11,67% do faturamento total (só aparece após
                  registrar vendas)
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-muted-foreground">Devendo</p>
                <p className="text-3xl font-bold text-warning">
                  {`R$ ${sellerCommissionPendingValue.toFixed(2)}`}
                </p>
                <p className="mt-2 text-sm text-muted-foreground">Pago</p>
                <p className="text-2xl font-bold text-success">
                  {`R$ ${sellerCommissionPaidValue.toFixed(2)}`}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Total: {`R$ ${sellerCommissionValue.toFixed(2)}`}
                </p>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="chart-container">
              <h3 className="mb-6 text-lg font-semibold text-foreground">
                Vendas por Lugar
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={salesByPlace}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(217, 33%, 17%)"
                  />
                  <XAxis
                    dataKey="name"
                    stroke="hsl(215, 20%, 55%)"
                    fontSize={12}
                  />
                  <YAxis stroke="hsl(215, 20%, 55%)" fontSize={12} />
                  <Tooltip content={<SalesTooltip />} />
                  <Bar
                    dataKey="valor"
                    fill="hsl(199, 89%, 48%)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-container">
              <h3 className="mb-6 text-lg font-semibold text-foreground">
                Vendas por Prduto
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={salesByProduct}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(217, 33%, 17%)"
                  />
                  <XAxis
                    dataKey="name"
                    stroke="hsl(215, 20%, 55%)"
                    fontSize={12}
                  />
                  <YAxis stroke="hsl(215, 20%, 55%)" fontSize={12} />
                  <Tooltip content={<SalesTooltip />} />
                  <Bar
                    dataKey="valor"
                    fill="hsl(142, 76%, 36%)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-container sm:col-span-2 lg:col-span-2">
              <h3 className="mb-6 text-lg font-semibold text-foreground">
                Vendas por Vendedor
              </h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={salesBySeller}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="hsl(217, 33%, 17%)"
                  />
                  <XAxis
                    dataKey="name"
                    stroke="hsl(215, 20%, 55%)"
                    fontSize={12}
                  />
                  <YAxis stroke="hsl(215, 20%, 55%)" fontSize={12} />
                  <Tooltip content={<SalesTooltip />} />
                  <Bar
                    dataKey="valor"
                    fill="hsl(262, 83%, 58%)"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="lucros" className="space-y-8">
          {/* Botão de limpar métricas de lucros desativado temporariamente */}
          {false && (
            <div className="flex justify-end">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="gap-2 text-critical hover:bg-critical/10 border border-critical/10 rounded-md"
                    aria-label="Limpar métricas de lucros"
                  >
                    <Trash2 className="h-4 w-4" />
                    Limpar Lucros
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Confirmar limpeza</AlertDialogTitle>
                    <AlertDialogDescription>
                      Isso irá remover todos os itens lançados em Lucros. Esta
                      ação não pode ser desfeita.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={async () => {
                        await clearLucroMetrics();
                        toast.success("Métricas de Lucros limpas");
                      }}
                    >
                      Confirmar
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <MetricCard
              title="Gasto"
              value={`R$ ${profitSpent.toFixed(2)}`}
              subtitle="Total de itens lançados"
              icon={Wallet}
              variant="critical"
            />
            <MetricCard
              title="Disponível"
              value={`R$ ${profitAvailable.toFixed(2)}`}
              subtitle={`Lucro bruto: R$ ${financialMetrics.profit.toFixed(2)}`}
              icon={PiggyBank}
              variant="success"
            />
            <MetricCard
              title="Despesas Operacionais"
              value={`R$ ${operationalExpensesSpent.toFixed(2)}`}
              subtitle="Total lançado"
              icon={Wallet}
              variant="critical"
            />
          </div>
          <div className="chart-container">
            <h3 className="mb-6 text-lg font-semibold text-foreground">
              Distribuição do Lucro
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-success/30 bg-success/5 p-4">
                <p className="text-sm text-muted-foreground">
                  Caixa de Reforço
                </p>
                <p className="mt-1 text-2xl font-bold text-success">
                  R$ {profitAvailableByCategory.reinforcement.toFixed(2)}
                </p>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Gasto</span>
                  <span className="text-foreground">
                    R$ {profitSpentByCategory.reinforcement.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total</span>
                  <span className="text-foreground">
                    R$ {profitPlannedByCategory.reinforcement.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-chart-3/30 bg-chart-3/5 p-4">
                <p className="text-sm text-muted-foreground">Investimentos</p>
                <p className="mt-1 text-2xl font-bold text-chart-3">
                    R$ {profitAvailableByCategory.investments.toFixed(2)}
                </p>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Gasto</span>
                  <span className="text-foreground">
                    R$ {profitSpentByCategory.investments.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total</span>
                  <span className="text-foreground">
                    R$ {profitPlannedByCategory.investments.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-chart-5/30 bg-chart-5/5 p-4">
                <p className="text-sm text-muted-foreground">Socio 1</p>
                <p className="mt-1 text-2xl font-bold text-chart-5">
                  R$ {profitAvailableByCategory.daniel.toFixed(2)}
                </p>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Gasto</span>
                  <span className="text-foreground">
                    R$ {profitSpentByCategory.daniel.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total</span>
                  <span className="text-foreground">
                    R$ {profitPlannedByCategory.daniel.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-chart-4/30 bg-chart-4/5 p-4">
                <p className="text-sm text-muted-foreground">Socio 2</p>
                <p className="mt-1 text-2xl font-bold text-chart-4">
                  R$ {profitAvailableByCategory.danielMom.toFixed(2)}
                </p>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Gasto</span>
                  <span className="text-foreground">
                    R$ {profitSpentByCategory.danielMom.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Total</span>
                  <span className="text-foreground">
                    R$ {profitPlannedByCategory.danielMom.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="chart-container">
            <h3 className="mb-6 text-lg font-semibold text-foreground">
              Adicionar item
            </h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="profit-name">Nome</Label>
                <Input
                  id="profit-name"
                  value={profitName}
                  onChange={(e) => setProfitName(e.target.value)}
                  placeholder="Ex.: compra de algo, retirada, etc."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="profit-value">Valor (R$)</Label>
                <Input
                  id="profit-value"
                  inputMode="decimal"
                  value={profitValue}
                  onChange={(e) => setProfitValue(e.target.value)}
                  placeholder="Ex.: 50,00"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end">
              <Button
                onClick={handleAddProfitItem}
                className="gap-2"
                disabled={
                  profitCategory === "operationalExpenses"
                    ? operationalMaxWithdraw <= 0
                    : categoryMaxAvailableNow[profitCategory] <= 0
                }
              >
                Adicionar
              </Button>
            </div>

            <div className="mt-4 space-y-2">
              <Label>Caixa</Label>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(profitCategoryLabel) as ProfitCategory[]).map(
                  (key) => (
                    <Button
                      key={key}
                      type="button"
                      variant={profitCategory === key ? "default" : "outline"}
                      size="sm"
                      onClick={() => {
                        setProfitCategory(key);
                        if (key === "operationalExpenses") {
                          setProfitName("Despesas Operacionais");
                          // Auto-preencher com o máximo permitido na categoria, sem afetar outras
                          setProfitValue(
                            operationalMaxWithdraw
                              .toFixed(2)
                              .replace(".", ","),
                          );
                        }
                      }}
                    >
                      {profitCategoryLabel[key]}
                    </Button>
                  ),
                )}
              </div>
              <p className="text-sm text-muted-foreground">
                Disponível na caixa: R${" "}
                {(
                  profitCategory === "operationalExpenses"
                    ? operationalMaxWithdraw
                    : categoryMaxAvailableNow[profitCategory]
                ).toFixed(2)}
              </p>
            </div>

            {profitCategory === "investments" && (
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="transfer-value">
                    Transferir para Caixa de Material
                  </Label>
                  <Input
                    id="transfer-value"
                    inputMode="decimal"
                    value={transferValue}
                    onChange={(e) => setTransferValue(e.target.value)}
                    placeholder={`Até R$ ${categoryMaxAvailableNow.investments.toFixed(2)}`}
                  />
                  <p className="text-xs text-muted-foreground">
                    Disponível para transferir: R${" "}
                    {categoryMaxAvailableNow.investments.toFixed(2)}
                  </p>
                </div>
                <div className="flex items-end">
                  <Button
                    type="button"
                    className="w-full"
                    onClick={handleTransferToMaterial}
                  >
                    Transferir
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="chart-container">
            <h3 className="mb-6 text-lg font-semibold text-foreground">
              Itens
            </h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Caixa</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="text-right">Data</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {profitPageItems.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="text-center text-muted-foreground"
                    >
                      Nenhum item lançado
                    </TableCell>
                  </TableRow>
                ) : (
                  profitPageItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-muted-foreground">
                        {profitCategoryLabel[item.category]}
                      </TableCell>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="text-right">
                        R$ {item.value.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        {new Date(item.date).toLocaleDateString("pt-BR")}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {profitItems.length > PAGE_SIZE && (
              <div className="mt-6">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationLink
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          setProfitPage((p) => Math.max(1, p - 1));
                        }}
                        aria-disabled={profitSafePage === 1}
                        className={
                          profitSafePage === 1
                            ? "pointer-events-none opacity-50"
                            : undefined
                        }
                      >
                        Anterior
                      </PaginationLink>
                    </PaginationItem>

                    {Array.from({ length: profitTotalPages }, (_, idx) => {
                      const page = idx + 1;
                      return (
                        <PaginationItem key={page}>
                          <PaginationLink
                            href="#"
                            isActive={page === profitSafePage}
                            onClick={(e) => {
                              e.preventDefault();
                              setProfitPage(page);
                            }}
                          >
                            {page}
                          </PaginationLink>
                        </PaginationItem>
                      );
                    })}

                    <PaginationItem>
                      <PaginationLink
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          setProfitPage((p) =>
                            Math.min(profitTotalPages, p + 1),
                          );
                        }}
                        aria-disabled={profitSafePage === profitTotalPages}
                        className={
                          profitSafePage === profitTotalPages
                            ? "pointer-events-none opacity-50"
                            : undefined
                        }
                      >
                        Próximo
                      </PaginationLink>
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="material" className="space-y-8">
          {/* Botão de limpar métricas do material desativado temporariamente */}
          {false && (
            <div className="flex justify-end">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="gap-2 text-critical hover:bg-critical/10 border border-critical/10 rounded-md"
                    aria-label="Limpar métricas do material"
                  >
                    <Trash2 className="h-4 w-4" />
                    Limpar Material
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Confirmar limpeza</AlertDialogTitle>
                    <AlertDialogDescription>
                      Isso irá remover todos os itens lançados no Caixa de
                      Material. Esta ação não pode ser desfeita.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={async () => {
                        await clearMaterialMetrics();
                        toast.success("Métricas do Material limpas");
                      }}
                    >
                      Confirmar
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-2">
            <MetricCard
              title="Gasto"
              value={`R$ ${materialSpent.toFixed(2)}`}
              subtitle="Total de itens lançados"
              icon={Wallet}
              variant="critical"
            />
            <MetricCard
              title="Disponível"
              value={`R$ ${materialAvailable.toFixed(2)}`}
              subtitle={`Orçamento: R$ ${materialBudget.toFixed(2)}`}
              icon={PiggyBank}
              variant="success"
            />
          </div>

          <div className="chart-container">
            <h3 className="mb-6 text-lg font-semibold text-foreground">
              Adicionar item
            </h3>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="material-name">Nome</Label>
                <Input
                  id="material-name"
                  value={materialName}
                  onChange={(e) => setMaterialName(e.target.value)}
                  placeholder="Ex.: Sacolas, colheres, açúcar..."
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="material-value">Valor (R$)</Label>
                <Input
                  id="material-value"
                  inputMode="decimal"
                  value={materialValue}
                  onChange={(e) => setMaterialValue(e.target.value)}
                  placeholder="Ex.: 12,50"
                />
              </div>
            </div>

            <p className="mt-4 text-sm text-muted-foreground">
              Disponível no caixa: R$ {materialAvailable.toFixed(2)}
            </p>

            <div className="mt-4 flex justify-end">
              <Button onClick={handleAddMaterialItem} className="gap-2">
                Adicionar
              </Button>
            </div>
          </div>

          <div className="chart-container">
            <h3 className="mb-6 text-lg font-semibold text-foreground">
              Itens
            </h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead className="text-right">Data</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {materialPageItems.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="text-center text-muted-foreground"
                    >
                      Nenhum item lançado
                    </TableCell>
                  </TableRow>
                ) : (
                  materialPageItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.name}</TableCell>
                      <TableCell className="text-right">
                        R$ {item.value.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        {new Date(item.date).toLocaleDateString("pt-BR")}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {materialItems.length > PAGE_SIZE && (
              <div className="mt-6">
                <Pagination>
                  <PaginationContent>
                    <PaginationItem>
                      <PaginationLink
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          setMaterialPage((p) => Math.max(1, p - 1));
                        }}
                        aria-disabled={materialSafePage === 1}
                        className={
                          materialSafePage === 1
                            ? "pointer-events-none opacity-50"
                            : undefined
                        }
                      >
                        Anterior
                      </PaginationLink>
                    </PaginationItem>

                    {Array.from({ length: materialTotalPages }, (_, idx) => {
                      const page = idx + 1;
                      return (
                        <PaginationItem key={page}>
                          <PaginationLink
                            href="#"
                            isActive={page === materialSafePage}
                            onClick={(e) => {
                              e.preventDefault();
                              setMaterialPage(page);
                            }}
                          >
                            {page}
                          </PaginationLink>
                        </PaginationItem>
                      );
                    })}

                    <PaginationItem>
                      <PaginationLink
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          setMaterialPage((p) =>
                            Math.min(materialTotalPages, p + 1),
                          );
                        }}
                        aria-disabled={materialSafePage === materialTotalPages}
                        className={
                          materialSafePage === materialTotalPages
                            ? "pointer-events-none opacity-50"
                            : undefined
                        }
                      >
                        Próximo
                      </PaginationLink>
                    </PaginationItem>
                  </PaginationContent>
                </Pagination>
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};
