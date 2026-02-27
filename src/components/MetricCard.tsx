import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MetricCardProps {
  title: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  icon: LucideIcon;
  variant?: 'default' | 'success' | 'warning' | 'critical';
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  variant = 'default',
  trend,
}) => {
  const iconBgClasses = {
    default: 'bg-primary/10 text-primary',
    success: 'bg-success/10 text-success',
    warning: 'bg-warning/10 text-warning',
    critical: 'bg-critical/10 text-critical',
  };

  const glowClasses = {
    default: '',
    success: 'glow-success',
    warning: 'glow-warning',
    critical: 'glow-critical',
  };

  const renderValue = () => {
    if (typeof value === 'string' || typeof value === 'number') {
      return <p className="mt-2 text-3xl font-bold text-foreground">{value}</p>;
    }
    return <div className="mt-2 text-foreground leading-tight">{value}</div>;
  };

  return (
    <div className={cn('metric-card animate-fade-in', glowClasses[variant])}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          {renderValue()}
          {subtitle && (
            <p className="mt-1 text-sm text-muted-foreground leading-snug">{subtitle}</p>
          )}
          {trend && (
            <p className={cn(
              'mt-2 text-sm font-medium',
              trend.isPositive ? 'text-success' : 'text-critical'
            )}>
              {trend.isPositive ? '↑' : '↓'} {Math.abs(trend.value)}%
            </p>
          )}
        </div>
        <div className={cn(
          'flex h-12 w-12 items-center justify-center rounded-xl',
          iconBgClasses[variant]
        )}>
          <Icon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
};
