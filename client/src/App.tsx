import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { config } from './config'
import FaucetBackend from './FaucetBackend'

const queryClient = new QueryClient()

function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <div style={{ 
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          width: '100%',
          padding: '20px'
        }}>
          
          {/* Título con efecto degradado */}
          <h1 style={{ 
            fontSize: '3rem', 
            fontWeight: '800', 
            background: 'linear-gradient(to right, #646cff, #9f64ff)', 
            WebkitBackgroundClip: 'text', 
            WebkitTextFillColor: 'transparent',
            margin: '0 0 10px 0',
            textAlign: 'center'
          }}>
            Web3 Faucet
          </h1>
          
          <p style={{ color: '#888', marginBottom: '30px', fontSize: '1.1rem' }}>
            Autenticación Segura & Reclamo de Tokens
          </p>
          
          {/* Botón de conexión centrado */}
          <div style={{ marginBottom: '40px', transform: 'scale(1.1)' }}>
            <appkit-button />
          </div>
          
          {/* El componente del ejercicio */}
          <div style={{ width: '100%', maxWidth: '500px' }}>
            <FaucetBackend />
          </div>
          
        </div>
      </QueryClientProvider>
    </WagmiProvider>
  )
}

export default App