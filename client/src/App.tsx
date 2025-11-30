import { WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { config } from "./config";
import FaucetDirecto from "./FaucetDirecto";

const queryClient = new QueryClient();

function App() {
  return (
    <WagmiProvider config={config}>
      <QueryClientProvider client={queryClient}>
        <div
          style={{
            maxWidth: "800px",
            margin: "0 auto",
            padding: "20px",
            fontFamily: "system-ui, sans-serif",
            textAlign: "center",
          }}
        >
          <h1>Ejercicio 12: Web3 Faucet (Parte 1)</h1>
          <p>Conexión directa: Wallet ↔ Contrato</p>

          {/* Botón oficial para conectar Wallet */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              margin: "20px 0",
            }}
          >
            <appkit-button />
          </div>

          <hr style={{ margin: "30px 0", opacity: 0.2 }} />

          {/* Componente con la lógica del ejercicio */}
          <FaucetDirecto />
        </div>
      </QueryClientProvider>
    </WagmiProvider>
  );
}

export default App;
