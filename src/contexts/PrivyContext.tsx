import React, { createContext, useContext, ReactNode } from 'react';
import { PrivyProvider as PrivyClientProvider } from '@privy-io/react-auth';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';


const queryClient = new QueryClient();


const PRIVY_APP_ID = 'cmb0c0e2b01vblj0nir0qqocy';

interface PrivyProviderProps {
  children: ReactNode;
}

export const PrivyProvider = ({ children }: PrivyProviderProps) => {
  return (
    <PrivyClientProvider
      appId={PRIVY_APP_ID}
      config={{
        loginMethods: ['email', 'google', 'github'],
        appearance: {
          theme: 'dark',
          accentColor: '#9B87F5', 
          logo: '/logo.png', 
        },
        
        embeddedWallets: {
          solana: {
            createOnLogin: 'users-without-wallets',
          },
          showWalletUIs: false,
          requireUserPasswordOnCreate: false,
        },
        
        solanaClusters: [
          {
            name: 'devnet',
            rpcUrl: 'https://api.devnet.solana.com'
          }
        ]
      }}
    >
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </PrivyClientProvider>
  );
};


const PrivyContext = createContext<any>({});

export const usePrivy = () => useContext(PrivyContext); 