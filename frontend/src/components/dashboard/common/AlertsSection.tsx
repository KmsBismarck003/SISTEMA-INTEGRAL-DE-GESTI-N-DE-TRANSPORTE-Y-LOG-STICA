import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../ui/Card';
import type { AlertItem } from '../../../types';
import { Button } from '../../ui/Button';

interface AlertsSectionProps {
  alerts: AlertItem[];
  title: string;
  description: string;
  actionLabel: string;
  onAction: (actionTab: string) => void;
}

export const AlertsSection: React.FC<AlertsSectionProps> = ({
  alerts,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  if (alerts.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <AlertTriangle size={14} strokeWidth={1.75} style={{ color: 'var(--warning)', flexShrink: 0 }} />
          <CardTitle>{title}</CardTitle>
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-1.5">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`flex items-center justify-between py-2.5 px-3 rounded-md border text-xs ${
              alert.type === 'error'
                ? 'bg-[var(--danger-subtle)] border-rose-500/15 text-[var(--danger)]'
                : 'bg-[var(--warning-subtle)] border-amber-500/15 text-[var(--warning)]'
            }`}
          >
            <span className="flex items-center gap-2">
              <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${alert.type === 'error' ? 'bg-[var(--danger)]' : 'bg-[var(--warning)]'}`} />
              {alert.message}
            </span>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onAction(alert.actionTab)}
              className="ml-3 shrink-0"
            >
              {actionLabel}
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
};