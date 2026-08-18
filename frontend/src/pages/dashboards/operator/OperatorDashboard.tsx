import React, { useState } from 'react';
import { DashboardLayout } from '../../../components/layout/DashboardLayout';
import MyDeliveriesTab from './MyDeliveriesTab';
import FuelManager from '../../../components/dashboard/FuelManager';

export const OperatorDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState('mis_entregas');

  const getTabTitle = () => {
    switch (activeTab) {
      case 'mis_entregas':
        return 'Mis Entregas Asignadas';
      case 'combustible':
        return 'Registro de Consumo de Combustible';
      default:
        return 'Panel Operador';
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'mis_entregas':
        return <MyDeliveriesTab />;
      case 'combustible':
        return <FuelManager />;
      default:
        return <div>Sección no encontrada.</div>;
    }
  };

  return (
    <DashboardLayout
      role="OPERATOR"
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      title={getTabTitle()}
    >
      {renderContent()}
    </DashboardLayout>
  );
};
export default OperatorDashboard;
