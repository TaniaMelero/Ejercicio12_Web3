import { createAppKit } from '@reown/appkit/react'
import { WagmiAdapter } from '@reown/appkit-adapter-wagmi'
import { sepolia } from '@reown/appkit/networks'

// 1. Obtén un Project ID gratis en https://cloud.walletconnect.com/
// Si no tienes uno, este de abajo es uno genérico de prueba (puede fallar si se satura).
// Lo ideal es que te crees uno propio (es gratis y rápido).
export const projectId = 'f3915891369345719661262701196612' 

export const networks = [sepolia]

export const wagmiAdapter = new WagmiAdapter({
  projectId,
  networks
})

export const config = wagmiAdapter.wagmiConfig

createAppKit({
  adapters: [wagmiAdapter],
  networks: [sepolia],
  projectId,
  features: {
    analytics: true
  }
})