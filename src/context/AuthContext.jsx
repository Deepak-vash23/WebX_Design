import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check for token on load
        const token = localStorage.getItem('token');
        const userData = localStorage.getItem('user');

        if (token && userData) {
            try {
                setUser(JSON.parse(userData));
            } catch (e) {
                console.error("Failed to parse user data", e);
                localStorage.removeItem('token');
                localStorage.removeItem('user');
            }
        }
        setLoading(false);
    }, []);

    const login = async (teamId, password) => {
        try {
            const response = await fetch('http://localhost:5000/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ teamId, password })
            });

            const data = await response.json();

            if (!response.ok) {
                return { success: false, error: data.message };
            }

            // Save to local storage
            localStorage.setItem('token', data.user.token);
            // We store user info (including role) but NOT the token inside the user object in local storage 
            // if we want to separate them, but the API returns token inside user object relative to this implementation?
            // API returns: { user: { ..., token: '...' } }
            // Let's store the whole user object for simplicity or strip token?
            // Best practice: Store token separately.
            const { token, ...userInfo } = data.user;
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(userInfo));

            setUser(userInfo);
            return { success: true };
        } catch (error) {
            return { success: false, error: 'Network error' };
        }
    };

    const register = async (email, password, teamId) => {
        try {
            const response = await fetch('http://localhost:5000/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password, teamId })
            });

            const data = await response.json();

            if (!response.ok) {
                return { success: false, error: data.message };
            }

            const { token, ...userInfo } = data.user;
            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(userInfo));

            setUser(userInfo);
            return { success: true };
        } catch (error) {
            return { success: false, error: 'Network error' };
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
    };

    const value = {
        user,
        login,
        register,
        logout,
        loading
    };

    return (
        <AuthContext.Provider value={value}>
            {!loading && children}
        </AuthContext.Provider>
    );
};
