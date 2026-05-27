import React, { createContext, useContext } from 'react';
import { useAppState } from '../hooks/useAppState';

type AppContextType = ReturnType<typeof useAppState>;

const AppContext = createContext<AppContextType>(null as any);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const value = useAppState();
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useApp = () => useContext(AppContext);
