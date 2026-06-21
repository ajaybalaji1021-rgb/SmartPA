import { useAuth } from '../contexts/AuthContext';
import { useLocalStorage } from './useLocalStorage';

export function useUserStorage(baseKey, defaultValue) {
  const { user } = useAuth();
  
  // Create user specific key
  const userSuffix = user?.id ? `_${user.id}` : '';
  const userKey = `${baseKey}${userSuffix}`;

  // Pass baseKey as oldKey to migrate existing data
  return useLocalStorage(userKey, defaultValue, baseKey);
}
