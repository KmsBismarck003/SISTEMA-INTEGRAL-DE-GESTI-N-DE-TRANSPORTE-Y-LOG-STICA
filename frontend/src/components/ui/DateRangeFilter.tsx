import React from 'react';
import { Input } from './Input';

interface DateRangeFilterProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  className?: string;
}

export const DateRangeFilter: React.FC<DateRangeFilterProps> = ({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  className = '',
}) => (
  <div className={`grid grid-cols-1 md:grid-cols-2 gap-4 ${className}`}>
    <Input
      label="Desde la Fecha"
      type="date"
      value={startDate}
      onChange={(e) => onStartDateChange(e.target.value)}
    />
    <Input
      label="Hasta la Fecha"
      type="date"
      value={endDate}
      onChange={(e) => onEndDateChange(e.target.value)}
    />
  </div>
);