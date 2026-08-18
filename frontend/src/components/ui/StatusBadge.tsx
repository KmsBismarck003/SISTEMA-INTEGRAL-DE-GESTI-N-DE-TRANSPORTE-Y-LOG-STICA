import React from 'react';
import type { BadgeVariant } from '../../utils/status';
import { Badge } from './Badge';

interface StatusBadgeProps {
  label: string;
  variant: BadgeVariant;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ label, variant, className = '' }) => (
  <Badge variant={variant} className={className}>
    {label}
  </Badge>
);