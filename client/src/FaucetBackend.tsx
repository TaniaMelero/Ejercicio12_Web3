import { useState, useEffect } from "react";
import { useAccount, useSignMessage } from "wagmi";
import { createSiweMessage } from "viem/siwe";
import axios from "axios";

const API_URL = "http://localhost:3001";

// --- ESTILOS VISUALES ---
const cardStyle = {
  background: "rgba(255, 255, 255, 0.03)",
  backdropFilter: "blur(10px)",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  borderRadius: "24px",
  padding: "30px",
  boxShadow: "0 8px 32px 0 rgba(0, 0, 0, 0.3)",
  textAlign: "center" as const,
  color: "white",
  maxWidth: "500px",
  width: "100%",
};

const btnPrimaryStyle = {
  width: "100%",
  padding: "16px",
  fontSize: "1rem",
  fontWeight: "600",
  cursor: "pointer",
  background: "linear-gradient(90deg, #4f46e5 0%, #7c3aed 100%)",
  color: "white",
  border: "none",
  borderRadius: "12px",
  marginTop: "20px",
  boxShadow: "0 4px 15px rgba(124, 58, 237, 0.4)",
};

const btnDisabledStyle = {
  ...btnPrimaryStyle,
  background: "#333",
  cursor: "not-allowed",
  boxShadow: "none",
  color: "#888",
};

const statBoxStyle = {
  background: "rgba(0, 0, 0, 0.2)",
  padding: "15px",
  borderRadius: "16px",
  display: "flex",
  flexDirection: "column" as const,
  alignItems: "center",
  justifyContent: "center",
  border: "1px solid rgba(255,255,255,0.05)",
};

// Estilo para la lista de usuarios
const userListStyle = {
  marginTop: "25px",
  background: "rgba(0,0,0,0.2)",
  borderRadius: "12px",
  padding: "15px",
  textAlign: "left" as const,
  border: "1px solid rgba(255,255,255,0.05)",
};

interface FaucetData {
  hasClaimed: boolean;
  balance: string;
  users: string[]; // <--- Nuevo requisito
}

