import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { MetricCard } from '@/components/MetricCard';
import { StatusBadge } from '@/components/StatusBadge';
import { Users, UserCheck, UserX, DollarSign, Plus, Trash2, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ProductQtyPicker } from '@/components/ProductQtyPicker';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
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
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';

export const Vendedores: React.FC = () => {
  const { sellers, addSeller, toggleSellerStatus, paySeller, addSaleBatch, clearSalesHistory, products, places } = useApp();
  const [newSellerName, setNewSellerName] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isSaleOpen, setIsSaleOpen] = useState(false);
  const [selectedSeller, setSelectedSeller] = useState('');
  const [selectedPlace, setSelectedPlace] = useState('');
  const [saleItems, setSaleItems] = useState<Record<string, number>>({});

  const activeSellers = sellers.filter(s => s.isActive).length;
  const inactiveSellers = sellers.filter(s => !s.isActive).length;
  const totalValue = sellers.reduce((acc, s) => acc + s.totalValue, 0);
  const totalSales = sellers.reduce((acc, s) => acc + s.totalSales, 0);
  const pendingCommissionTotal = sellers.reduce((acc, s) => {
    const pendingValue = Math.max(0, s.totalValue - s.lastPaidValue);
    return acc + (pendingValue * 0.1167);
  }, 0);

  const activeProducts = products.filter(p => p.isActive);

  // Top 3 sellers
  const top3Sellers = [...sellers]
    .sort((a, b) => b.totalValue - a.totalValue)
    .slice(0, 3)
    .map(s => ({
      name: s.name.split(' ')[0],
      valor: s.totalValue,
    }));

  const handleAddSeller = async () => {
    if (!newSellerName.trim()) {
      toast.error('Digite o nome do vendedor');
      return;
    }
    await addSeller(newSellerName);
    toast.success(`Vendedor ${newSellerName} cadastrado`);
    setNewSellerName('');
    setIsAddOpen(false);
  };

  const handleAddSale = async () => {
    const hasAnyItem = Object.values(saleItems).some(q => q > 0);
    if (!selectedSeller || !selectedPlace || !hasAnyItem) {
      toast.error('Selecione vendedor, lugar e pelo menos 1 produto');
      return;
    }

    const success = await addSaleBatch(selectedSeller, selectedPlace, saleItems);
    if (success) {
      toast.success('Venda registrada com sucesso');
      setSelectedSeller('');
      setSelectedPlace('');
      setSaleItems({});
      setIsSaleOpen(false);
    } else {
      toast.error('Estoque insuficiente para esta venda');
    }
  };


  const handleClearHistory = async () => {
    await clearSalesHistory();
    toast.success('Histórico de vendas limpo');
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Vendedores</h1>
          <p className="mt-1 text-muted-foreground">Gerencie sua equipe de vendas</p>
        </div>
        <div className="flex gap-3">
          <Dialog open={isSaleOpen} onOpenChange={setIsSaleOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-success text-success-foreground hover:bg-success/90">
                <ShoppingCart className="h-4 w-4" />
                Nova Venda
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Registrar Venda</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Vendedor</Label>
                  <div className="flex flex-wrap gap-2">
                    {sellers.filter(s => s.isActive).map(s => (
                      <Button
                        key={s.id}
                        type="button"
                        variant={selectedSeller === s.id ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedSeller(s.id)}
                      >
                        {s.name}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Produto</Label>
                  <ProductQtyPicker products={activeProducts} items={saleItems} setItems={setSaleItems} showPrice />
                </div>
                <div className="space-y-2">
                  <Label>Lugar</Label>
                  <div className="flex flex-wrap gap-2">
                    {places.filter(p => p.isActive).map(place => (
                      <Button
                        key={place.id}
                        type="button"
                        variant={selectedPlace === place.name ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedPlace(place.name)}
                      >
                        {place.name}
                      </Button>
                    ))}
                  </div>
                </div>
                <Button onClick={handleAddSale} className="w-full bg-success text-success-foreground hover:bg-success/90">
                  Confirmar Venda
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Plus className="h-4 w-4" />
                Cadastrar
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Cadastrar Vendedor</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Nome do Vendedor</Label>
                  <Input
                    value={newSellerName}
                    onChange={e => setNewSellerName(e.target.value)}
                    placeholder="Digite o nome"
                  />
                </div>
                <Button onClick={handleAddSeller} className="w-full">
                  Cadastrar
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Botão de limpar histórico desativado temporariamente */}
          {false && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" className="gap-2 border-critical text-critical hover:bg-critical/10">
                  <Trash2 className="h-4 w-4" />
                  Limpar Histórico
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Confirmar limpeza</AlertDialogTitle>
                  <AlertDialogDescription>
                    Tem certeza que deseja limpar o histórico de vendas? Essa ação não pode ser desfeita.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleClearHistory}>
                    Sim, limpar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* Metrics */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total de Vendedores"
          value={sellers.length}
          icon={Users}
        />
        <MetricCard
          title="Vendedores Ativos"
          value={activeSellers}
          icon={UserCheck}
          variant="success"
        />
        <MetricCard
          title="Vendedores Inativos"
          value={inactiveSellers}
          icon={UserX}
          variant={inactiveSellers > 0 ? 'warning' : 'success'}
        />
        <MetricCard
          title="Comissão Pendente"
          value={`R$ ${pendingCommissionTotal.toFixed(2)}`}
          subtitle="Valor a pagar"
          icon={DollarSign}
        />
      </div>

      {/* Chart */}
      <div className="chart-container">
        <h3 className="mb-6 text-lg font-semibold text-foreground">Top 3 Vendedores</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={top3Sellers} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(217, 33%, 17%)" />
            <XAxis type="number" stroke="hsl(215, 20%, 55%)" fontSize={12} />
            <YAxis dataKey="name" type="category" stroke="hsl(215, 20%, 55%)" fontSize={12} width={100} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(222, 47%, 10%)',
                border: '1px solid hsl(217, 33%, 17%)',
                borderRadius: '8px',
              }}
              formatter={(value: number) => `R$ ${value.toFixed(2)}`}
            />
            <Bar dataKey="valor" fill="hsl(142, 76%, 36%)" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Table */}
      <div className="chart-container">
        <h3 className="mb-6 text-lg font-semibold text-foreground">Informações Gerais</h3>
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-muted-foreground">Vendedor</TableHead>
              <TableHead className="text-muted-foreground">Nº de Vendas</TableHead>
              <TableHead className="text-muted-foreground">Valor Total</TableHead>
              <TableHead className="text-muted-foreground">A Receber (11,67%)</TableHead>
              <TableHead className="text-muted-foreground">Status</TableHead>
              <TableHead className="text-muted-foreground">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sellers.map(seller => (
              (() => {
                const pendingValue = Math.max(0, seller.totalValue - seller.lastPaidValue);
                const pendingCommission = pendingValue * 0.1167;

                return (
              <TableRow key={seller.id} className="table-row-hover border-border">
                <TableCell className="font-medium text-foreground">{seller.name}</TableCell>
                <TableCell className="text-foreground">{seller.totalSales}</TableCell>
                <TableCell className="text-foreground">R$ {seller.totalValue.toFixed(2)}</TableCell>
                <TableCell className="font-semibold text-success">
                  R$ {pendingCommission.toFixed(2)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={seller.isActive ? 'active' : 'inactive'} />
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => { await toggleSellerStatus(seller.id); }}
                      className={seller.isActive ? 'text-critical hover:text-critical' : 'text-success hover:text-success'}
                    >
                      {seller.isActive ? 'Desativar' : 'Ativar'}
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pendingValue <= 0}
                      onClick={async () => {
                        await paySeller(seller.id);
                        toast.success(`Pagamento registrado para ${seller.name}`);
                      }}
                    >
                      Pagar
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
                );
              })()
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
