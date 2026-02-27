import React, { useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { MetricCard } from '@/components/MetricCard';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, MapPin, ShoppingCart, User } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { TooltipProps } from 'recharts';

const formatCurrency = (value: number) => `R$ ${value.toFixed(2)}`;
const formatQty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 0 });

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleDateString('pt-BR');
};

const daysBetween = (start: Date, end: Date) => {
  const diff = end.getTime() - start.getTime();
  return Math.max(1, Math.floor(diff / (1000 * 60 * 60 * 24)) + 1);
};

const getISOWeekKey = (date: Date) => {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7; // ISO: Monday=1, Sunday=7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum); // move to Thursday of current week
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNum = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
};

const getMonthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

export const Vendas: React.FC = () => {
  const { sales, products, places, sellers } = useApp();

  const orderedSales = useMemo(
    () => [...sales].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [sales],
  );

  const totalRevenue = sales.reduce((acc, s) => acc + s.totalValue, 0);
  const totalUnits = sales.reduce((acc, s) => acc + s.quantity, 0);

  const range = useMemo(() => {
    if (orderedSales.length === 0) return null;
    const first = new Date(orderedSales[orderedSales.length - 1].date);
    const last = new Date(orderedSales[0].date);
    const days = daysBetween(first, last);
    return { first, last, days };
  }, [orderedSales]);

  const weekTotals = new Map<string, { valor: number; quantity: number }>();
  const monthTotals = new Map<string, { valor: number; quantity: number }>();

  sales.forEach((sale) => {
    const d = new Date(sale.date);
    const weekKey = getISOWeekKey(d);
    const monthKey = getMonthKey(d);

    const prevWeek = weekTotals.get(weekKey) ?? { valor: 0, quantity: 0 };
    weekTotals.set(weekKey, { valor: prevWeek.valor + sale.totalValue, quantity: prevWeek.quantity + sale.quantity });

    const prevMonth = monthTotals.get(monthKey) ?? { valor: 0, quantity: 0 };
    monthTotals.set(monthKey, { valor: prevMonth.valor + sale.totalValue, quantity: prevMonth.quantity + sale.quantity });
  });

  const weeks = Math.max(1, weekTotals.size);
  const months = Math.max(1, monthTotals.size);

  const dailyAverage = range ? totalRevenue / range.days : totalRevenue;
  const weeklyAverage = totalRevenue / weeks;
  const monthlyAverage = totalRevenue / months;

  const dailyUnits = range ? totalUnits / range.days : totalUnits;
  const weeklyUnits = totalUnits / weeks;
  const monthlyUnits = totalUnits / months;

  const dailySeries = useMemo(() => {
    const map = new Map<string, { valor: number; quantidade: number }>();
    sales.forEach((sale) => {
      const dayKey = new Date(sale.date).toISOString().slice(0, 10);
      const current = map.get(dayKey) ?? { valor: 0, quantidade: 0 };
      map.set(dayKey, {
        valor: current.valor + sale.totalValue,
        quantidade: current.quantidade + sale.quantity,
      });
    });
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([day, info]) => ({
        name: day.split('-').reverse().join('/'),
        valor: info.valor,
        quantidade: info.quantidade,
      }));
  }, [sales]);

  const getProductName = (productId: string) =>
    products.find((p) => p.id === productId)?.name ?? 'Produto removido';

  const getPlaceName = (placeId: string | null, placeName?: string) => {
    if (placeName) return placeName;
    if (!placeId) return 'Sem lugar';
    return places.find((p) => p.id === placeId)?.name ?? 'Lugar removido';
  };

  const getResponsible = (sale: typeof sales[number]) => {
    if (sale.responsibleName) return sale.responsibleName;
    const sellerName = sellers.find((s) => s.id === sale.sellerId)?.name;
    return sellerName ?? '—';
  };

  const SalesTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0].payload as { valor: number; quantidade?: number };

    return (
      <div className="rounded-lg border border-border bg-background/90 p-3 shadow-lg">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-sm text-foreground">
          Valor: <span className="font-semibold">{formatCurrency(item.valor)}</span>
        </p>
        <p className="text-sm text-foreground">
          Quantidade: <span className="font-semibold">{formatQty(item.quantidade ?? 0)}</span>
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h1 className="text-3xl font-bold text-foreground">Vendas</h1>
        <p className="mt-1 text-muted-foreground">
          Detalhamento de vendas e retiradas registradas como venda.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Faturamento"
          value={formatCurrency(totalRevenue)}
          subtitle="Total registrado"
          icon={DollarSign}
          variant="success"
        />
        <MetricCard
          title="Unidades"
          value={totalUnits}
          subtitle="Quantidade total"
          icon={ShoppingCart}
        />
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard
          title="Média diária"
          value={(
            <div className="flex flex-col gap-1 leading-tight">
              <span className="text-3xl font-bold text-foreground">{formatCurrency(dailyAverage)}</span>
              <span className="text-xl font-semibold text-muted-foreground">{dailyUnits.toFixed(1)} un/dia</span>
            </div>
          )}
          subtitle="Base no período"
          icon={DollarSign}
        />
        <MetricCard
          title="Média semanal"
          value={(
            <div className="flex flex-col gap-1 leading-tight">
              <span className="text-3xl font-bold text-foreground">{formatCurrency(weeklyAverage)}</span>
              <span className="text-xl font-semibold text-muted-foreground">{weeklyUnits.toFixed(1)} un/semana</span>
            </div>
          )}
          subtitle="Base no período"
          icon={DollarSign}
        />
        <MetricCard
          title="Média mensal"
          value={(
            <div className="flex flex-col gap-1 leading-tight">
              <span className="text-3xl font-bold text-foreground">{formatCurrency(monthlyAverage)}</span>
              <span className="text-xl font-semibold text-muted-foreground">{monthlyUnits.toFixed(1)} un/mês</span>
            </div>
          )}
          subtitle="Base no período"
          icon={DollarSign}
        />
      </div>

      <Card className="chart-container">
        <CardHeader>
          <CardTitle>Faturamento diário</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={dailySeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(217, 33%, 17%)" />
              <XAxis dataKey="name" stroke="hsl(215, 20%, 55%)" fontSize={12} />
              <YAxis
                stroke="hsl(215, 20%, 55%)"
                fontSize={12}
                tickFormatter={(value) => formatCurrency(value as number)}
              />
              <Tooltip content={<SalesTooltip />} />
              <Bar dataKey="valor" name="Faturamento" fill="hsl(38, 92%, 50%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      <Card className="chart-container">
        <CardHeader>
          <CardTitle>Vendas e retiradas</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="text-muted-foreground">Produto</TableHead>
                <TableHead className="text-muted-foreground">Local</TableHead>
                <TableHead className="text-muted-foreground">Quantidade</TableHead>
                <TableHead className="text-muted-foreground">Valor</TableHead>
                <TableHead className="text-muted-foreground">Data</TableHead>
                <TableHead className="text-muted-foreground">Responsável</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orderedSales.map((sale) => (
                <TableRow key={sale.id} className="table-row-hover border-border">
                  <TableCell className="font-medium text-foreground">{getProductName(sale.productId)}</TableCell>
                  <TableCell className="text-foreground flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    {getPlaceName(sale.placeId, sale.placeName)}
                  </TableCell>
                  <TableCell className="text-foreground">{sale.quantity}</TableCell>
                  <TableCell className="text-foreground">{formatCurrency(sale.totalValue)}</TableCell>
                  <TableCell className="text-foreground">{formatDate(sale.date)}</TableCell>
                  <TableCell className="text-foreground flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    {getResponsible(sale)}
                  </TableCell>
                </TableRow>
              ))}
              {orderedSales.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">
                    Nenhuma venda ou retirada registrada.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
