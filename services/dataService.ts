import { Incident, UITConfig, User } from '../types';

const STORAGE_KEY_INCIDENTS = 'zafiro_incidents';
const STORAGE_KEY_UIT = 'zafiro_uit';
const STORAGE_KEY_USERS_DB = 'zafiro_users_db';

// URL Actualizada
const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzC2SwMKQQGLp4gv3CWNXNOhVWzhgqp1ZhgEkIk2nvl-paW8YpjDzo7VQde4PS6ONZWlg/exec'; 

// Helper para mezclar colecciones manejando borrados lógicos y físicos
function mergeCollections<T extends { lastUpdated?: string, isDeleted?: boolean, synced?: boolean }>(
    local: T[], 
    remote: T[], 
    idKey: keyof T
): T[] {
    const map = new Map<any, T>();
    const remoteIds = new Set<any>();

    // 1. Procesar Remotos (Fuente de verdad básica)
    if (Array.isArray(remote)) {
        remote.forEach(item => {
            if (item && item[idKey]) {
                // Todo lo que viene de remoto está sincronizado por definición
                const remoteItem = { ...item, synced: true };
                map.set(item[idKey], remoteItem);
                remoteIds.add(item[idKey]);
            }
        });
    }

    // 2. Procesar Locales
    if (Array.isArray(local)) {
        local.forEach(localItem => {
            const remoteItem = map.get(localItem[idKey]);
            const id = localItem[idKey];

            if (!remoteItem) {
                // El item existe localmente pero NO en remoto.
                // Si 'synced' es true, significa que el item YA existía en la nube y desapareció.
                // Por lo tanto, fue borrado físicamente en Sheets. Debemos borrarlo localmente (Drop).
                
                // Si 'synced' es false (o undefined), significa que es un item nuevo creado offline 
                // o modificado localmente que aun no sube. Debemos mantenerlo.
                
                // NOTA: Asumimos undefined como false para proteger datos offline antiguos, 
                // aunque esto pueda causar una "resurrección" única de datos borrados antes de esta actualización.
                const wasSynced = localItem.synced === true;
                
                if (!wasSynced) {
                    // Mantener para subir
                    map.set(id, localItem);
                } else {
                    // Fue borrado en Sheets -> Dropear localmente (Eliminación física local)
                    console.log(`Detectado borrado físico remoto para ID: ${id}. Eliminando local.`);
                }

            } else {
                // Conflicto: Existe en ambos lados.
                
                const localTime = localItem.lastUpdated ? new Date(localItem.lastUpdated).getTime() : 0;
                const remoteTime = remoteItem.lastUpdated ? new Date(remoteItem.lastUpdated).getTime() : 0;

                // Si la versión local es más reciente Y no está sincronizada (tiene cambios pendientes), gana local.
                // Si la versión local es vieja (ya estaba sincronizada), gana remoto (posible edición en sheets).
                
                // Un item local con cambios pendientes tendrá 'synced: false'.
                
                if (localItem.synced === false && localTime >= remoteTime) {
                     map.set(id, localItem);
                } else {
                     // Si local.synced es true, o remote es más nuevo, preferimos remoto
                     // PERO, si localTime > remoteTime significativamente, podría ser un cambio rápido.
                     // Generalmente, 'synced=false' es el marcador fiable de "Tengo cambios para subir".
                     
                     if (localTime > remoteTime) {
                         // Caso raro: se editó, pero por alguna razón synced quedó true? 
                         // Forzamos local si es más nuevo explícitamente.
                         map.set(id, { ...localItem, synced: false }); // Marcamos false para forzar subida
                     } else {
                         map.set(id, remoteItem);
                     }
                }
            }
        });
    }

    return Array.from(map.values());
}

