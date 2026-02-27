import React from 'react';
import { cn } from '@/lib/utils';
import { StockStatus } from '@/types';

interface StatusBadgeProps {
  status: StockStatus | 'active' | 'inactive';
  className?: string;
}

const statusConfig = {
  normal: { label: 'Normal', className: 'status-normal' },
  low: { label: 'Baixo', className: 'status-low' },
  critical: { label: 'Crítico', className: 'status-critical' },
  active: { label: 'Ativo', className: 'status-normal' },
  inactive: { label: 'Inativo', className: 'status-critical' },
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, className }) => {
  const config = statusConfig[status];
  
  return (
    <span className={cn(
      'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium',
      config.className,
      className
    )}>
      {config.label}
    </span>
  );
};
