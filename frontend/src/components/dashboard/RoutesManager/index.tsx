import React, { useState, useEffect } from 'react';
import { useRoutes } from '../../../hooks/useRoutes';
import { PageHeader, Button, Input, Card, Alert, ConfirmModal, LoadingBlock, Pagination } from '../../ui';
import { Search, Plus, Map, Compass, History, List } from 'lucide-react';
import { RoutesTable } from './RoutesTable';
import { RouteFormModal } from './RouteFormModal';
import { RouteCalculator } from './RouteCalculator';
import { RouteRecommendationHistory } from './RouteRecommendationHistory';
import { DijkstraRouteCalculator } from './DijkstraRouteCalculator';
import type { Route } from '../../../types';

export const RoutesManager: React.FC = () => {
  const {
    filteredRoutes,
    loading,
    error,
    search,
    setSearch,
    createRoute,
    updateRoute,
    removeRoute,
    reload: reloadRoutes,
  } = useRoutes();

  // Tab state
  const [activeTab, setActiveTab] = useState<'registered' | 'calculate' | 'history' | 'dijkstra'>('registered');

  // Form states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);

  // Deletion state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [routeToDelete, setRouteToDelete] = useState<Route | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Reset pagination on search change
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const totalItems = filteredRoutes.length;
  const paginatedRoutes = filteredRoutes.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Success message state
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
  // History key for forcing refresh
  const [historyKey, setHistoryKey] = useState(0);

  const handleOpenCreate = () => {
    setIsEdit(false);
    setSelectedRoute(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (route: Route) => {
    setIsEdit(true);
    setSelectedRoute(route);
    setIsModalOpen(true);
  };

  const handleOpenDelete = (route: Route) => {
    setRouteToDelete(route);
    setIsDeleteOpen(true);
  };

  const handleDelete = async () => {
    if (!routeToDelete) return;
    setDeleting(true);
    try {
      await removeRoute(routeToDelete.id);
      setIsDeleteOpen(false);
    } catch (err) {
      console.error(err);
      alert('Error al eliminar la ruta.');
    } finally {
      setDeleting(false);
    }
  };

  const handleCalculatorSuccess = (msg: string) => {
    setSuccessMessage(msg);
    reloadRoutes();
    setHistoryKey((prev) => prev + 1);
    
    // Switch to registered tab so user sees their new persisted Route
    setActiveTab('registered');
    
    // Clear success message after 5 seconds
    setTimeout(() => {
      setSuccessMessage(null);
    }, 5000);
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Gestión y Ruteo de Transportes"
        description="Administra el catálogo de rutas registradas y planifica viajes inteligentes con optimización y scoring logístico."
        icon={<Map className="h-5 w-5 text-indigo-400" />}
        action={
          activeTab === 'registered' ? (
            <Button variant="primary" onClick={handleOpenCreate}>
              <Plus className="h-4 w-4 mr-1.5" />
              Nueva Ruta
            </Button>
          ) : null
        }
      />

      {error && <Alert variant="error">{error}</Alert>}
      {successMessage && <Alert variant="success">{successMessage}</Alert>}

      {/* Tabs Navigation */}
      <div className="border-b border-slate-800">
        <nav className="-mb-px flex space-x-8" aria-label="Tabs">
          <button
            onClick={() => {
              setActiveTab('registered');
              setSuccessMessage(null);
            }}
            className={`flex items-center gap-1.5 whitespace-nowrap py-3 px-1 border-b-2 font-medium text-xs uppercase tracking-wider transition-all ${
              activeTab === 'registered'
                ? 'border-indigo-500 text-indigo-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Rutas Registradas
          </button>
          <button
            onClick={() => {
              setActiveTab('calculate');
              setSuccessMessage(null);
            }}
            className={`flex items-center gap-1.5 whitespace-nowrap py-3 px-1 border-b-2 font-medium text-xs uppercase tracking-wider transition-all ${
              activeTab === 'calculate'
                ? 'border-indigo-500 text-indigo-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Planificar viaje
          </button>
          <button
            onClick={() => {
              setActiveTab('history');
              setSuccessMessage(null);
            }}
            className={`flex items-center gap-1.5 whitespace-nowrap py-3 px-1 border-b-2 font-medium text-xs uppercase tracking-wider transition-all ${
              activeTab === 'history'
                ? 'border-indigo-500 text-indigo-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <History className="h-3.5 w-3.5" />
            Mis análisis de rutas
          </button>
          <button
            onClick={() => {
              setActiveTab('dijkstra');
              setSuccessMessage(null);
            }}
            className={`flex items-center gap-1.5 whitespace-nowrap py-3 px-1 border-b-2 font-medium text-xs uppercase tracking-wider transition-all ${
              activeTab === 'dijkstra'
                ? 'border-indigo-500 text-indigo-400 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            Optimización Dijkstra
          </button>
        </nav>
      </div>

      {/* Tab Contents */}
      {activeTab === 'registered' && (
        <div className="space-y-8 animate-fadeIn">
          {/* Filters */}
          <Card className="py-4">
            <Input
              placeholder="Buscar rutas por nombre, origen o destino..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={<Search className="h-4 w-4" />}
            />
          </Card>

          {loading ? (
            <LoadingBlock />
          ) : (
            <>
              <RoutesTable
                routes={paginatedRoutes}
                onEdit={handleOpenEdit}
                onDelete={handleOpenDelete}
              />
              <Pagination
                currentPage={currentPage}
                totalItems={totalItems}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </div>
      )}

      {activeTab === 'calculate' && (
        <div className="animate-fadeIn">
          <RouteCalculator onSuccess={handleCalculatorSuccess} />
        </div>
      )}

      {activeTab === 'history' && (
        <div className="animate-fadeIn">
          <RouteRecommendationHistory key={historyKey} />
        </div>
      )}

      {activeTab === 'dijkstra' && (
        <div className="animate-fadeIn">
          <DijkstraRouteCalculator onSuccess={handleCalculatorSuccess} />
        </div>
      )}

      {/* Create/Edit Modal */}
      <RouteFormModal
        isOpen={isModalOpen}
        isEdit={isEdit}
        route={selectedRoute}
        createRoute={createRoute}
        updateRoute={updateRoute}
        onClose={() => setIsModalOpen(false)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Desactivar Ruta"
        message={`¿Está seguro de que desea eliminar lógicamente la ruta "${routeToDelete?.name}"? Ya no aparecerá en las nuevas asignaciones de entregas.`}
        confirmText="Eliminar"
        isDanger
        isLoading={deleting}
      />
    </div>
  );
};

export default RoutesManager;