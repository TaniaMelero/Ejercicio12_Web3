import {
  useAccount,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import { formatEther } from "viem";
import { useEffect } from "react";

// Dirección del contrato en Sepolia
const CONTRACT_ADDRESS = "0x3e2117c19a921507ead57494bbf29032f33c7412";

// ABI del contrato
const ABI = [
  {
    inputs: [],
    name: "claimTokens",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function",
  },
  {
    inputs: [{ internalType: "address", name: "", type: "address" }],
    name: "hasAddressClaimed",
    outputs: [{ internalType: "bool", name: "", type: "bool" }],
    stateMutability: "view",
    type: "function",
  },
  {
    inputs: [{ internalType: "address", name: "account", type: "address" }],
    name: "balanceOf",
    outputs: [{ internalType: "uint256", name: "", type: "uint256" }],
    stateMutability: "view",
    type: "function",
  },
] as const;

export default function FaucetDirecto() {
  const { address, isConnected } = useAccount();
  const {
    writeContract,
    data: hash,
    error: writeError,
    isPending: isWritePending,
  } = useWriteContract();

  // 1. Leer si ya reclamó
  const { data: hasClaimed, refetch: refetchClaim } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: ABI,
    functionName: "hasAddressClaimed",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // 2. Leer Balance
  const { data: balance, refetch: refetchBalance } = useReadContract({
    address: CONTRACT_ADDRESS,
    abi: ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  });

  // 3. Esperar confirmación
  const { isLoading: isConfirming, isSuccess: isConfirmed } =
    useWaitForTransactionReceipt({
      hash,
    });

  useEffect(() => {
    if (isConfirmed) {
      refetchClaim();
      refetchBalance();
    }
  }, [isConfirmed]);

  const handleClaim = () => {
    writeContract({
      address: CONTRACT_ADDRESS,
      abi: ABI,
      functionName: "claimTokens",
    });
  };

  if (!isConnected) return <p>🔴 Conecta tu wallet para ver tus datos.</p>;

  return (
    <div
      style={{
        border: "1px solid #ddd",
        borderRadius: "10px",
        padding: "20px",
        backgroundColor: "#f9f9f9",
        color: "#333",
        textAlign: "left",
      }}
    >
      <h3>Estado de tu Cuenta</h3>
      <p>
        👛 <strong>Wallet:</strong> {address}
      </p>

      <div style={{ display: "flex", gap: "20px", margin: "20px 0" }}>
        <div>
          <small>¿Ya reclamó?</small>
          <div style={{ fontSize: "1.2em", fontWeight: "bold" }}>
            {hasClaimed ? "✅ SÍ" : "❌ NO"}
          </div>
        </div>
        <div>
          <small>Balance FaucetToken</small>
          <div style={{ fontSize: "1.2em", fontWeight: "bold" }}>
            {balance ? formatEther(balance) : "0"} TOKENS
          </div>
        </div>
      </div>

      <button
        onClick={handleClaim}
        disabled={hasClaimed || isWritePending || isConfirming}
        style={{
          padding: "10px 20px",
          cursor:
            hasClaimed || isWritePending || isConfirming
              ? "not-allowed"
              : "pointer",
          backgroundColor: hasClaimed ? "#ccc" : "#007bff",
          color: "white",
          border: "none",
          borderRadius: "5px",
        }}
      >
        {isWritePending
          ? "Abriendo Wallet..."
          : isConfirming
          ? "⏳ Confirmando..."
          : hasClaimed
          ? "Ya reclamaste"
          : "🎁 Reclamar Tokens"}
      </button>

      {hash && <p style={{ marginTop: 10, fontSize: "0.8em" }}>Hash: {hash}</p>}
      {isConfirmed && (
        <p style={{ color: "green" }}>¡Éxito! Balance actualizado.</p>
      )}
      {writeError && (
        <p style={{ color: "red" }}>
          Error: {writeError.message.split("\n")[0]}
        </p>
      )}
    </div>
  );
}
