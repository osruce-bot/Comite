import React, { useMemo } from 'react';
import { Incident, IncidentPhase } from '../types';
import { getDaysRemaining, formatDate, getSeverityColor } from '../utils';
import { AlertTriangle, Plus, Search, Calendar } from 'lucide-react';

interface DashboardProps {
  incidents: Incident[];
  onSelectIncident: (incident: Incident) => void;
  onNewIncident: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ incidents, onSelectIncident, onNewIncident }) => {
  
  // No filters applied, just displaying incidents (sorted by ID descending)
  const displayIncidents = useMemo(() => {
      // Sort by ID descending (newest ID first)
      // Using numeric: true to handle #10 vs #2 correctly
      return [...incidents].sort((a, b) => 
        b.id.localeCompare(a.id, undefined, { numeric: true, sensitivity: 'base' })
      );
  }, [incidents]);

  const alerts = useMemo(() => {
    return incidents.filter(incident => {
      if (incident.isClosed) return false;
      
      let deadline = null;
      if (incident.status === IncidentPhase.REGISTRO || incident.status === IncidentPhase.DESCARGO) {
          deadline = incident.dateDescargoDeadline;
      } else if (incident.status === IncidentPhase.RESOLUCION) {
          deadline = incident.dateResolutionDeadline;
      } else if (incident.status === IncidentPhase.APELACION) {
          deadline = incident.dateAppealDeadline;
      }
      
      if (!deadline) return false;
      const days = getDaysRemaining(deadline);
      return days <= 1; // Alert if 1 day or less (including overdue)
    });
  }, [incidents]);

  return (
    <div className="space-y-6">
      {/* Proactive Alerts Section */}
      {alerts.length > 0 && (
        <div className="bg-white border-l-4 border-red-500 shadow-md rounded-r-lg p-4 animate-pulse-slow">
          <div className="flex items-start">
            <div className="flex-shrink-0">
              <AlertTriangle className="h-6 w-6 text-red-500" aria-hidden="true" />
            </div>
            <div className="ml-3 w-full">
              <h3 className="text-lg font-bold text-red-700">
                Alertas de Vencimiento ({alerts.length})
              </h3>
              <p className="text-sm text-red-600 mb-2">
                Las siguientes incidencias están a punto de vencer en su fase actual (1 día o menos):
              </p>
              <div className="bg-red-50 rounded-md p-2 mt-2">
                <ul className="list-none space-y-2">
                  {alerts.map(alert => {
                    let deadline = null;
                    if (alert.status === IncidentPhase.REGISTRO || alert.status === IncidentPhase.DESCARGO) {
                        deadline = alert.dateDescargoDeadline;
                    } else if (alert.status === IncidentPhase.RESOLUCION) {
                        deadline = alert.dateResolutionDeadline;
                    } else if (alert.status === IncidentPhase.APELACION) {
                        deadline = alert.dateAppealDeadline;
                    }

                    const days = deadline ? getDaysRemaining(deadline) : 0;
                    
                    return (
                      <li 
                        key={alert.internalId} 
                        className="flex justify-between items-center bg-white p-2 rounded border border-red-200 cursor-pointer hover:bg-red-100 transition"
                        onClick={() => onSelectIncident(alert)}
                      >
                        <span className="font-medium text-red-800">
                          #{alert.id} - Dpto {alert.apartment}
                        </span>
                        <span className="text-xs text-red-600 font-semibold px-2 py-1 bg-red-100 rounded-full">
                           {alert.status} - {days < 0 ? `Vencido hace ${Math.abs(days)} días` : days === 0 ? 'Vence HOY' : 'Vence Mañana'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4">
        <div>
            <h1 className="text-2xl font-bold text-gray-900">Historial de Incidencias</h1>
            <p className="text-sm text-gray-500">Gestión y monitoreo del Edificio Zafiro</p>
        </div>
        <button
          onClick={onNewIncident}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-zafiro-600 hover:bg-zafiro-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zafiro-500"
        >
          <Plus className="-ml-1 mr-2 h-5 w-5" />
          Nueva Incidencia
        </button>
      </div>

      {/* Results Table */}
      <div className="flex flex-col">
        <div className="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
          <div className="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
            <div className="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Incidente
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Dpto
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider hidden md:table-cell w-1/3">
                      Descripción / Asunto
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Estado / Fase
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Vencimiento Fase
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Sanción
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {displayIncidents.length === 0 ? (
                      <tr>
                          <td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-500 flex flex-col items-center justify-center">
                              <Search className="h-8 w-8 text-gray-300 mb-2" />
                              No se encontraron incidencias registradas.
                          </td>
                      </tr>
                  ) : displayIncidents.map((incident) => {
                    
                    let nextDeadline = null;
                    // Logic to determine which deadline to show based on current status
                    if (incident.status === IncidentPhase.REGISTRO || incident.status === IncidentPhase.DESCARGO) {
                        nextDeadline = incident.dateDescargoDeadline;
                    } else if (incident.status === IncidentPhase.RESOLUCION) {
                        nextDeadline = incident.dateResolutionDeadline;
                    } else if (incident.status === IncidentPhase.APELACION) {
                        nextDeadline = incident.dateAppealDeadline;
                    }
                    
                    const daysRemaining = nextDeadline ? getDaysRemaining(nextDeadline) : null;
                    const isUrgent = daysRemaining !== null && daysRemaining <= 1;

                    return (
                      <tr 
                        key={incident.internalId} 
                        onClick={() => onSelectIncident(incident)}
                        className="hover:bg-gray-50 cursor-pointer transition-colors duration-150 group"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div>
                              <div className="text-sm font-bold text-gray-900 group-hover:text-zafiro-600 transition">#{incident.id}</div>
                              <div className="text-xs text-gray-500 flex items-center mt-1">
                                  <Calendar className="h-3 w-3 mr-1" />
                                  {formatDate(incident.dateIncident)}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-gray-900 font-semibold">{incident.apartment}</div>
                        </td>
                        <td className="px-6 py-4 hidden md:table-cell max-w-xs">
                           {incident.title ? (
                                <>
                                    <div className="text-sm font-semibold text-gray-900 truncate" title={incident.title}>
                                        {incident.title}
                                    </div>
                                    <div className="text-xs text-gray-500 truncate" title={incident.adminReport}>
                                        {incident.adminReport}
                                    </div>
                                </>
                            ) : (
                                <div className="text-sm text-gray-500 truncate" title={incident.adminReport}>
                                    {incident.adminReport}
                                </div>
                            )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                            incident.isClosed ? 'bg-gray-100 text-gray-800' : 
                            incident.status === IncidentPhase.REGISTRO ? 'bg-blue-100 text-blue-800' :
                            incident.status === IncidentPhase.DESCARGO ? 'bg-purple-100 text-purple-800' :
                            incident.status === IncidentPhase.RESOLUCION ? 'bg-orange-100 text-orange-800' :
                            'bg-yellow-100 text-yellow-800'
                          }`}>
                            {incident.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {incident.isClosed ? (
                             <span className="text-sm text-gray-400 italic">Caso Cerrado</span>
                          ) : nextDeadline ? (
                            <div className={`text-sm ${isUrgent ? 'text-red-600 font-bold bg-red-50 px-2 py-1 rounded inline-block' : 'text-gray-900'}`}>
                              {formatDate(nextDeadline)}
                              <span className="block text-xs text-gray-500 font-normal">
                                {daysRemaining! < 0 ? `Vencido (${Math.abs(daysRemaining!)} días)` : `${daysRemaining} días rest.`}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-gray-500">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                            {incident.severity ? (
                                <div className="flex flex-col">
                                    <span className={`px-2 py-1 text-xs text-center rounded border ${getSeverityColor(incident.severity)} mb-1`}>
                                        {incident.severity}
                                    </span>
                                    {incident.sanctionAmount ? (
                                        <span className="text-xs text-gray-600 font-medium">S/ {incident.sanctionAmount.toFixed(2)}</span>
                                    ) : null}
                                </div>
                            ) : (
                                <span className="text-xs text-gray-400">--</span>
                            )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};