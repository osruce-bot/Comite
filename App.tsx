import React, { useState, useEffect, useRef } from 'react';
import { Dashboard } from './components/Dashboard';
import { IncidentDetail } from './components/IncidentDetail';
import { UITSettings } from './components/UITSettings';
import { NewIncidentModal } from './components/NewIncidentModal';
import { Login } from './components/Login';
import { Incident, UITConfig } from './types';
import { dataService } from './services/dataService';
import { authService, User } from './services/authService';
import { LayoutDashboard, Settings, RefreshCw, LogOut, CloudLightning } from 'lucide-react';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [currentView, setCurrentView] = useState<'dashboard' | 'detail' | 'settings'>('dashboard');
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [uitConfigs, setUitConfigs] = useState<UITConfig[]>([]);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // 'idle' | 'syncing' | 'done' | 'error'
  const [syncStatus, setSyncStatus] = useState<string>('idle'); 
  const isSyncingRef = useRef(false); // Ref para evitar condiciones de carrera en intervalos

  // Load initial data and auth state
  useEffect(() => {
    // Check for logged in user
    const user = authService.getCurrentUser();
    if (user) setCurrentUser(user);

    setIncidents(dataService.getIncidents());
    setUitConfigs(dataService.getUITConfigs());

    // Sincronización inicial al cargar
    handleSync(true);
  }, []);

  // POLLING: Sincronización automática cada 15 segundos para traer cambios de Google Sheets
  useEffect(() => {
    if (!currentUser) return;

    const intervalId = setInterval(() => {
        // Solo sincronizamos si no hay una sincronización en curso
        if (syncStatus === 'idle' && !isSyncingRef.current) {
            console.log("Auto-sync background...");
            handleSync(true);
        }
    }, 15000); // 15 segundos

    return () => clearInterval(intervalId);
  }, [currentUser, syncStatus]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    // Disparar sync al entrar
    setTimeout(() => handleSync(true), 1000);
  };

  const handleLogout = () => {
    authService.logout();
    setCurrentUser(null);
    setSelectedIncident(null);
    setCurrentView('dashboard');
  };

  const handleSync = async (isBackground = false) => {
      if (isSyncingRef.current) return;
      
      isSyncingRef.current = true;
      if (!isBackground) setSyncStatus('syncing');

      try {
        // Intentamos sincronizar (Bidireccional)
        const result = await dataService.syncWithCloud();
        
        // CRITICO: Recargamos datos locales INMEDIATAMENTE para reflejar cambios de Sheets
        const updatedIncidents = dataService.getIncidents();
        const updatedUIT = dataService.getUITConfigs();
        
        setIncidents(updatedIncidents);
        setUitConfigs(updatedUIT);
        
        // Si estamos viendo un detalle, intentamos actualizarlo con los datos nuevos
        if (selectedIncident) {
            const refreshedCurrent = updatedIncidents.find(i => i.internalId === selectedIncident.internalId);
            if (refreshedCurrent) {
                // Solo actualizamos si hay cambios reales para evitar re-renders molestos
                // Por simplicidad, actualizamos el estado.
                 setSelectedIncident(refreshedCurrent);
            }
        }

        if (result.success) {
            if (!isBackground) {
                setSyncStatus('done');
                setTimeout(() => setSyncStatus('idle'), 3000);
            }
        } else {
            if (!isBackground) {
                setSyncStatus('error');
                setTimeout(() => setSyncStatus('idle'), 5000);
                alert(`Error: ${result.message}`);
            }
        }
      } catch (error) {
          console.error("Sync fatal error", error);
          if (!isBackground) setSyncStatus('error');
      } finally {
          isSyncingRef.current = false;
          // Si fue background, volvemos a idle inmediatamente si no hubo error visual
          if (isBackground && syncStatus !== 'error') setSyncStatus('idle');
      }
  };

  const handleCreateIncident = async (newIncident: Incident) => {
    dataService.saveIncident(newIncident);
    setIncidents(dataService.getIncidents()); // Refresh UI immediate
    
    // Trigger Push Sync
    await handleSync(true); 
  };

  const handleUpdateIncident = async (updated: Incident) => {
    dataService.saveIncident(updated);
    setIncidents(dataService.getIncidents());
    setSelectedIncident(updated); // Keep detail view updated
    
    // Trigger Push Sync
    await handleSync(true);
  };

  const handleSaveUIT = async (config: UITConfig) => {
      dataService.saveUITConfig(config);
      setUitConfigs(dataService.getUITConfigs());
      alert("Configuración guardada. Sincronizando...");
      
      // Trigger Push Sync
      await handleSync(true);
  };

  // If not logged in, show Login Screen
  if (!currentUser) {
    return <Login onLoginSuccess={handleLogin} />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-100">
      {/* Navbar */}
      <nav className="bg-zafiro-800 text-white shadow-lg sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-2 cursor-pointer" onClick={() => { setCurrentView('dashboard'); setSelectedIncident(null); }}>
              <div className="bg-white p-1 rounded-full">
                  <span className="text-zafiro-800 font-bold text-xl px-2">Z</span>
              </div>
              <span className="font-bold text-lg hidden sm:block">Comité de Orden y Convivencia</span>
            </div>
            
            <div className="flex items-center space-x-4">
               {/* User Info */}
               <div className="hidden md:flex flex-col items-end mr-2">
                   <span className="text-sm font-semibold">{currentUser.name}</span>
                   <span className="text-xs text-zafiro-200">{currentUser.role === 'ADMIN' ? 'Administrador' : 'Usuario'}</span>
               </div>

               {/* Sync Button */}
               <button 
                onClick={() => handleSync(false)}
                disabled={syncStatus === 'syncing' || isSyncingRef.current}
                className={`flex items-center space-x-1 text-xs py-1 px-3 rounded transition border border-transparent hover:border-white/20 ${
                    syncStatus === 'error' ? 'bg-red-600' :
                    syncStatus === 'done' ? 'bg-green-600' :
                    (syncStatus === 'syncing' || isSyncingRef.current) ? 'bg-zafiro-700' :
                    'bg-zafiro-900'
                }`}
                title="Sincronizar App <-> Google Sheets"
               >
                 <RefreshCw className={`h-4 w-4 ${syncStatus === 'syncing' || isSyncingRef.current ? 'animate-spin' : ''}`} />
                 <span className="hidden sm:inline">
                     {syncStatus === 'idle' && !isSyncingRef.current ? 'Sincronizar' : 
                      (syncStatus === 'syncing' || isSyncingRef.current) ? 'Sincronizando...' : 
                      syncStatus === 'error' ? 'Error' : 'Actualizado'}
                 </span>
               </button>

              <button 
                onClick={() => { setCurrentView('dashboard'); setSelectedIncident(null); }}
                className={`flex items-center space-x-1 px-3 py-2 rounded-md hover:bg-zafiro-700 transition ${currentView === 'dashboard' ? 'bg-zafiro-900' : ''}`}
                title="Dashboard de Incidencias"
              >
                <LayoutDashboard className="h-5 w-5" />
                <span className="hidden md:inline text-sm">Incidencias</span>
              </button>
              
              {currentUser.role === 'ADMIN' && (
                <>
                    {/* Botón explícito para Configuración de UIT */}
                    <button 
                        onClick={() => { setCurrentView('settings'); setSelectedIncident(null); }}
                        className={`flex items-center space-x-1 px-3 py-2 rounded-md hover:bg-zafiro-700 transition ${currentView === 'settings' ? 'bg-zafiro-900' : ''}`}
                        title="Configurar valor de UIT por año"
                    >
                        <Settings className="h-5 w-5" />
                        <span className="hidden md:inline text-sm">Configurar UIT</span>
                    </button>
                </>
              )}

              <button 
                onClick={handleLogout}
                className="p-2 rounded-md hover:bg-red-600 transition-colors ml-2"
                title="Cerrar Sesión"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {currentView === 'dashboard' && !selectedIncident && (
            <Dashboard 
                incidents={incidents} 
                onSelectIncident={(i) => {
                    setSelectedIncident(i);
                    setCurrentView('detail');
                }}
                onNewIncident={() => setIsModalOpen(true)}
            />
        )}

        {currentView === 'detail' && selectedIncident && (
            <IncidentDetail 
                incident={selectedIncident} 
                onBack={() => {
                    setSelectedIncident(null);
                    setCurrentView('dashboard');
                }}
                onUpdate={handleUpdateIncident}
                uitConfigs={uitConfigs}
            />
        )}

        {/* Settings View */}
        {currentView === 'settings' && currentUser.role === 'ADMIN' && (
            <UITSettings configs={uitConfigs} onSave={handleSaveUIT} />
        )}
        
        {/* Permission Denied Fallback */}
        {currentView === 'settings' && currentUser.role !== 'ADMIN' && (
             <div className="text-center py-20">
                 <h2 className="text-xl font-bold text-gray-700">Acceso Denegado</h2>
                 <p className="text-gray-500">No tiene permisos para ver la configuración de UIT.</p>
             </div>
        )}

      </main>

      <NewIncidentModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleCreateIncident} 
      />
    </div>
  );
};

export default App;