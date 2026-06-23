export interface User {
  username: string;
  role: 'police' | 'citizen' | 'flipkart' | 'emergency';
}

export const login = (username: string, role: 'police' | 'citizen' | 'flipkart' | 'emergency') => {
  localStorage.setItem('citypulse_auth', JSON.stringify({ username, role }));
};

export const logout = () => {
  localStorage.removeItem('citypulse_auth');
};

export const getCurrentUser = (): User | null => {
  const data = localStorage.getItem('citypulse_auth');
  if (!data) return null;
  try {
    return JSON.parse(data) as User;
  } catch (e) {
    return null;
  }
};

export const isAuthenticated = (): boolean => {
  return getCurrentUser() !== null;
};
