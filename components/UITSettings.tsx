import React, { useState } from 'react';
import { UITConfig } from '../types';
import { Save } from 'lucide-react';

interface UITSettingsProps {
    configs: UITConfig[];
    onSave: (config: UITConfig) => void;
}

export const UITSettings: React.FC<UITSettingsProps> = ({ configs, onSave }) => {
    const [year, setYear] = useState(new Date().getFullYear());
    const [value, setValue] = useState(5150);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave({ year, value });
    };

    return (
        <div className="bg-white p-6 rounded-lg shadow-md max-w-lg mx-auto mt-10">
            <h2 className="text-xl font-bold mb-4 text-gray-800">Configuración de UIT</h2>
            
            <div className="mb-6">
                <h3 className="text-sm font-medium text-gray-500 uppercase mb-2">Histórico</h3>
                <div className="bg-gray-50 rounded-md overflow-hidden border">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Año</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Valor (S/)</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200">
                            {configs.sort((a,b) => b.year - a.year).map(c => (
                                <tr key={c.year}>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{c.year}</td>
                                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">S/ {c.value}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <form onSubmit={handleSubmit} className="border-t pt-4">
                <h3 className="text-sm font-medium text-gray-900 mb-3">Agregar / Actualizar UIT</h3>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Año</label>
                        <input 
                            type="number" 
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500"
                            value={year}
                            onChange={(e) => setYear(parseInt(e.target.value))}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">Valor (S/)</label>
                        <input 
                            type="number" 
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 bg-white text-gray-900 focus:ring-zafiro-500 focus:border-zafiro-500"
                            value={value}
                            onChange={(e) => setValue(parseFloat(e.target.value))}
                        />
                    </div>
                </div>
                <button 
                    type="submit" 
                    className="mt-4 w-full flex justify-center items-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-zafiro-600 hover:bg-zafiro-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zafiro-500"
                >
                    <Save className="h-4 w-4 mr-2" />
                    Guardar Configuración
                </button>
            </form>
        </div>
    );
};