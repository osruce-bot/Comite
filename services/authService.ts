import { User } from '../types';
import { dataService } from './dataService';

const STORAGE_KEY_USER_SESSION = 'zafiro_auth_session';

export const authService = {
    login: (username: string, password: string): User | null => {
        // getUsers() por defecto devuelve solo usuarios activos (!isDeleted)
        const users = dataService.getUsers(); 
        const user = users.find(u => u.username === username && u.password === password);
        
        if (user) {
            // Don't store password in session
            const { password, ...userWithoutPass } = user;
            localStorage.setItem(STORAGE_KEY_USER_SESSION, JSON.stringify(userWithoutPass));
            return userWithoutPass as User;
        }
        return null;
    },

    logout: () => {
        localStorage.removeItem(STORAGE_KEY_USER_SESSION);
    },

    getCurrentUser: (): User | null => {
        const stored = localStorage.getItem(STORAGE_KEY_USER_SESSION);
        if (!stored) return null;
        
        const userSession = JSON.parse(stored);
        
        // Opcional: Verificar si el usuario sigue existiendo y activo en la DB local
        const currentUsers = dataService.getUsers();
        const isValid = currentUsers.some(u => u.username === userSession.username);
        
        if (!isValid) {
            authService.logout();
            return null;
        }

        return userSession;
    }
};

// Re-export User type for convenience
export type { User };