import React from 'react';
import { useAuth } from '../context/AuthContext';
import AdminDashboard from './dashboards/admin/AdminDashboard';
import SupervisorDashboard from './dashboards/supervisor/SupervisorDashboard';
import OperatorDashboard from './dashboards/operator/OperatorDashboard';
import AnalystDashboard from './dashboards/analyst/AnalystDashboard';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../components/ui/Button';

export const Dashboard: React.FC = () => {
  const { user, logout } = useAuth();

  const role = user?.role;

  switch (role) {
    case 'ADMIN':
      return <AdminDashboard />;
    case 'SUPERVISOR':
      return <SupervisorDashboard />;
    case 'OPERATOR':
      return <OperatorDashboard />;
    case 'ANALYST':
      return <AnalystDashboard />;
    default:
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-950 p-6 text-center">
          <div className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900/60 p-8 space-y-8">
            <div className="h-12 w-12 bg-rose-500/10 border border-rose-500/25 rounded-xl flex items-center justify-center mx-auto text-rose-400">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div className="space-y-2">
              <h2 className="text-md font-bold text-slate-100 uppercase tracking-wider">Acceso denegado o Rol Inválido</h2>
              <p className="text-xs text-slate-400 leading-relaxed">
                Tu cuenta ({user?.username}) no cuenta con un rol válido asignado en el sistema ({role || 'SIN ROL'}). Contacte a un administrador del sistema.
              </p>
            </div>
            <Button variant="secondary" onClick={logout} className="w-full justify-center">
              Cerrar Sesión
            </Button>
          </div>
        </div>
      );
  }
};

export default Dashboard;
