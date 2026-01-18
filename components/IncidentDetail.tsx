import React, { useState, useEffect } from 'react';
import { Incident, IncidentPhase, Severity, UITConfig } from '../types';
import { addDays, formatDate, getDaysRemaining, calculateSanction } from '../utils';
import { ArrowLeft, Calendar, Save, AlertCircle, FileText, Gavel, ShieldAlert, Check, Sparkles, Loader2, Bot } from 'lucide-react';
import { dataService } from '../services/dataService';
import { aiService } from '../services/aiService';

interface IncidentDetailProps {
  incident: Incident;
  onBack: () => void;
  onUpdate: (updated: Incident) => void;
  uitConfigs: UITConfig[];
}

export const IncidentDetail: React.FC<IncidentDetailProps> = ({ incident, onBack, onUpdate, uitConfigs }) => {
  const [formData, setFormData] = useState<Incident>(incident);
  const [activeTab, setActiveTab] = useState<'info' | 'process'>('info');
  const [currentUIT, setCurrentUIT] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [summarizingField, setSummarizingField] = useState<string | null>(null);
  const [sanctionDisplay, setSanctionDisplay] = useState((incident.sanctionAmount || 0).toFixed(2));

  useEffect(() => {
    // Determine UIT based on incident year
    const year = new Date(formData.dateIncident).getFullYear();
    const config = uitConfigs.find(c => c.year === year);
    setCurrentUIT(config ? config.value : 0);
  }, [formData.dateIncident, uitConfigs]);

  const handleChange = (field: keyof Incident, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const saveChanges = () => {
    onUpdate(formData);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 2000);
  };

  const handleAIAnalysis = async () => {
      if (!formData.adminReport) return;
      
      setIsAnalyzing(true);
      const suggestedSeverity = await aiService.analyzeSeverity(formData.adminReport);
      setIsAnalyzing(false);

      if (suggestedSeverity) {
          handleSeverityChange(suggestedSeverity);
          alert(`La IA ha sugerido clasificar esto como: ${suggestedSeverity}`);
      } else {
          alert("La IA no pudo determinar una categoría específica. Por favor seleccione manualmente.");
      }
  };

  const handleSmartPaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>, field: keyof Incident) => {
      e.preventDefault();
      const text = e.clipboardData.getData('text');
      if (!text) return;

      // Insert raw text immediately so user sees what they pasted
      handleChange(field, text);

      // Only attempt summary if text is substantial
      if (text.length > 50) {
          setSummarizingField(field as string);
          try {
              const summary = await aiService.summarizeText(text);
              if (summary) {
                  handleChange(field, summary);
              }
          } catch (err) {
              console.error("Summary failed", err);
          } finally {
              setSummarizingField(null);
          }
      }
  };

  // Phase Logic Helpers
  const registerDescargo = (date: string) => {
    const nextDeadline = addDays(date, 10);
    setFormData(prev => ({
      ...prev,
      dateDescargoActual: date,
      status: IncidentPhase.RESOLUCION, // Move to Resolucion phase when descargo is registered
      dateResolutionDeadline: nextDeadline
    }));
  };

  const registerResolution = (date: string) => {
    const nextDeadline = addDays(date, 3);
    setFormData(prev => ({
      ...prev,
      dateResolutionActual: date,
      status: IncidentPhase.APELACION, // Automatically move to Apelación phase upon resolution
      dateAppealDeadline: nextDeadline
    }));
  };

  const registerAppeal = (date: string) => {
    setFormData(prev => ({
      ...prev,
      dateAppealActual: date,
      status: IncidentPhase.APELACION
    }));
  };

  const closeCase = () => {
     setFormData(prev => ({
         ...prev,
         status: IncidentPhase.CERRADO,
         isClosed: true
     }));
  }

  // Sanction Calculation
  const handleSeverityChange = (sev: Severity) => {
      const { amount, ban } = calculateSanction(sev, currentUIT);
      setFormData(prev => ({
          ...prev,
          severity: sev,
          sanctionAmount: amount,
          banPeriod: ban
      }));
      setSanctionDisplay(amount.toFixed(2));
  };

  return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden min-h-[80vh]">
      {/* Header */}
      <div className="bg-zafiro-700 p-6 flex items-center justify-between text-white">
        <div className="flex items-center space-x-4">
            <button onClick={onBack} className="p-2 hover:bg-zafiro-600 rounded-full transition">
                <ArrowLeft className="h-6 w-6" />
            </button>
            <div>
                <h2 className="text-2xl font-bold">Incidente #{formData.id}</h2>
                <p className="text-zafiro-100">Dpto: {formData.apartment} | Estado: {formData.status}</p>
            </div>
        </div>
        <button 
            onClick={saveChanges}
            disabled={showSuccess}
            className={`flex items-center space-x-2 px-4 py-2 rounded-md font-semibold shadow-sm transition ${
                showSuccess 
                ? 'bg-green-500 hover:bg-green-600 text-white' 
                : 'bg-zafiro-500 hover:bg-zafiro-400 text-white'
            }`}
        >
            {showSuccess ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            <span>{showSuccess ? 'Guardado!' : 'Guardar Cambios'}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
          <nav className="-mb-px flex">
              <button
                onClick={() => setActiveTab('info')}
                className={`w-1/2 py-4 px-1 text-center border-b-2 font-medium text-sm ${
                    activeTab === 'info' 
                    ? 'border-zafiro-500 text-zafiro-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                  Información General
              </button>
              <button
                onClick={() => setActiveTab('process')}
                className={`w-1/2 py-4 px-1 text-center border-b-2 font-medium text-sm ${
                    activeTab === 'process' 
                    ? 'border-zafiro-500 text-zafiro-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                  Fases y Sanciones
              </button>
          </nav>
      </div>

      <div className="p-6">
          {activeTab === 'info' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-4">
                      <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Datos del Incidente</h3>
                      
                      <div>
                          <label className="block text-sm font-medium text-gray-700">Fecha del Incidente</label>
                          <input 
                            type="date" 
                            value={formData.dateIncident}
                            onChange={(e) => handleChange('dateIncident', e.target.value)}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500"
                          />
                      </div>

                      <div>
                          <label className="block text-sm font-medium text-gray-700">Departamento</label>
                          <input 
                            type="text" 
                            value={formData.apartment}
                            onChange={(e) => handleChange('apartment', e.target.value)}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500"
                          />
                      </div>

                       <div>
                          <label className="block text-sm font-medium text-gray-700">Asunto / Título Breve</label>
                          <input 
                            type="text" 
                            value={formData.title || ''}
                            onChange={(e) => handleChange('title', e.target.value)}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500 font-medium"
                            placeholder="Ej. Mudanza no autorizada"
                          />
                      </div>
                  </div>

                  <div className="space-y-4">
                      <h3 className="text-lg font-medium text-gray-900 border-b pb-2">Detalles</h3>
                      
                      <div>
                          <label className="block text-sm font-medium text-gray-700">Reporte de Administración</label>
                          <textarea 
                            rows={8}
                            value={formData.adminReport}
                            onChange={(e) => handleChange('adminReport', e.target.value)}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 text-sm bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500"
                            placeholder="Describa los hechos..."
                          />
                      </div>
                      
                      <div>
                          <label className="block text-sm font-medium text-gray-700">Fecha de Registro (Inicio de Proceso)</label>
                           <input 
                            type="date" 
                            value={formData.dateCreated}
                            readOnly
                            className="mt-1 block w-full bg-gray-100 border border-gray-300 rounded-md shadow-sm p-2 text-gray-500 cursor-not-allowed"
                          />
                      </div>
                  </div>
              </div>
          )}

          {activeTab === 'process' && (
              <div className="space-y-8">
                  {/* Phase 1: Descargo */}
                  <div className={`border rounded-lg p-4 ${formData.dateDescargoActual ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'}`}>
                      <div className="flex justify-between items-center mb-4">
                          <h3 className="text-lg font-medium flex items-center">
                              <FileText className="mr-2 h-5 w-5" /> 
                              Fase 1: Descargo
                          </h3>
                          <span className="text-sm text-gray-500">
                              Vencimiento: {formatDate(formData.dateDescargoDeadline)} 
                              {!formData.dateDescargoActual && (
                                  <span className={getDaysRemaining(formData.dateDescargoDeadline) <= 1 ? "text-red-600 font-bold ml-2" : "text-gray-600 ml-2"}>
                                      ({getDaysRemaining(formData.dateDescargoDeadline)} días rest.)
                                  </span>
                              )}
                          </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="relative">
                            <textarea
                                disabled={!!formData.dateDescargoActual}
                                placeholder="Resumen del descargo del vecino (pegue el texto para autoresumir)..."
                                value={formData.descargoNotes || ''}
                                onChange={(e) => handleChange('descargoNotes', e.target.value)}
                                onPaste={(e) => handleSmartPaste(e, 'descargoNotes')}
                                className="border rounded p-2 w-full text-sm bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500 min-h-[100px]"
                                rows={3}
                            />
                            {summarizingField === 'descargoNotes' && (
                                <div className="absolute top-2 right-2 flex items-center bg-purple-100 text-purple-700 text-xs px-2 py-1 rounded shadow animate-pulse">
                                    <Bot className="h-3 w-3 mr-1" /> IA Resumiendo...
                                </div>
                            )}
                        </div>
                        <div className="flex items-end">
                            {formData.dateDescargoActual ? (
                                <div className="text-green-700 font-medium">
                                    Descargo recibido el: {formatDate(formData.dateDescargoActual)}
                                </div>
                            ) : (
                                <div className="flex space-x-2 w-full">
                                    <div className="flex-1">
                                        <label className="text-xs text-gray-500">Fecha recepción descargo</label>
                                        <input type="date" id="descargoDate" className="w-full border rounded p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500" defaultValue={new Date().toISOString().split('T')[0]} />
                                    </div>
                                    <button 
                                        onClick={() => {
                                            const val = (document.getElementById('descargoDate') as HTMLInputElement).value;
                                            registerDescargo(val);
                                        }}
                                        className="bg-zafiro-600 text-white px-4 py-2 rounded hover:bg-zafiro-700"
                                    >
                                        Registrar
                                    </button>
                                </div>
                            )}
                        </div>
                      </div>
                  </div>

                  {/* Phase 2: Resolución */}
                  {(formData.status === IncidentPhase.RESOLUCION || formData.status === IncidentPhase.APELACION || formData.status === IncidentPhase.CERRADO) && (
                  <div className={`border rounded-lg p-4 ${formData.dateResolutionActual ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'}`}>
                       <div className="flex justify-between items-center mb-4">
                          <h3 className="text-lg font-medium flex items-center">
                              <Gavel className="mr-2 h-5 w-5" /> 
                              Fase 2: Resolución y Sanción
                          </h3>
                           <span className="text-sm text-gray-500">
                              Vencimiento: {formatDate(formData.dateResolutionDeadline)}
                              {!formData.dateResolutionActual && formData.dateResolutionDeadline && (
                                  <span className={getDaysRemaining(formData.dateResolutionDeadline) <= 1 ? "text-red-600 font-bold ml-2" : "text-gray-600 ml-2"}>
                                      ({getDaysRemaining(formData.dateResolutionDeadline)} días rest.)
                                  </span>
                              )}
                          </span>
                      </div>

                      {/* Sanction Form */}
                      <div className="bg-gray-50 p-4 rounded mb-4 border border-gray-200">
                          <div className="flex justify-between items-center mb-2">
                            <h4 className="font-medium text-gray-900">Dictamen del Comité</h4>
                            
                            {!formData.dateResolutionActual && (
                                <button 
                                    onClick={handleAIAnalysis}
                                    disabled={isAnalyzing || !formData.adminReport}
                                    className="flex items-center space-x-1 text-xs bg-purple-100 text-purple-700 px-3 py-1 rounded-full hover:bg-purple-200 transition border border-purple-200"
                                    title="Analizar conducta según manual de convivencia"
                                >
                                    {isAnalyzing ? (
                                        <Loader2 className="h-3 w-3 animate-spin" />
                                    ) : (
                                        <Sparkles className="h-3 w-3" />
                                    )}
                                    <span>{isAnalyzing ? 'Analizando...' : 'Sugerir con IA'}</span>
                                </button>
                            )}
                          </div>
                          
                          {/* Resolution Notes Field */}
                          <div className="mb-4 relative">
                              <label className="block text-xs font-medium text-gray-700 mb-1">Texto de la Resolución / Sustento</label>
                              <textarea 
                                disabled={!!formData.dateResolutionActual}
                                placeholder="Pegue aquí la resolución del comité para generar un resumen..."
                                value={formData.resolutionNotes || ''}
                                onChange={(e) => handleChange('resolutionNotes', e.target.value)}
                                onPaste={(e) => handleSmartPaste(e, 'resolutionNotes')}
                                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500 text-sm min-h-[80px]"
                                rows={3}
                              />
                               {summarizingField === 'resolutionNotes' && (
                                <div className="absolute top-8 right-2 flex items-center bg-purple-100 text-purple-700 text-xs px-2 py-1 rounded shadow animate-pulse">
                                    <Bot className="h-3 w-3 mr-1" /> IA Resumiendo...
                                </div>
                            )}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                              <div>
                                  <label className="block text-xs font-medium text-gray-700">Gravedad</label>
                                  <select 
                                    value={formData.severity || ''} 
                                    onChange={(e) => handleSeverityChange(e.target.value as Severity)}
                                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500"
                                    disabled={!!formData.dateResolutionActual}
                                  >
                                      <option value="">Seleccione...</option>
                                      {Object.values(Severity).map(s => <option key={s} value={s}>{s}</option>)}
                                  </select>
                              </div>
                              <div>
                                  <label className="block text-xs font-medium text-gray-700">Multa (UIT Año {new Date(formData.dateIncident).getFullYear()}: S/ {currentUIT})</label>
                                  <div className="mt-1 flex rounded-md shadow-sm">
                                    <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 border-gray-300 bg-gray-50 text-gray-500 sm:text-sm">S/</span>
                                    <input
                                        type="text"
                                        inputMode="decimal"
                                        value={sanctionDisplay}
                                        onChange={(e) => {
                                            const val = e.target.value;
                                            if (/^\d*\.?\d*$/.test(val)) {
                                                setSanctionDisplay(val);
                                                const num = parseFloat(val);
                                                handleChange('sanctionAmount', isNaN(num) ? 0 : num);
                                            }
                                        }}
                                        onBlur={() => {
                                            const num = parseFloat(sanctionDisplay);
                                            setSanctionDisplay(isNaN(num) ? '0.00' : num.toFixed(2));
                                        }}
                                        className="flex-1 min-w-0 block w-full px-3 py-2 rounded-none rounded-r-md focus:ring-zafiro-500 focus:border-zafiro-500 sm:text-sm border border-gray-300 bg-white text-gray-900"
                                        disabled={!!formData.dateResolutionActual}
                                    />
                                  </div>
                              </div>
                               <div className="md:col-span-2">
                                  <label className="block text-xs font-medium text-gray-700">Sanción / Inhabilitación</label>
                                  <input 
                                    type="text"
                                    placeholder="Calculado automáticamente..."
                                    value={formData.banPeriod || ''}
                                    onChange={(e) => handleChange('banPeriod', e.target.value)}
                                    className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500"
                                    disabled={!!formData.dateResolutionActual}
                                  />
                              </div>
                          </div>
                      </div>

                       <div className="flex justify-end">
                            {formData.dateResolutionActual ? (
                                <div className="text-green-700 font-medium">
                                    Resolución emitida el: {formatDate(formData.dateResolutionActual)}
                                </div>
                            ) : (
                                <div className="flex space-x-2">
                                    <div>
                                        <input type="date" id="resDate" className="border rounded p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500" defaultValue={new Date().toISOString().split('T')[0]} />
                                    </div>
                                    <button 
                                        onClick={() => {
                                             const val = (document.getElementById('resDate') as HTMLInputElement).value;
                                             registerResolution(val);
                                        }}
                                        className="bg-zafiro-600 text-white px-4 py-2 rounded hover:bg-zafiro-700"
                                        disabled={!formData.severity}
                                    >
                                        Emitir Resolución
                                    </button>
                                </div>
                            )}
                        </div>
                  </div>
                  )}

                  {/* Phase 3: Apelación */}
                  {(formData.status === IncidentPhase.APELACION || formData.status === IncidentPhase.CERRADO) && (
                  <div className={`border rounded-lg p-4 ${formData.dateAppealActual ? 'bg-green-50 border-green-200' : 'bg-white border-gray-200'}`}>
                      <div className="flex justify-between items-center mb-4">
                          <h3 className="text-lg font-medium flex items-center">
                              <ShieldAlert className="mr-2 h-5 w-5" /> 
                              Fase 3: Apelación
                          </h3>
                          <span className="text-sm text-gray-500">
                              Vencimiento: {formatDate(formData.dateAppealDeadline)}
                               {!formData.dateAppealActual && !formData.isClosed && formData.dateAppealDeadline && (
                                  <span className={getDaysRemaining(formData.dateAppealDeadline) <= 1 ? "text-red-600 font-bold ml-2" : "text-gray-600 ml-2"}>
                                      ({getDaysRemaining(formData.dateAppealDeadline)} días rest.)
                                  </span>
                              )}
                          </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="relative">
                            <textarea
                                placeholder="Detalles de la apelación (pegue el texto para autoresumir)..."
                                value={formData.appealNotes || ''}
                                onChange={(e) => handleChange('appealNotes', e.target.value)}
                                onPaste={(e) => handleSmartPaste(e, 'appealNotes')}
                                className="border rounded p-2 w-full text-sm bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500 min-h-[100px]"
                                rows={3}
                                disabled={!!formData.dateAppealActual || formData.isClosed}
                            />
                            {summarizingField === 'appealNotes' && (
                                <div className="absolute top-2 right-2 flex items-center bg-purple-100 text-purple-700 text-xs px-2 py-1 rounded shadow animate-pulse">
                                    <Bot className="h-3 w-3 mr-1" /> IA Resumiendo...
                                </div>
                            )}
                        </div>
                         <div className="flex flex-col space-y-2 items-end justify-end">
                            {formData.dateAppealActual ? (
                                <div className="text-green-700 font-medium mb-2">
                                    Apelación recibida el: {formatDate(formData.dateAppealActual)}
                                </div>
                            ) : !formData.isClosed && (
                                <div className="flex space-x-2 w-full justify-end">
                                    <input type="date" id="appealDate" className="border rounded p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500" defaultValue={new Date().toISOString().split('T')[0]} />
                                    <button 
                                        onClick={() => {
                                            const val = (document.getElementById('appealDate') as HTMLInputElement).value;
                                            registerAppeal(val);
                                        }}
                                        className="bg-zafiro-600 text-white px-4 py-2 rounded hover:bg-zafiro-700"
                                    >
                                        Registrar Apelación
                                    </button>
                                </div>
                            )}

                             {!formData.isClosed && (
                                <button 
                                    onClick={closeCase}
                                    className="bg-gray-800 text-white px-4 py-2 rounded hover:bg-gray-900 w-full md:w-auto"
                                >
                                    Cerrar Caso (Sin Apelación / Finalizado)
                                </button>
                             )}
                             {formData.isClosed && (
                                 <div className="text-gray-800 font-bold px-4 py-2 bg-gray-200 rounded">
                                     CASO CERRADO
                                 </div>
                             )}
                        </div>
                      </div>
                  </div>
                  )}
              </div>
          )}
      </div>
    </div>
  );
};