import React, { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { MetricCard } from '@/components/MetricCard';
import { StatusBadge } from '@/components/StatusBadge';
import { Package, AlertTriangle, AlertCircle, CheckCircle, Plus, Minus, PackagePlus, Trash2 } from 'lucide-react';
import { getStockStatus } from '@/types';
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
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { toast } from 'sonner';
import type { TooltipProps } from 'recharts';

export const Estoque: React.FC = () => {
  const { products, places, addProduct, toggleProductStatus, removeProduct, addStockBatch, removeStockBatchAndAddRevenue, sales } = useApp();
  const [addItems, setAddItems] = useState<Record<string, number>>({});
  const [removeItems, setRemoveItems] = useState<Record<string, number>>({});
  const [selectedPlaceId, setSelectedPlaceId] = useState('');
  const [responsibleName, setResponsibleName] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);
  const [isNewProductOpen, setIsNewProductOpen] = useState(false);

  const [newProductCode, setNewProductCode] = useState('');
  const [newProductName, setNewProductName] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');


  const formatQty = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 0 });
  const formatCurrency = (value: number) => `R$ ${value.toFixed(2)}`;

  const totalProducts = products.reduce((acc, p) => acc + p.quantity, 0);
  const normalStock = products.filter(p => getStockStatus(p.quantity) === 'normal').length;
  const lowStock = products.filter(p => getStockStatus(p.quantity) === 'low').length;
  const criticalStock = products.filter(p => getStockStatus(p.quantity) === 'critical').length;

  // Vendas por prduto
  const salesByProduct = products.map(p => {
    const productSales = sales.filter(s => s.productId === p.id);
    const totalQty = productSales.reduce((acc, s) => acc + s.quantity, 0);
    const totalValue = productSales.reduce((acc, s) => acc + s.totalValue, 0);
    return {
      name: p.name.replace('Prduto ', ''),
      vendas: totalQty,
      valor: totalValue,
    };
  });

  const SalesTooltip = ({ active, payload, label }: TooltipProps<number, string>) => {
    if (!active || !payload || payload.length === 0) return null;
    const item = payload[0].payload as { vendas?: number; valor?: number };

    return (
      <div className="rounded-lg border border-border bg-background/90 p-3 shadow-lg">
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-sm text-foreground">
          Quantidade vendida: <span className="font-semibold">{formatQty(item.vendas ?? 0)}</span>
        </p>
        {typeof item.valor === 'number' && (
          <p className="text-sm text-foreground">
            Valor vendido: <span className="font-semibold">{formatCurrency(item.valor)}</span>
          </p>
        )}
      </div>
    );
  };

  const handleAddStock = async () => {
    const hasAnyItem = Object.values(addItems).some(q => q > 0);
    if (!hasAnyItem) {
      toast.error('Selecione pelo menos 1 produto com quantidade');
      return;
    }
    await addStockBatch(addItems);
    toast.success('Itens adicionados ao estoque');
    setAddItems({});
    setIsAddOpen(false);
  };

  const handleRemoveStock = async () => {
    const hasAnyItem = Object.values(removeItems).some(q => q > 0);
    if (!hasAnyItem) {
      toast.error('Selecione pelo menos 1 produto com quantidade');
      return;
    }
    const place = selectedPlaceId ? places.find(p => p.id === selectedPlaceId) : null;
    if (!place) {
      toast.error('Selecione o lugar da retirada');
      return;
    }
    if (!responsibleName.trim()) {
      toast.error('Informe quem realizou a retirada');
      return;
    }
    const success = await removeStockBatchAndAddRevenue(removeItems, { placeId: selectedPlaceId, responsibleName });
    if (success) {
      toast.success('Itens removidos do estoque');
      setRemoveItems({});
      setSelectedPlaceId('');
      setResponsibleName('');
      setIsRemoveOpen(false);
    } else {
      toast.error('Quantidade insuficiente em estoque');
    }
  };

  const handleAddProduct = async () => {
    const price = Number(newProductPrice);
    const ok = await addProduct(newProductCode, newProductName, price);
    if (!ok) {
      const codeExists = products.some(
        p => p.code.trim().toUpperCase() === newProductCode.trim().toUpperCase()
      );
      if (codeExists) toast.error('Já existe um produto com esse código');
      else toast.error('Preencha código, nome e preço válido');
      return;
    }

    toast.success('Produto adicionado');
    setNewProductCode('');
    setNewProductName('');
    setNewProductPrice('');
    setIsNewProductOpen(false);
  };

  const handleRemoveProduct = async (productId: string) => {
    const ok = await removeProduct(productId);
    if (!ok) {
      toast.error('Não é possível excluir um produto que ainda tem estoque');
      return;
    }
    toast.success('Produto excluído');
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Estoque</h1>
          <p className="mt-1 text-muted-foreground">Gerencie o estoque de produtos</p>
        </div>
        <div className="flex gap-3">
          <Dialog open={isNewProductOpen} onOpenChange={setIsNewProductOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <PackagePlus className="h-4 w-4" />
                Adicionar produto
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo Produto</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="new-product-code">Código</Label>
                  <Input
                    id="new-product-code"
                    placeholder="Ex: DIN006"
                    value={newProductCode}
                    onChange={(e) => setNewProductCode(e.target.value)}
                    autoComplete="off"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-product-name">Nome</Label>
                  <Input
                    id="new-product-name"
                    placeholder="Ex: Prduto Morango"
                    value={newProductName}
                    onChange={(e) => setNewProductName(e.target.value)}
                    autoComplete="off"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-product-price">Preço</Label>
                  <Input
                    id="new-product-price"
                    type="number"
                    inputMode="decimal"
                    step="0.01"
                    min="0"
                    placeholder="Ex: 6.00"
                    value={newProductPrice}
                    onChange={(e) => setNewProductPrice(e.target.value)}
                  />
                </div>

                <Button onClick={handleAddProduct} className="w-full">
                  Salvar
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-success text-success-foreground hover:bg-success/90">
                <Plus className="h-4 w-4" />
                Adicionar
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Adicionar ao Estoque</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Produto</Label>
                  <ProductQtyPicker products={products} items={addItems} setItems={setAddItems} />
                </div>
                <Button onClick={handleAddStock} className="w-full bg-success text-success-foreground hover:bg-success/90">
                  Confirmar
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isRemoveOpen} onOpenChange={setIsRemoveOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2 border-critical text-critical hover:bg-critical/10">
                <Minus className="h-4 w-4" />
                Retirar
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Retirar do Estoque</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label>Produto</Label>
                  <ProductQtyPicker products={products} items={removeItems} setItems={setRemoveItems} />
                </div>
                <div className="space-y-2">
                  <Label>Local da retirada</Label>
                  <div className="flex flex-wrap gap-2">
                    {places.filter(p => p.isActive).map(place => (
                      <Button
                        key={place.id}
                        type="button"
                        variant={selectedPlaceId === place.id ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setSelectedPlaceId(place.id)}
                      >
                        {place.name}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Responsável</Label>
                  <Input
                    placeholder="Quem realizou a retirada"
                    value={responsibleName}
                    onChange={(e) => setResponsibleName(e.target.value)}
                  />
                </div>
                <Button onClick={handleRemoveStock} className="w-full bg-critical text-critical-foreground hover:bg-critical/90">
                  Confirmar
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Total de Produtos"
          value={totalProducts}
          subtitle="unidades em estoque"
          icon={Package}
        />
        <MetricCard
          title="Estoque Normal"
          value={normalStock}
          subtitle="≥ 20 unidades"
          icon={CheckCircle}
          variant="success"
        />
        <MetricCard
          title="Estoque Baixo"
          value={lowStock}
          subtitle="≤ 10 unidades"
          icon={AlertTriangle}
          variant="warning"
        />
        <MetricCard
          title="Estoque Crítico"
          value={criticalStock}
          subtitle="≤ 5 unidades"
          icon={AlertCircle}
          variant="critical"
        />
      </div>

      {/* Chart */}
      <div className="chart-container">
        <h3 className="mb-6 text-lg font-semibold text-foreground">Quantidade Vendida por Prduto</h3>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={salesByProduct}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(217, 33%, 17%)" />
            <XAxis dataKey="name" stroke="hsl(215, 20%, 55%)" fontSize={12} />
            <YAxis stroke="hsl(215, 20%, 55%)" fontSize={12} />
            <Tooltip content={<SalesTooltip />} />
            <Bar dataKey="vendas" fill="hsl(38, 92%, 50%)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Table */}
      <div className="chart-container">
        <h3 className="mb-6 text-lg font-semibold text-foreground">Informações Gerais</h3>
        <Table>
          <TableHeader>
            <TableRow className="border-border hover:bg-transparent">
              <TableHead className="text-muted-foreground">Código</TableHead>
              <TableHead className="text-muted-foreground">Produto</TableHead>
              <TableHead className="text-muted-foreground">Quantidade</TableHead>
              <TableHead className="text-muted-foreground">Preço</TableHead>
              <TableHead className="text-muted-foreground">Status estoque</TableHead>
              <TableHead className="text-muted-foreground">Status Situação</TableHead>
              <TableHead className="text-muted-foreground">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.map(product => (
              <TableRow key={product.id} className="table-row-hover border-border">
                <TableCell className="font-mono text-muted-foreground">{product.code}</TableCell>
                <TableCell className="font-medium text-foreground">{product.name}</TableCell>
                <TableCell className="text-foreground">{product.quantity}</TableCell>
                <TableCell className="text-foreground">R$ {product.price.toFixed(2)}</TableCell>
                <TableCell>
                  <StatusBadge status={getStockStatus(product.quantity)} />
                </TableCell>
                <TableCell>
                  <StatusBadge status={product.isActive ? 'active' : 'inactive'} />
                </TableCell>
                <TableCell>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={async () => { await toggleProductStatus(product.id); }}
                    className={product.isActive ? 'text-critical hover:text-critical' : 'text-success hover:text-success'}
                  >
                    {product.isActive ? 'Desativar' : 'Ativar'}
                  </Button>

                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={product.quantity > 0}
                        className="gap-2 text-critical hover:text-critical"
                      >
                        <Trash2 className="h-4 w-4" />
                        Excluir
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Excluir produto?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Isso vai remover o produto do sistema, mesmo que já tenha sido usado em vendas.
                          Produtos com estoque não podem ser excluídos.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleRemoveProduct(product.id)}>
                          Excluir
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
