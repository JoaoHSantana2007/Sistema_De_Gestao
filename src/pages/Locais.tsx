import React, { useMemo, useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { MetricCard } from '@/components/MetricCard';
import { StatusBadge } from '@/components/StatusBadge';
import { MapPin, MapPinOff, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import type { TooltipProps } from 'recharts';

export const Locais: React.FC = () => {
  const { places, addPlace, togglePlaceStatus, removePlace, sales } = useApp();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newPlaceName, setNewPlaceName] = useState('');

  const activePlaces = places.filter(p => p.isActive).length;
  const inactivePlaces = places.filter(p => !p.isActive).length;

  const formatQty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  const formatCurrency = (value: number) => `R$ ${value.toFixed(2)}`;

  const placeSalesStats = useMemo(() => {
    return places.map(place => {
      const placeSales = sales.filter(s => s.placeId === place.id || s.placeName === place.name);
      const totalProdutos = placeSales.reduce((acc, s) => acc + (s.quantity ?? 0), 0);
      const valorTotal = placeSales.reduce((acc, s) => acc + s.totalValue, 0);

      return {
        placeId: place.id,
        placeName: place.name,
        totalProdutos,
        valorTotal,
      };
    });
  }, [places, sales]);

  const placeSalesChartData = useMemo(
    () =>
      placeSalesStats.map(s => ({
        name: s.placeName.replace('Lugar ', ''),
        valor: s.valorTotal,
        quantidade: s.totalProdutos,
      })),
    [placeSalesStats]
  );

  const PlaceTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0].payload as { valor?: number; quantidade?: number };

    return (
      <div className="rounded-lg border border-border bg-background/90 p-3 shadow-lg">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-sm text-foreground">
          Valor arrecadado: <span className="font-semibold">{formatCurrency(item.valor ?? 0)}</span>
        </p>
        <p className="text-sm text-foreground">
          Quantidade vendida: <span className="font-semibold">{formatQty(item.quantidade ?? 0)}</span>
        </p>
      </div>
    );
  };

  const handleAddPlace = async () => {
    const ok = await addPlace(newPlaceName);
    if (!ok) {
      const exists = places.some(p => p.name.trim().toLowerCase() === newPlaceName.trim().toLowerCase());
      if (exists) toast.error('Já existe um lugar com esse nome');
      else toast.error('Digite o nome do lugar');
      return;
    }

    toast.success('Lugar cadastrado');
    setNewPlaceName('');
    setIsAddOpen(false);
  };

  const handleRemovePlace = async (placeId: string) => {
    await removePlace(placeId);
    toast.success('Lugar excluído');
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Locais</h1>
          <p className="mt-1 text-muted-foreground">Gerencie os lugares de venda</p>
        </div>
        <div className="flex gap-3">
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Plus className="h-4 w-4" />
                Cadastrar
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Cadastrar Lugar</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="place-name">Nome do Lugar</Label>
                  <Input
                    id="place-name"
                    value={newPlaceName}
                    onChange={e => setNewPlaceName(e.target.value)}
                    placeholder="Ex: Lugar 01"
                    autoComplete="off"
                  />
                </div>
                <Button onClick={handleAddPlace} className="w-full">
                  Cadastrar
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <MetricCard title="Total de Lugares" value={places.length} icon={MapPin} />
        <MetricCard title="Lugares Ativos" value={activePlaces} icon={MapPin} variant="success" />
        <MetricCard
          title="Lugares Inativos"
          value={inactivePlaces}
          icon={MapPinOff}
          variant={inactivePlaces > 0 ? 'warning' : 'success'}
        />
      </div>

      <div className="chart-container">
        <h3 className="mb-6 text-lg font-semibold text-foreground">Valor Arrecadado por Lugar</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={placeSalesChartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(217, 33%, 17%)" />
            <XAxis dataKey="name" stroke="hsl(215, 20%, 55%)" fontSize={12} />
            <YAxis stroke="hsl(215, 20%, 55%)" fontSize={12} tickFormatter={(value) => `R$ ${value}`} />
            <Tooltip content={<PlaceTooltip />} />
            <Bar dataKey="valor" name="Valor Arrecadado" fill="hsl(199, 89%, 48%)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="chart-container">
        <h3 className="mb-6 text-lg font-semibold text-foreground">Informações Gerais</h3>
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-muted-foreground">Lugar</TableHead>
              <TableHead className="text-muted-foreground">Produtos Vendidos</TableHead>
              <TableHead className="text-muted-foreground">Valor Total</TableHead>
              <TableHead className="text-muted-foreground">Status</TableHead>
              <TableHead className="text-muted-foreground">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {places.map(place => {
              const stats = placeSalesStats.find(s => s.placeId === place.id);
              const totalProdutos = stats?.totalProdutos ?? 0;
              const valorTotal = stats?.valorTotal ?? 0;

              return (
              <TableRow key={place.id} className="table-row-hover border-border">
                <TableCell className="font-medium text-foreground">{place.name}</TableCell>
                <TableCell className="text-foreground">{totalProdutos}</TableCell>
                <TableCell className="text-foreground">R$ {valorTotal.toFixed(2)}</TableCell>
                <TableCell>
                  <StatusBadge status={place.isActive ? 'active' : 'inactive'} />
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={async () => { await togglePlaceStatus(place.id); }}
                      className={place.isActive ? 'text-critical hover:text-critical' : 'text-success hover:text-success'}
                    >
                      {place.isActive ? 'Desativar' : 'Ativar'}
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="gap-2 text-critical hover:text-critical"
                        >
                          <Trash2 className="h-4 w-4" />
                          Excluir
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Excluir lugar?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Isso vai remover o lugar do sistema, mesmo que já exista venda registrada nele.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleRemovePlace(place.id)}>
                            Excluir
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </TableCell>
              </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
