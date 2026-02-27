import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Product } from '@/types';

type Props = {
  products: Product[];
  items: Record<string, number>;
  setItems: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  step?: number;
  showPrice?: boolean;
};

export function ProductQtyPicker({ products, items, setItems, step = 1, showPrice }: Props) {
  const setQty = (id: string, qty: number) =>
    setItems(prev => ({ ...prev, [id]: Math.max(0, Math.floor(Number.isFinite(qty) ? qty : 0)) }));

  const bump = (id: string, delta: number) => setQty(id, (items[id] ?? 0) + delta);

  return (
    <div className="grid gap-2">
      {products.map(p => (
        <div key={p.id} className="grid grid-cols-[1fr_auto] items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="justify-start"
            onClick={() => bump(p.id, step)}
          >
            {p.name}
            {showPrice ? ` (R$ ${p.price.toFixed(2)})` : ''}
          </Button>
          <div className="flex items-center gap-2">
            <div className="text-sm text-muted-foreground">{p.quantity}</div>
            <Button type="button" variant="outline" size="sm" onClick={() => bump(p.id, -step)}>
              -
            </Button>
            <Input
              type="number"
              min="0"
              value={String(items[p.id] ?? 0)}
              onChange={e => setQty(p.id, parseInt(e.target.value || '0', 10))}
              className="w-20"
            />
            <Button type="button" variant="outline" size="sm" onClick={() => bump(p.id, step)}>
              +
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
