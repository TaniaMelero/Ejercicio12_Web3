import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { config } from './config'
// import FaucetDirecto from './FaucetDirecto'  <-- Parte 1 (Comentada)
import FaucetBackend from './FaucetBackend' // <-- Parte 2 (Nueva)

const queryClient = new QueryClient()

function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <div style={{ 
          maxWidth: '600px', 
          margin: '0 auto', 
          padding: '20px', 
          fontFamily: 'system-ui, sans-serif',
          textAlign: 'center'
        }}>
          <h1>Ejercicio 12: Web3 Full Stack</h1>
          <p>Parte 2: Backend + Autenticación SIWE</p>
          
          <div style={{ display: 'flex', justifyContent: 'center', margin: '20px 0' }}>
            <appkit-button />
          </div>
          
          <hr style={{ margin: '30px 0', opacity: 0.2 }} />
          
          {/* Aquí cargamos el componente de la Parte 2 */}
          <FaucetBackend />
          
        </div>
      </QueryClientProvider>
    </WagmiProvider>
  )
}

export default App