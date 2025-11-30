require("dotenv").config();
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { generateNonce } = require("siwe"); // Solo usamos esto para el nonce
const {
  createPublicClient,
  createWalletClient,
  http,
  formatEther,
} = require("viem");
const { privateKeyToAccount } = require("viem/accounts");
const { sepolia } = require("viem/chains");
const abi = require("./abi.json");

const app = express();
app.use(express.json());

// Configuración CORS
app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  })
);

// --- CONFIGURACIÓN BLOCKCHAIN ---
const account = privateKeyToAccount(`0x${process.env.PRIVATE_KEY}`);

const publicClient = createPublicClient({
  chain: sepolia,
  transport: http(process.env.RPC_URL),
});

const walletClient = createWalletClient({
  account,
  chain: sepolia,
  transport: http(process.env.RPC_URL),
});

// --- AUTENTICACIÓN ---

app.get("/auth/nonce", (req, res) => {
  res.setHeader("Content-Type", "text/plain");
  res.send(generateNonce());
});

// >>> AQUÍ ESTÁ EL CAMBIO IMPORTANTE <<<
app.post("/auth/verify", async (req, res) => {
  try {
    const { message, signature } = req.body;

    // 1. Extraer la dirección del mensaje de texto usando una búsqueda simple
    // Buscamos una cadena que empiece por 0x y tenga 40 caracteres hexadecimales
    const addressMatch = message.match(/0x[a-fA-F0-9]{40}/);

    if (!addressMatch) {
      return res
        .status(400)
        .json({ error: "No se encontró una dirección válida en el mensaje" });
    }

    const addressFromMessage = addressMatch[0];

    // 2. Verificar la firma usando VIEM (es más robusto que 'siwe')
    // Esto comprueba que la firma corresponde a ese mensaje y a esa dirección
    const valid = await publicClient.verifyMessage({
      address: addressFromMessage,
      message: message,
      signature: signature,
    });

    if (!valid) {
      return res.status(401).json({ error: "Firma inválida" });
    }

    // 3. Generar Token
    const token = jwt.sign(
      { address: addressFromMessage },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    console.log(`Login exitoso para: ${addressFromMessage}`);
    res.json({ token, address: addressFromMessage });
  } catch (e) {
    console.error("Error en verify:", e);
    res.status(500).json({ error: "Error interno verificando firma" });
  }
});

// Middleware de seguridad
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) return res.sendStatus(401);

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.sendStatus(403);
    req.user = user;
    next();
  });
};

// --- RUTAS DEL FAUCET ---

app.get("/faucet/status/:address", authenticateToken, async (req, res) => {
  const address = req.params.address;

  if (req.user.address.toLowerCase() !== address.toLowerCase()) {
    return res.status(403).send("No autorizado");
  }

  try {
    const hasClaimed = await publicClient.readContract({
      address: process.env.CONTRACT_ADDRESS,
      abi: abi,
      functionName: "hasAddressClaimed",
      args: [address],
    });

    const balance = await publicClient.readContract({
      address: process.env.CONTRACT_ADDRESS,
      abi: abi,
      functionName: "balanceOf",
      args: [address],
    });

    res.json({
      hasClaimed,
      balance: formatEther(balance),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error leyendo contrato" });
  }
});

app.post("/faucet/claim", authenticateToken, async (req, res) => {
  try {
    const { address } = req.body;

    if (req.user.address.toLowerCase() !== address.toLowerCase())
      return res.status(403).send("Auth mismatch");

    console.log(`Intentando reclamar para: ${address}`);

    const { request } = await publicClient.simulateContract({
      account,
      address: process.env.CONTRACT_ADDRESS,
      abi: abi,
      functionName: "claimTokens",
    });

    const hash = await walletClient.writeContract(request);

    console.log(`Transacción enviada: ${hash}`);
    res.json({ success: true, txHash: hash });
  } catch (error) {
    console.error("Error claim:", error);
    // Enviamos el error detallado para verlo en el frontend
    res.status(500).json({
      error: error.shortMessage || error.message || "Error en transacción",
    });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`🚀 Backend listo en http://localhost:${process.env.PORT}`);
});
