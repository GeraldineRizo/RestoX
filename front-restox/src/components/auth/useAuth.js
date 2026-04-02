import { useMemo } from 'react';

export const useAuth = () => {
    const userData = useMemo(() => {
        const data = localStorage.getItem('user_data');
        try {
            return data ? JSON.parse(data) : null;
        } catch (e) {
            return null;
        }
    }, []);

    return useMemo(() => {
        if (!userData) return { isLogged: false, isSaaS: false };

        return {
            isLogged: true,
            username: userData.username,
            role: userData.rol,
            negocioId: userData.negocio_id,
            isSaaS: userData.rol === 'Admin_SaaS', 
            isDueño: userData.rol === 'Dueño',
            isCajero: userData.rol === 'Cajero'
        };
    }, [userData]);
};