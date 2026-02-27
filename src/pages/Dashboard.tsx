import React from 'react';
import { useApp } from '@/contexts/AppContext';
import { MetricCard } from '@/components/MetricCard';
import { Package, DollarSign, Users, Factory, TrendingUp, AlertTriangle } from 'lucide-react';
import { getStockStatus } from '@/types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { TooltipProps } from 'recharts';

const REVENUE_COLORS = {
  'Caixa de Material': '#A78BFA',
  Investimentos: '#10B981',
  'Reforço': '#FB923C',
  'Daniel': '#3B82F6',
  'Maria Alzira': '#F472B6',
  'Comissão Vendedores': '#84CC16',
  'Fabricantes': '#9CA3AF',
} as const;

export const Dashboard: React.FC = () => {
  const { products, sellers, manufacturers, financialMetrics, sales, profitItems } = useApp();

  const formatQty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  const formatCurrency = (value: number) => `R$ ${value.toFixed(2)}`;

  const totalProducts = products.reduce((acc, p) => acc + p.quantity, 0);
  const criticalProducts = products.filter(p => getStockStatus(p.quantity) === 'critical').length;
  const activeSellers = sellers.filter(s => s.isActive).length;
  const activeManufacturers = manufacturers.filter(m => m.isActive).length;

  const productChartData = products.map(p => ({
    name: p.name.replace('Prduto ', ''),
    quantidade: p.quantity,
    valor: p.quantity * p.price,
  }));

  const StockTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0].payload as { valor?: number; quantidade?: number };

    return (
      <div className="rounded-lg border border-border bg-background/90 p-3 shadow-lg">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-sm text-foreground">
          Quantidade: <span className="font-semibold">{formatQty(item.quantidade ?? 0)}</span>
        </p>
        {typeof item.valor === 'number' && (
          <p className="text-sm text-foreground">
            Valor em estoque: <span className="font-semibold">{formatCurrency(item.valor)}</span>
          </p>
        )}
      </div>
    );
  };

  // Lucro exibido permanece estático (não reduz com lançamentos)
  const profitNet = Math.max(0, financialMetrics.profit);

  const revenueDistribution = [
    { name: 'Caixa de Material', value: financialMetrics.operationalCost },
    { name: 'Investimentos', value: financialMetrics.investments },
    { name: 'Reforço', value: financialMetrics.reinforcementFund },
    { name: 'Daniel', value: financialMetrics.daniel },
    { name: 'Maria Alzira', value: financialMetrics.danielMom },
    { name: 'Comissão Vendedores', value: financialMetrics.sellerCommission },
    { name: 'Fabricantes', value: financialMetrics.manufacturersCost },
  ].map(item => ({ ...item, color: REVENUE_COLORS[item.name as keyof typeof REVENUE_COLORS] }));

  const revenueTotal = revenueDistribution.reduce((acc, item) => acc + item.value, 0);

  const RevenueTooltip = ({ active, payload }: TooltipProps<number, string>) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0];
    const data = item.payload as { name: string; value: number };
    const color = item.color ?? 'hsl(38, 92%, 50%)';
    const percent = revenueTotal > 0 ? (data.value / revenueTotal) * 100 : 0;

    return (
      <div className="rounded-lg border border-border bg-background/90 p-3 shadow-lg min-w-[200px]">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
          <p className="text-sm font-semibold" style={{ color }}>{data.name}</p>
        </div>
        <p className="mt-2 text-sm" style={{ color }}>
          Valor: <span className="font-semibold">{formatCurrency(data.value)}</span>
        </p>
        <p className="text-sm text-muted-foreground">{percent.toFixed(1)}% do total</p>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="mt-1 text-muted-foreground">Visão geral do seu negocio</p>
      </div>

      {/* Main Metrics */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total em Estoque"
          value={totalProducts}
          subtitle="unidades"
          icon={Package}
          variant={criticalProducts > 0 ? 'warning' : 'success'}
        />
        <MetricCard
          title="Faturamento Total"
          value={`R$ ${financialMetrics.totalRevenue.toFixed(2)}`}
          icon={DollarSign}
          variant="success"
        />
        <MetricCard
          title="Vendedores Ativos"
          value={activeSellers}
          subtitle={`de ${sellers.length} total`}
          icon={Users}
        />
        <MetricCard
          title="Fabricantes Ativos"
          value={activeManufacturers}
          subtitle={`de ${manufacturers.length} total`}
          icon={Factory}
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Lucro Líquido"
          value={`R$ ${profitNet.toFixed(2)}`}
          subtitle="Lucro total"
          icon={TrendingUp}
          variant="success"
        />
        <MetricCard
          title="Produtos Críticos"
          value={criticalProducts}
          subtitle="necessitam reposição"
          icon={AlertTriangle}
          variant={criticalProducts > 0 ? 'critical' : 'success'}
        />
        <MetricCard
          title="Vendas Hoje"
          value={sales.filter(s => new Date(s.date).toDateString() === new Date().toDateString()).length}
          icon={TrendingUp}
        />
        <MetricCard
          title="Comissão Vendedores"
          value={`R$ ${financialMetrics.sellerCommission.toFixed(2)}`}
          subtitle="11,67%"
          icon={Users}
          variant="warning"
        />
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="chart-container">
          <h3 className="mb-6 text-lg font-semibold text-foreground">Estoque por Produto</h3>
          <ResponsiveContainer width="100%" height={340}>
            <BarChart data={productChartData} margin={{ top: 8, right: 12, left: 0, bottom: 56 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(217, 33%, 17%)" />
              <XAxis
                dataKey="name"
                stroke="hsl(215, 20%, 55%)"
                fontSize={12}
                interval={0}
                tickMargin={10}
                angle={-30}
                textAnchor="end"
                height={72}
              />
              <YAxis stroke="hsl(215, 20%, 55%)" fontSize={12} />
              <Tooltip content={<StockTooltip />} />
              <Bar dataKey="quantidade" fill="hsl(142, 76%, 36%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="chart-container">
          <h3 className="mb-6 text-lg font-semibold text-foreground">Distribuição do Faturamento</h3>
          <ResponsiveContainer width="100%" height={320}>
            <PieChart>
              <Pie
                data={revenueDistribution}
                cx="45%"
                cy="50%"
                innerRadius={60}
                outerRadius={110}
                paddingAngle={3}
                dataKey="value"
                label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {revenueDistribution.map((item, index) => (
                  <Cell key={`cell-${index}`} fill={item.color} />
                ))}
              </Pie>
              <Tooltip content={<RevenueTooltip />} />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {revenueDistribution.map((item, index) => {
              const percent = revenueTotal > 0 ? (item.value / revenueTotal) * 100 : 0;
              const color = item.color;
              return (
                <div key={item.name} className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/10 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                    <span className="text-sm font-semibold" style={{ color }}>{item.name}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold" style={{ color }}>{formatCurrency(item.value)}</p>
                    <p className="text-xs text-muted-foreground">{percent.toFixed(1)}% do total</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