export default function FaucetBackend() {
  const { address, isConnected, chainId } = useAccount();
  const { signMessageAsync } = useSignMessage();

  const [jwt, setJwt] = useState<string | null>(() =>
    localStorage.getItem("web3_token")
  );
  const [loading, setLoading] = useState(false);
  const [faucetData, setFaucetData] = useState<FaucetData | null>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (jwt) {
      localStorage.setItem("web3_token", jwt);
      fetchStatus(jwt);
    } else {
      localStorage.removeItem("web3_token");
      setFaucetData(null);
    }
  }, [jwt]);

  useEffect(() => {
    setJwt(null);
  }, [address]);

  const handleLogin = async () => {
    try {
      setLoading(true);
      setMsg("Firmando...");
      const nonceRes = await axios.get(`${API_URL}/auth/nonce`);
      const message = createSiweMessage({
        address: address as `0x${string}`,
        chainId: chainId || 11155111,
        domain: window.location.host,
        nonce: nonceRes.data,
        uri: window.location.origin,
        version: "1",
        statement: "Login Web3 Faucet",
      });
      const signature = await signMessageAsync({ message });
      const verifyRes = await axios.post(`${API_URL}/auth/verify`, {
        message,
        signature,
      });
      setJwt(verifyRes.data.token);
      setMsg("");
    } catch (error) {
      console.error(error);
      setMsg("❌ Error en login");
    } finally {
      setLoading(false);
    }
  };

  const fetchStatus = async (token: string) => {
    try {
      if (!address) return;
      const res = await axios.get(`${API_URL}/faucet/status/${address}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFaucetData(res.data);
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 403)
        setJwt(null);
    }
  };

  const handleClaim = async () => {
    if (!jwt) return;
    try {
      setLoading(true);
      const res = await axios.post(
        `${API_URL}/faucet/claim`,
        { address },
        { headers: { Authorization: `Bearer ${jwt}` } }
      );
      setMsg(`¡Tokens Enviados! Tx: ${res.data.txHash.slice(0, 10)}...`);
      fetchStatus(jwt);
    } catch (error) {
      console.error("Error reclamando:", error);
      setMsg("❌ Error al reclamar");
    } finally {
      setLoading(false);
    }
  };

  const isClaimed = faucetData?.hasClaimed ?? false;

  if (!isConnected)
    return (
      <div style={cardStyle}>
        <h3 style={{ margin: 0 }}>🔴 Desconectado</h3>
        <p style={{ color: "#aaa", fontSize: "0.9rem" }}>
          Conecta tu wallet arriba para empezar
        </p>
      </div>
    );

  return (
    <div style={cardStyle}>
      {!jwt ? (
        <>
          <div style={{ fontSize: "3rem", marginBottom: "10px" }}>🔐</div>
          <h2
            style={{
              fontSize: "1.5rem",
              marginBottom: "10px",
              fontWeight: 600,
            }}
          >
            Acceso Requerido
          </h2>
          <p
            style={{ color: "#aaa", marginBottom: "20px", fontSize: "0.95rem" }}
          >
            Firma un mensaje gratuito para verificar que eres dueño de esta
            wallet.
          </p>
          <button
            onClick={handleLogin}
            disabled={loading}
            style={loading ? btnDisabledStyle : btnPrimaryStyle}
          >
            {loading ? "Firmando..." : "Iniciar Sesión (SIWE)"}
          </button>
        </>
      ) : (
        <>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "25px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                color: "#4ade80",
                fontWeight: "bold",
                fontSize: "0.9rem",
              }}
            >
              <span
                style={{
                  width: "8px",
                  height: "8px",
                  background: "#4ade80",
                  borderRadius: "50%",
                  boxShadow: "0 0 8px #4ade80",
                }}
              ></span>
              Sesión Activa
            </div>
            <button
              onClick={() => setJwt(null)}
              style={{
                background: "transparent",
                border: "1px solid #444",
                color: "#aaa",
                padding: "5px 12px",
                borderRadius: "20px",
                cursor: "pointer",
                fontSize: "0.8rem",
              }}
            >
              Salir
            </button>
          </div>

          {faucetData && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "15px",
                marginBottom: "10px",
              }}
            >
              <div style={statBoxStyle}>
                <span
                  style={{
                    fontSize: "0.8rem",
                    color: "#888",
                    marginBottom: "5px",
                  }}
                >
                  ESTADO
                </span>
                {faucetData.hasClaimed ? (
                  <span style={{ color: "#ef4444", fontWeight: "bold" }}>
                    🛑 Usado
                  </span>
                ) : (
                  <span style={{ color: "#4ade80", fontWeight: "bold" }}>
                    ✅ Disponible
                  </span>
                )}
              </div>
              <div style={statBoxStyle}>
                <span
                  style={{
                    fontSize: "0.8rem",
                    color: "#888",
                    marginBottom: "5px",
                  }}
                >
                  BALANCE
                </span>
                <span style={{ fontWeight: "bold", fontSize: "1.1rem" }}>
                  {parseFloat(faucetData.balance).toFixed(2)}
                </span>
                <span style={{ fontSize: "0.7rem", color: "#666" }}>
                  TOKENS
                </span>
              </div>
            </div>
          )}

          <button
            onClick={handleClaim}
            disabled={loading || isClaimed}
            style={loading || isClaimed ? btnDisabledStyle : btnPrimaryStyle}
          >
            {loading
              ? "Procesando..."
              : isClaimed
              ? "Tokens ya reclamados"
              : "🎁 Reclamar 1M Tokens"}
          </button>

          {/* LISTA DE USUARIOS (Nuevo Requisito) */}
          {faucetData && faucetData.users && (
            <div style={userListStyle}>
              <div
                style={{
                  fontSize: "0.85rem",
                  color: "#aaa",
                  marginBottom: "10px",
                  fontWeight: "bold",
                }}
              >
                👥 Últimos Reclamos ({faucetData.users.length})
              </div>
              <div
                style={{
                  maxHeight: "100px",
                  overflowY: "auto",
                  fontSize: "0.8rem",
                  fontFamily: "monospace",
                  color: "#ccc",
                }}
              >
                {faucetData.users.length === 0 ? (
                  <p>Nadie ha reclamado aún.</p>
                ) : (
                  faucetData.users.map((u, i) => (
                    <div
                      key={i}
                      style={{
                        padding: "2px 0",
                        borderBottom: "1px solid rgba(255,255,255,0.05)",
                      }}
                    >
                      {u.slice(0, 6)}...{u.slice(-4)}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}

      {msg && (
        <div
          style={{
            marginTop: "20px",
            padding: "10px",
            background: "rgba(255,255,255,0.05)",
            borderRadius: "8px",
            fontSize: "0.9rem",
            wordBreak: "break-all",
          }}
        >
          {msg}
        </div>
      )}
    </div>
  );
}
