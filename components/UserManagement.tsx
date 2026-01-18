import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { dataService } from '../services/dataService';
import { Trash2, UserPlus, Save, X, Shield, ShieldCheck } from 'lucide-react';

export const UserManagement: React.FC = () => {
    const [users, setUsers] = useState<User[]>([]);
    const [isFormOpen, setIsFormOpen] = useState(false);
    
    // Form State
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [role, setRole] = useState<'ADMIN' | 'USER'>('USER');
    const [editingUser, setEditingUser] = useState<string | null>(null);

    useEffect(() => {
        loadUsers();
    }, []);

    const loadUsers = () => {
        setUsers(dataService.getUsers());
    };

    const handleEdit = (user: User) => {
        setUsername(user.username);
        setPassword(user.password || '');
        setName(user.name);
        setRole(user.role);
        setEditingUser(user.username);
        setIsFormOpen(true);
    };

    const handleDelete = (usernameToDelete: string) => {
        if (window.confirm(`¿Está seguro de eliminar al usuario ${usernameToDelete}?`)) {
            try {
                dataService.deleteUser(usernameToDelete);
                loadUsers();
            } catch (e: any) {
                alert(e.message);
            }
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        const newUser: User = {
            username,
            password,
            role,
            name
        };

        dataService.saveUser(newUser);
        loadUsers();
        handleCloseForm();
    };

    const handleCloseForm = () => {
        setIsFormOpen(false);
        setUsername('');
        setPassword('');
        setName('');
        setRole('USER');
        setEditingUser(null);
    };

    return (
        <div className="bg-white rounded-lg shadow-lg overflow-hidden min-h-[60vh]">
            <div className="bg-gray-800 p-6 flex justify-between items-center text-white">
                <div>
                    <h2 className="text-2xl font-bold">Gestión de Usuarios</h2>
                    <p className="text-gray-300 text-sm">Administra el acceso al sistema</p>
                </div>
                <button 
                    onClick={() => setIsFormOpen(true)}
                    className="bg-zafiro-500 hover:bg-zafiro-600 text-white px-4 py-2 rounded flex items-center shadow-sm"
                >
                    <UserPlus className="h-5 w-5 mr-2" /> Nuevo Usuario
                </button>
            </div>

            <div className="p-6">
                {isFormOpen && (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-6 mb-8 animate-fade-in">
                        <div className="flex justify-between mb-4">
                            <h3 className="text-lg font-bold text-gray-800">
                                {editingUser ? 'Editar Usuario' : 'Registrar Usuario'}
                            </h3>
                            <button onClick={handleCloseForm} className="text-gray-500 hover:text-red-500">
                                <X className="h-6 w-6" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Nombre Completo</label>
                                <input 
                                    required type="text" 
                                    value={name} onChange={e => setName(e.target.value)} 
                                    className="mt-1 w-full border rounded p-2" 
                                    placeholder="Ej. Juan Pérez"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Rol</label>
                                <select 
                                    value={role} onChange={e => setRole(e.target.value as any)} 
                                    className="mt-1 w-full border rounded p-2"
                                >
                                    <option value="USER">Usuario (Junta/Comité)</option>
                                    <option value="ADMIN">Administrador</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Usuario (Login)</label>
                                <input 
                                    required type="text" 
                                    value={username} onChange={e => setUsername(e.target.value)} 
                                    className="mt-1 w-full border rounded p-2" 
                                    disabled={!!editingUser} // No cambiar username al editar
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700">Contraseña</label>
                                <input 
                                    required type="text" // Visible para facilitar administración simple
                                    value={password} onChange={e => setPassword(e.target.value)} 
                                    className="mt-1 w-full border rounded p-2" 
                                    placeholder="Contraseña"
                                />
                            </div>
                            <div className="md:col-span-2 flex justify-end mt-2">
                                <button type="submit" className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded flex items-center">
                                    <Save className="h-4 w-4 mr-2" /> Guardar
                                </button>
                            </div>
                        </form>
                    </div>
                )}

                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-100">
                            <tr>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Usuario</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Nombre</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rol</th>
                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Contraseña</th>
                                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Acciones</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {users.map(u => (
                                <tr key={u.username} className="hover:bg-gray-50">
                                    <td className="px-6 py-4 font-medium text-gray-900">{u.username}</td>
                                    <td className="px-6 py-4 text-gray-600">{u.name}</td>
                                    <td className="px-6 py-4">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                            u.role === 'ADMIN' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                                        }`}>
                                            {u.role === 'ADMIN' ? <ShieldCheck className="h-3 w-3 mr-1"/> : <Shield className="h-3 w-3 mr-1"/>}
                                            {u.role}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-gray-400 text-sm font-mono">
                                        {/* Mostrar contraseña o puntos */}
                                        {u.password}
                                    </td>
                                    <td className="px-6 py-4 text-right space-x-2">
                                        <button 
                                            onClick={() => handleEdit(u)}
                                            className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                                        >
                                            Editar
                                        </button>
                                        <button 
                                            onClick={() => handleDelete(u.username)}
                                            className="text-red-600 hover:text-red-900 ml-4"
                                            title="Eliminar usuario"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};