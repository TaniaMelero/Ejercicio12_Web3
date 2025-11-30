import { useState, useEffect } from "react"; // Agregamos useEffect
import { useAccount, useSignMessage } from "wagmi";
import { createSiweMessage } from "viem/siwe";
import axios from "axios";

// URL de tu backend
const API_URL = "http://localhost:3001";

// Definimos la forma de los datos
interface FaucetData {
  hasClaimed: boolean;
  balance: string;
}

export default function FaucetBackend() {
  const { address, isConnected, chainId } = useAccount();
  const { signMessageAsync } = useSignMessage();

  // --- CAMBIO CLAVE: Inicializar leyendo del localStorage ---
  const [jwt, setJwt] = useState<string | null>(() => {
    return localStorage.getItem("web3_token");
  });

  const [loading, setLoading] = useState(false);
  const [faucetData, setFaucetData] = useState<FaucetData | null>(null);
  const [msg, setMsg] = useState("");

  // --- NUEVO: Guardar o Borrar token cuando cambia ---
  useEffect(() => {
    if (jwt) {
      localStorage.setItem("web3_token", jwt);
      // Si tenemos token, cargamos los datos automáticamente
      fetchStatus(jwt);
    } else {
      localStorage.removeItem("web3_token");
      setFaucetData(null);
    }
  }, [jwt]);

  // Si cambiamos de cuenta en MetaMask, cerramos sesión por seguridad
  useEffect(() => {
    setJwt(null);
  }, [address]);

  // 1. Iniciar Sesión (SIWE)
  const handleLogin = async () => {
    try {
      setLoading(true);
      setMsg("Solicitando Nonce...");

      const nonceRes = await axios.get(`${API_URL}/auth/nonce`);
      const nonce = nonceRes.data;

      const message = createSiweMessage({
        address: address as `0x${string}`,
        chainId: chainId || 11155111,
        domain: window.location.host,
        nonce,
        uri: window.location.origin,
        version: "1",
        statement: "Inicia sesión para usar el Faucet Web3",
      });

      setMsg("Por favor firma el mensaje en MetaMask...");
      const signature = await signMessageAsync({ message });

      setMsg("Verificando firma...");
      const verifyRes = await axios.post(`${API_URL}/auth/verify`, {
        message,
        signature,
      });

      const token = verifyRes.data.token;
      setJwt(token); // Esto disparará el useEffect que lo guarda
      setMsg("¡Login Exitoso!");
    } catch (error) {
      console.error(error);
      setMsg("❌ Error en el login.");
    } finally {
      setLoading(false);
    }
  };

  // 2. Obtener datos
  const fetchStatus = async (token: string) => {
    try {
      if (!address) return;
      const res = await axios.get(`${API_URL}/faucet/status/${address}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFaucetData(res.data);
    } catch (error) {
      console.error(error);
      // Si el token expiró o es inválido, cerramos sesión
      if (axios.isAxiosError(error) && error.response?.status === 403) {
        setJwt(null);
      }
    }
  };

  // 3. Reclamar Tokens
  const handleClaim = async () => {
    if (!jwt) return;
    try {
      setLoading(true);
      setMsg("El Backend está procesando tu transacción...");

      const res = await axios.post(
        `${API_URL}/faucet/claim`,
        { address },
        { headers: { Authorization: `Bearer ${jwt}` } }
      );

      setMsg(`¡Éxito! Hash: ${res.data.txHash}`);
      fetchStatus(jwt);
    } catch (error) {
      console.error(error);
      if (axios.isAxiosError(error) && error.response) {
        setMsg(`❌ Error: ${error.response.data.error || "Falló el reclamo"}`);
      } else {
        setMsg("❌ Error desconocido al reclamar");
      }
    } finally {
      setLoading(false);
    }
  };

  const isClaimed = faucetData?.hasClaimed ?? false;
  const isButtonDisabled = loading || isClaimed;

  if (!isConnected) return <p>🔴 Conecta tu wallet primero.</p>;

  return (
    <div
      style={{
        border: "1px solid #444",
        borderRadius: "10px",
        padding: "20px",
        marginTop: "20px",
        backgroundColor: "#222",
        color: "white",
        textAlign: "left",
      }}
    >
      <h3>🔐 Parte 2: Faucet con Backend (SIWE)</h3>

      {!jwt ? (
        <div style={{ textAlign: "center", padding: "20px" }}>
          <p>Para usar este faucet, debes autenticarte.</p>
          <button
            onClick={handleLogin}
            disabled={loading}
            style={{
              padding: "12px 24px",
              fontSize: "1em",
              cursor: "pointer",
              backgroundColor: "#f6851b",
              color: "white",
              border: "none",
              borderRadius: "5px",
            }}
          >
            {loading ? "Procesando..." : "📝 Iniciar Sesión con Ethereum"}
          </button>
          <p style={{ fontSize: "0.8em", color: "#aaa" }}>
            Firma un mensaje gratis para probar que eres tú.
          </p>
        </div>
      ) : (
        <div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "15px",
            }}
          >
            <span style={{ color: "#4caf50", fontWeight: "bold" }}>
              ● Sesión Activa (JWT)
            </span>
            <button
              onClick={() => setJwt(null)}
              style={{ fontSize: "0.8em", cursor: "pointer" }}
            >
              Cerrar Sesión
            </button>
          </div>

          {faucetData && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "10px",
                marginBottom: "20px",
              }}
            >
              <div
                style={{
                  background: "#333",
                  padding: "10px",
                  borderRadius: "5px",
                }}
              >
                <small>¿Ya reclamó?</small>
                <div style={{ fontSize: "1.2em", fontWeight: "bold" }}>
                  {faucetData.hasClaimed ? "✅ SÍ" : "❌ NO"}
                </div>
              </div>
              <div
                style={{
                  background: "#333",
                  padding: "10px",
                  borderRadius: "5px",
                }}
              >
                <small>Balance</small>
                <div style={{ fontSize: "1.2em", fontWeight: "bold" }}>
                  {faucetData.balance} TOKENS
                </div>
              </div>
            </div>
          )}

          <button
            onClick={handleClaim}
            disabled={isButtonDisabled}
            style={{
              width: "100%",
              padding: "15px",
              cursor: isButtonDisabled ? "not-allowed" : "pointer",
              backgroundColor: isClaimed ? "#555" : "#646cff",
              color: "white",
              border: "none",
              borderRadius: "5px",
              fontWeight: "bold",
            }}
          >
            {loading
              ? "⏳ Procesando en Backend..."
              : isClaimed
              ? "Ya reclamaste (Límite 1)"
              : "🎁 Reclamar Tokens (Gas Gratis)"}
          </button>
        </div>
      )}

      {msg && (
        <p
          style={{
            marginTop: "15px",
            padding: "10px",
            background: "#333",
            borderRadius: "5px",
            wordBreak: "break-all",
            fontSize: "0.9em",
          }}
        >
          {msg}
        </p>
      )}
    </div>
  );
}
