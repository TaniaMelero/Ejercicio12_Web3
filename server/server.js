require("dotenv").config();
const express = require("express");
const cors = require("cors");
const jwt = require("jsonwebtoken");
const { generateNonce } = require("siwe");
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

app.post("/auth/verify", async (req, res) => {
  try {
    const { message, signature } = req.body;

    // Extraer dirección del mensaje
    const addressMatch = message.match(/0x[a-fA-F0-9]{40}/);
    if (!addressMatch) {
      return res.status(400).json({ error: "No se encontró dirección válida" });
    }
    const addressFromMessage = addressMatch[0];

    // Verificar firma con Viem
    const valid = await publicClient.verifyMessage({
      address: addressFromMessage,
      message: message,
      signature: signature,
    });

    if (!valid) return res.status(401).json({ error: "Firma inválida" });

    // Generar JWT
    const token = jwt.sign(
      { address: addressFromMessage },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    res.json({ token, address: addressFromMessage });
  } catch (e) {
    console.error("Error verify:", e);
    res.status(500).json({ error: "Error interno" });
  }
});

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
    const [hasClaimed, balance, users] = await Promise.all([
      publicClient.readContract({
        address: process.env.CONTRACT_ADDRESS,
        abi: abi,
        functionName: "hasAddressClaimed",
        args: [address],
      }),
      publicClient.readContract({
        address: process.env.CONTRACT_ADDRESS,
        abi: abi,
        functionName: "balanceOf",
        args: [address],
      }),
      publicClient.readContract({
        address: process.env.CONTRACT_ADDRESS,
        abi: abi,
        functionName: "getFaucetUsers",
      }),
    ]);

    res.json({
      hasClaimed,
      balance: formatEther(balance),
      users,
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

    const { request } = await publicClient.simulateContract({
      account,
      address: process.env.CONTRACT_ADDRESS,
      abi: abi,
      functionName: "claimTokens",
    });

    const hash = await walletClient.writeContract(request);

    res.json({ success: true, txHash: hash });
  } catch (error) {
    console.error("Error claim:", error);
    res
      .status(500)
      .json({
        error: error.shortMessage || error.message || "Error en transacción",
      });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`🚀 Backend listo en http://localhost:${process.env.PORT}`);
});
