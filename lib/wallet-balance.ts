// Query USDT balance from blockchain (server-side only)

// USDT contract on Sepolia testnet
const USDT_CONTRACT_SEPOLIA = "0x7169D38820dfd117C3FA1f22a697dBA58d90BA06";

export async function getErc20Balance(walletAddress: string): Promise<number> {
  const apiKey = process.env.TEST_ETH_API_KEY;
  const rpcUrl = `https://sepolia.infura.io/v3/${apiKey}`;

  // balanceOf(address) function selector = 0x70a08231
  // pad address to 32 bytes
  const paddedAddress = walletAddress.toLowerCase().replace("0x", "").padStart(64, "0");
  const data = `0x70a08231${paddedAddress}`;

  try {
    const res = await fetch(rpcUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        method: "eth_call",
        params: [{ to: USDT_CONTRACT_SEPOLIA, data }, "latest"],
        id: 1,
      }),
      next: { revalidate: 60 },
    });
    const json = await res.json();
    if (json.result && json.result !== "0x") {
      const balance = parseInt(json.result, 16);
      return balance / 1e6; // USDT has 6 decimals
    }
    return 0;
  } catch {
    return 0;
  }
}

export async function getTrc20Balance(walletAddress: string): Promise<number> {
  try {
    const res = await fetch(
      `https://nileapi.tronscan.org/api/account?address=${walletAddress}`,
      { next: { revalidate: 60 } }
    );
    const data = await res.json();
    const usdt = data?.trc20token_balances?.find((t: { tokenAbbr?: string }) =>
      t.tokenAbbr === "USDT"
    );
    if (usdt) {
      const decimals = usdt.tokenDecimal ?? 6;
      return parseFloat(usdt.balance ?? "0") / Math.pow(10, decimals);
    }
    return 0;
  } catch {
    return 0;
  }
}
