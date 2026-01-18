import React, { useState } from 'react';
import { authService, User } from '../services/authService';
import { Lock, User as UserIcon } from 'lucide-react';

interface LoginProps {
    onLoginSuccess: (user: User) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        const user = authService.login(username, password);
        if (user) {
            onLoginSuccess(user);
        } else {
            setError('Credenciales incorrectas. Intente nuevamente.');
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-xl shadow-lg overflow-hidden">
                <div className="bg-zafiro-800 p-8 text-center">
                     <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-white mb-4">
                        <span className="text-zafiro-800 font-bold text-3xl">Z</span>
                    </div>
                    <h2 className="text-2xl font-bold text-white">Edificio Zafiro</h2>
                    <p className="text-zafiro-100 mt-2">Comité de Orden y Convivencia</p>
                </div>

                <form onSubmit={handleSubmit} className="p-8 space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Usuario</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <UserIcon className="h-5 w-5 text-gray-400" />
                            </div>
                            <input 
                                type="text" 
                                required
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-zafiro-500 focus:border-zafiro-500 sm:text-sm text-gray-900"
                                placeholder="Ingrese su usuario"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Contraseña</label>
                        <div className="relative">
                            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                <Lock className="h-5 w-5 text-gray-400" />
                            </div>
                            <input 
                                type="password" 
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-zafiro-500 focus:border-zafiro-500 sm:text-sm text-gray-900"
                                placeholder="••••••••"
                            />
                        </div>
                    </div>

                    {error && (
                        <div className="text-red-600 text-sm text-center bg-red-50 p-2 rounded border border-red-200">
                            {error}
                        </div>
                    )}

                    <button
                        type="submit"
                        className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-zafiro-600 hover:bg-zafiro-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-zafiro-500 transition-colors"
                    >
                        Iniciar Sesión
                    </button>
                </form>
                <div className="bg-gray-50 px-8 py-4 border-t border-gray-200">
                    <p className="text-xs text-center text-gray-500">
                        Acceso restringido únicamente a personal autorizado por la Administración.
                    </p>
                </div>
            </div>
        </div>
    );
};