export const dataService = {
  // --- INCIDENTS ---
  
  getIncidents: (includeDeleted = false): Incident[] => {
    const data = localStorage.getItem(STORAGE_KEY_INCIDENTS);
    const all = data ? JSON.parse(data) : [];
    return includeDeleted ? all : all.filter((i: Incident) => !i.isDeleted);
  },

  saveIncident: (incident: Incident): void => {
    const incidents = dataService.getIncidents(true);
    incident.lastUpdated = new Date().toISOString();
    incident.synced = false; // Mark as dirty/unsynced

    const index = incidents.findIndex(i => i.internalId === incident.internalId);
    if (index >= 0) {
      incidents[index] = incident;
    } else {
      incidents.push(incident);
    }
    
    localStorage.setItem(STORAGE_KEY_INCIDENTS, JSON.stringify(incidents));
  },

  deleteIncident: (internalId: string): void => {
    const incidents = dataService.getIncidents(true);
    const index = incidents.findIndex(i => i.internalId === internalId);
    
    if (index >= 0) {
        incidents[index].isDeleted = true;
        incidents[index].lastUpdated = new Date().toISOString();
        incidents[index].synced = false; // Important: Mark dirty so it syncs the deletion
        localStorage.setItem(STORAGE_KEY_INCIDENTS, JSON.stringify(incidents));
    }
  },

  // --- UIT ---
  getUITConfigs: (includeDeleted = false): UITConfig[] => {
    const data = localStorage.getItem(STORAGE_KEY_UIT);
    if (!data) {
      const defaults: UITConfig[] = [
        { year: 2024, value: 5150, lastUpdated: new Date().toISOString(), synced: false },
        { year: 2025, value: 5300, lastUpdated: new Date().toISOString(), synced: false }
      ];
      localStorage.setItem(STORAGE_KEY_UIT, JSON.stringify(defaults));
      return defaults;
    }
    const all = JSON.parse(data);
    return includeDeleted ? all : all.filter((c: UITConfig) => !c.isDeleted);
  },

  saveUITConfig: (config: UITConfig): void => {
    const configs = dataService.getUITConfigs(true);
    config.lastUpdated = new Date().toISOString();
    config.synced = false;

    const index = configs.findIndex(c => c.year === config.year);
    if (index >= 0) {
      configs[index] = config;
    } else {
      configs.push(config);
    }
    localStorage.setItem(STORAGE_KEY_UIT, JSON.stringify(configs));
  },

  getCurrentUIT: (dateString: string): number => {
    const year = new Date(dateString).getFullYear();
    const configs = dataService.getUITConfigs();
    const config = configs.find(c => c.year === year);
    return config ? config.value : 0;
  },

  // --- USERS ---
  getUsers: (includeDeleted = false): User[] => {
    const data = localStorage.getItem(STORAGE_KEY_USERS_DB);
    let all: User[] = [];
    
    if (!data) {
      // Configuración inicial basada en la solicitud
      const defaultAdmin: User = { 
        username: 'osruce', 
        password: 'orc1525', 
        role: 'ADMIN', 
        name: 'Oscar Russo',
        lastUpdated: new Date().toISOString(),
        synced: false
      };
      
      const defaultUser: User = {
        username: 'fcarvajal',
        password: 'Global01',
        role: 'USER',
        name: 'Francisco Carvajal',
        lastUpdated: new Date().toISOString(),
        synced: false
      };

      all = [defaultAdmin, defaultUser]; 
    } else {
        all = JSON.parse(data);
    }
    return includeDeleted ? all : all.filter((u: User) => !u.isDeleted);
  },

  saveUser: (user: User): void => {
    const users = dataService.getUsers(true);
    user.lastUpdated = new Date().toISOString();
    user.isDeleted = false; 
    user.synced = false;
    
    const index = users.findIndex(u => u.username === user.username);
    if (index >= 0) {
      users[index] = user;
    } else {
      users.push(user);
    }
    localStorage.setItem(STORAGE_KEY_USERS_DB, JSON.stringify(users));
  },

  deleteUser: (username: string): void => {
    const users = dataService.getUsers(true);
    const index = users.findIndex(u => u.username === username);
    
    if (index >= 0) {
        users[index].isDeleted = true;
        users[index].lastUpdated = new Date().toISOString();
        users[index].synced = false;
        localStorage.setItem(STORAGE_KEY_USERS_DB, JSON.stringify(users));
    }
  },

  // --- SYNC ---

  syncWithCloud: async (): Promise<{ success: boolean; message: string }> => {
    if (!GOOGLE_SCRIPT_URL) return { success: false, message: 'URL no configurada.' };

    const cacheBuster = new Date().getTime();

    // STEP 1: DOWNLOAD
    let remoteData;
    try {
        // console.log("Descargando...");
        const response = await fetch(`${GOOGLE_SCRIPT_URL}?action=GET_DATA&t=${cacheBuster}`);
        remoteData = await response.json();
    } catch (e) {
        console.error("Error descarga:", e);
        return { success: false, message: 'Error de red.' };
    }

    if (!remoteData) return { success: false, message: 'Datos vacíos.' };

    // STEP 2: MERGE
    const localIncidents = dataService.getIncidents(true);
    const mergedIncidents = mergeCollections(localIncidents, remoteData.incidents || [], 'internalId');
    
    const localUIT = dataService.getUITConfigs(true);
    const mergedUIT = mergeCollections(localUIT, remoteData.uitConfigs || [], 'year');
    
    const localUsers = dataService.getUsers(true);
    const mergedUsers = mergeCollections(localUsers, remoteData.users || [], 'username');

    // Save Merged State (still potentially unsynced if we are about to push)
    localStorage.setItem(STORAGE_KEY_INCIDENTS, JSON.stringify(mergedIncidents));
    localStorage.setItem(STORAGE_KEY_UIT, JSON.stringify(mergedUIT));
    localStorage.setItem(STORAGE_KEY_USERS_DB, JSON.stringify(mergedUsers));

    // STEP 3: UPLOAD
    // Only upload if there are pending items (synced === false)
    // Actually, simple check: Filter items where synced is false.
    // BUT for simplicity and robustness (consistency check), we often push all.
    // Let's filter to reduce payload size if possible, BUT the script likely replaces/upserts all.
    // Given the request "que se pueda ingresar data desde google sheets", Full Sync is safer.
    
    const payload = {
      action: 'SYNC_DATA',
      incidents: mergedIncidents,
      uitConfigs: mergedUIT,
      users: mergedUsers
    };
    const jsonString = JSON.stringify(payload);

    try {
        const response = await fetch(GOOGLE_SCRIPT_URL, {
            method: 'POST',
            redirect: 'follow',
            headers: { 'Content-Type': 'text/plain' },
            body: jsonString
        });
        
        // On Success: Mark all local items as synced=true
        const markSynced = <T extends { synced?: boolean }>(list: T[]) => list.map(i => ({ ...i, synced: true }));
        
        localStorage.setItem(STORAGE_KEY_INCIDENTS, JSON.stringify(markSynced(mergedIncidents)));
        localStorage.setItem(STORAGE_KEY_UIT, JSON.stringify(markSynced(mergedUIT)));
        localStorage.setItem(STORAGE_KEY_USERS_DB, JSON.stringify(markSynced(mergedUsers)));

        return { success: true, message: 'Sincronizado.' };

    } catch (e) {
        // Fallback blind upload
        try {
             await fetch(GOOGLE_SCRIPT_URL, {
                method: 'POST',
                mode: 'no-cors',
                body: new Blob([jsonString], { type: 'text/plain' })
            });
            // Cannot confirm success in no-cors, so we DO NOT mark as synced. 
            // They will be tried again next time.
            return { success: true, message: 'Enviado (Ciego).' };
        } catch (err) {
            return { success: false, message: 'Error subiendo.' };
        }
    }
  },
  
  restoreFromCloud: async (): Promise<boolean> => {
      const res = await dataService.syncWithCloud();
      return res.success;
  }
};