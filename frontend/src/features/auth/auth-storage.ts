const TOKEN_STORAGE_KEY = 'tms_access_token';

export function getStoredToken(): string | null {
  try {
    const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    return token && token.trim() ? token : null;
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // Ignore storage quota/privacy-mode errors
  }
}

export function clearStoredToken(): void {
  try {
    window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function subscribeTokenCleared(onTokenCleared: () => void): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === null || (event.key === TOKEN_STORAGE_KEY && !event.newValue)) {
      onTokenCleared();
    }
  };
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}
