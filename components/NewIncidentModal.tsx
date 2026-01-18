import React, { useState } from 'react';
import { addDays } from '../utils';
import { IncidentPhase } from '../types';
import { aiService } from '../services/aiService';
import { Bot, Sparkles } from 'lucide-react';

interface NewIncidentModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: any) => void;
}

export const NewIncidentModal: React.FC<NewIncidentModalProps> = ({ isOpen, onClose, onSave }) => {
    const [id, setId] = useState('');
    const [dateIncident, setDateIncident] = useState(new Date().toISOString().split('T')[0]);
    const [apartment, setApartment] = useState('');
    const [title, setTitle] = useState('');
    const [report, setReport] = useState('');
    const [isSummarizing, setIsSummarizing] = useState(false);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        // Initial Logic: Start date = registration date (today for simplicity, or user defined)
        const dateCreated = new Date().toISOString().split('T')[0];
        const dateDescargoDeadline = addDays(dateCreated, 10);

        const newIncident = {
            id,
            internalId: crypto.randomUUID(),
            title: title || 'Incidente sin título',
            dateIncident,
            dateCreated,
            adminReport: report,
            apartment,
            status: IncidentPhase.DESCARGO, // Start immediately in Descargo phase
            dateDescargoDeadline,
            dateDescargoActual: null,
            dateResolutionDeadline: null,
            dateResolutionActual: null,
            dateAppealDeadline: null,
            dateAppealActual: null,
            isClosed: false
        };

        onSave(newIncident);
        // Reset
        setId('');
        setApartment('');
        setReport('');
        setTitle('');
        onClose();
    };

    const handleSmartPaste = async (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        e.preventDefault();
        const text = e.clipboardData.getData('text');
        if (!text) return;

        // Insert raw text immediately
        setReport(text);

        // Only attempt summary if text is substantial
        if (text.length > 50) {
            setIsSummarizing(true);
            try {
                // Execute summary and title generation in parallel
                const [summary, generatedTitle] = await Promise.all([
                    aiService.summarizeText(text),
                    aiService.generateTitle(text)
                ]);

                if (summary) setReport(summary);
                if (generatedTitle) setTitle(generatedTitle);

            } catch (err) {
                console.error("AI processing failed", err);
            } finally {
                setIsSummarizing(false);
            }
        }
    };

    return (
        <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
            <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
                <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={onClose} aria-hidden="true"></div>
                <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
                
                <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg w-full">
                    <form onSubmit={handleSubmit} className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                        <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4" id="modal-title">
                            Registrar Nuevo Incidente
                        </h3>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">ID Incidente (Manual)</label>
                                <input required type="text" value={id} onChange={e => setId(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500" />
                            </div>
                            
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Fecha del Hecho</label>
                                    <input required type="date" value={dateIncident} onChange={e => setDateIncident(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700">Departamento</label>
                                    <input required type="text" value={apartment} onChange={e => setApartment(e.target.value)} className="mt-1 block w-full border border-gray-300 rounded p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500" placeholder="Ej. 502" />
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">Asunto / Título Breve</label>
                                <div className="relative">
                                    <input 
                                        type="text" 
                                        value={title} 
                                        onChange={e => setTitle(e.target.value)} 
                                        className="mt-1 block w-full border border-gray-300 rounded p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500 pr-8"
                                        placeholder="Ej. Mudanza no autorizada"
                                    />
                                    {isSummarizing && (
                                         <Sparkles className="absolute right-2 top-3 h-4 w-4 text-purple-500 animate-pulse" />
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700">Reporte Administración</label>
                                <div className="relative">
                                    <textarea 
                                        required 
                                        value={report} 
                                        onChange={e => setReport(e.target.value)} 
                                        onPaste={handleSmartPaste}
                                        className="mt-1 block w-full border border-gray-300 rounded p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500" 
                                        rows={3}
                                        placeholder="Pegue aquí el reporte completo. La IA generará el resumen y el título automáticamente..."
                                    ></textarea>
                                    {isSummarizing && (
                                        <div className="absolute top-2 right-2 flex items-center bg-purple-100 text-purple-700 text-xs px-2 py-1 rounded shadow animate-pulse">
                                            <Bot className="h-3 w-3 mr-1" /> Procesando...
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse -mx-6 -mb-4 mt-6">
                            <button type="submit" className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-zafiro-600 text-base font-medium text-white hover:bg-zafiro-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zafiro-500 sm:ml-3 sm:w-auto sm:text-sm">
                                Registrar
                            </button>
                            <button type="button" onClick={onClose} className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm">
                                Cancelar
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};