import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { MetricCard } from '@/components/MetricCard';
import { StatusBadge } from '@/components/StatusBadge';
import { Factory, UserCheck, UserX, TrendingUp, Plus, Trash2, Package } from 'lucide-react';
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

const DAILY_RATE = 35;

export const Fabricantes: React.FC = () => {
  const { manufacturers, addManufacturer, toggleManufacturerStatus, payManufacturer, addProductionBatch, clearProductionHistory, products } = useApp();
  const [newManufacturerName, setNewManufacturerName] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isProductionOpen, setIsProductionOpen] = useState(false);
  const [selectedManufacturer, setSelectedManufacturer] = useState('');
  const [productionItems, setProductionItems] = useState<Record<string, number>>({});

  const activeManufacturers = manufacturers.filter(m => m.isActive).length;
  const inactiveManufacturers = manufacturers.filter(m => !m.isActive).length;
  const totalProductions = manufacturers.reduce((acc, m) => acc + m.totalProductions, 0);
  const totalDaysWorked = manufacturers.reduce((acc, m) => acc + m.daysWorked, 0);
  const ticketMedio = manufacturers.length > 0 ? totalProductions / manufacturers.length : 0;

  const activeProducts = products.filter(p => p.isActive);

  const hasUnpaidManufacturer = manufacturers.some(m => m.daysWorked > m.daysPaid);

  // Top 3 manufacturers
  const top3Manufacturers = [...manufacturers]
    .sort((a, b) => b.totalProductions - a.totalProductions)
    .slice(0, 3)
    .map(m => ({
      name: m.name.split(' ')[0],
      producoes: m.totalProductions,
    }));

  const handleAddManufacturer = async () => {
    if (!newManufacturerName.trim()) {
      toast.error('Digite o nome do fabricante');
      return;
    }
    await addManufacturer(newManufacturerName);
    toast.success(`Fabricante ${newManufacturerName} cadastrado`);
    setNewManufacturerName('');
    setIsAddOpen(false);
  };

  const handleAddProduction = async () => {
    const hasAnyItem = Object.values(productionItems).some(q => q > 0);
    if (!selectedManufacturer || !hasAnyItem) {
      toast.error('Selecione o fabricante e pelo menos 1 produto');
      return;
    }
    await addProductionBatch(selectedManufacturer, productionItems);
    toast.success('Fabricação registrada e estoque atualizado');
    setSelectedManufacturer('');
    setProductionItems({});
    setIsProductionOpen(false);
  };


  const handleClearHistory = async (e?: React.MouseEvent) => {
    if (hasUnpaidManufacturer) {
      e?.preventDefault();
      toast.error('Existe fabricante com pagamento pendente. Pague antes de limpar o histórico.');
      return;
    }

    const ok = await clearProductionHistory();
    if (ok) toast.success('Histórico de fabricação limpo');
    else toast.error('Não foi possível limpar o histórico.');
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Fabricantes</h1>
          <p className="mt-1 text-muted-foreground">Gerencie sua equipe de fabricação</p>
        </div>
        <div className="flex gap-3">
          <Dialog open={isProductionOpen} onOpenChange={setIsProductionOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-success text-success-foreground hover:bg-success/90">
                <Package className="h-4 w-4" />
                Nova Fabricação
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Registrar Fabricação</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Fabricante</Label>
                  <div className="flex flex-wrap gap-2">
                    {manufacturers.filter(m => m.isActive).map(m => (
                      <Button
                        key={m.id}
                        type="button"
                        variant={selectedManufacturer === m.id ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedManufacturer(m.id)}
                      >
                        {m.name}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Produto</Label>
                  <ProductQtyPicker products={activeProducts} items={productionItems} setItems={setProductionItems} step={10} />
                </div>
                <Button onClick={handleAddProduction} className="w-full bg-success text-success-foreground hover:bg-success/90">
                  Confirmar Fabricação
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
                <DialogTitle>Cadastrar Fabricante</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Nome do Fabricante</Label>
                  <Input
                    value={newManufacturerName}
                    onChange={e => setNewManufacturerName(e.target.value)}
                    placeholder="Digite o nome"
                  />
                </div>
                <Button onClick={handleAddManufacturer} className="w-full">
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
                    Tem certeza que deseja limpar o histórico de fabricação? Essa ação não pode ser desfeita.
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
          title="Total de Fabricantes"
          value={manufacturers.length}
          icon={Factory}
        />
        <MetricCard
          title="Fabricantes Ativos"
          value={activeManufacturers}
          icon={UserCheck}
          variant="success"
        />
        <MetricCard
          title="Fabricantes Inativos"
          value={inactiveManufacturers}
          icon={UserX}
          variant={inactiveManufacturers > 0 ? 'warning' : 'success'}
        />
        <MetricCard
          title="Média de Produção"
          value={ticketMedio.toFixed(0)}
          subtitle="unidades por fabricante"
          icon={TrendingUp}
        />
      </div>

      {/* Chart */}
      <div className="chart-container">
        <h3 className="mb-6 text-lg font-semibold text-foreground">Top 3 Fabricantes</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={top3Manufacturers} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(217, 33%, 17%)" />
            <XAxis type="number" stroke="hsl(215, 20%, 55%)" fontSize={12} />
            <YAxis dataKey="name" type="category" stroke="hsl(215, 20%, 55%)" fontSize={12} width={100} />
            <Tooltip
              contentStyle={{
                backgroundColor: 'hsl(222, 47%, 10%)',
                border: '1px solid hsl(217, 33%, 17%)',
                borderRadius: '8px',
              }}
            />
            <Bar dataKey="producoes" fill="hsl(38, 92%, 50%)" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Table */}
      <div className="chart-container">
        <h3 className="mb-6 text-lg font-semibold text-foreground">Informações Gerais</h3>
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-muted-foreground">Fabricante</TableHead>
              <TableHead className="text-muted-foreground">Nº de Fabricações</TableHead>
              <TableHead className="text-muted-foreground">Dias Trabalhados</TableHead>
              <TableHead className="text-muted-foreground">A Receber (R$ {DAILY_RATE}/dia)</TableHead>
              <TableHead className="text-muted-foreground">Status</TableHead>
              <TableHead className="text-muted-foreground">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {manufacturers.map(manufacturer => (
              (() => {
                const pendingDays = Math.max(0, manufacturer.daysWorked - manufacturer.daysPaid);
                const pendingValue = pendingDays * DAILY_RATE;

                return (
              <TableRow key={manufacturer.id} className="table-row-hover border-border">
                <TableCell className="font-medium text-foreground">{manufacturer.name}</TableCell>
                <TableCell className="text-foreground">{manufacturer.totalProductions}</TableCell>
                <TableCell className="text-foreground">{manufacturer.daysWorked}</TableCell>
                <TableCell className="font-semibold text-success">
                  R$ {pendingValue.toFixed(2)}
                </TableCell>
                <TableCell>
                  <StatusBadge status={manufacturer.isActive ? 'active' : 'inactive'} />
                </TableCell>
                <TableCell>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => { await toggleManufacturerStatus(manufacturer.id); }}
                      className={manufacturer.isActive ? 'text-critical hover:text-critical' : 'text-success hover:text-success'}
                    >
                      {manufacturer.isActive ? 'Desativar' : 'Ativar'}
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={pendingDays <= 0}
                      onClick={async () => {
                        await payManufacturer(manufacturer.id);
                        toast.success(`Pagamento registrado para ${manufacturer.name}`);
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
