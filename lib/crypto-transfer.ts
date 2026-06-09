// Server-side only: Auto transfer USDT to seller wallet
import { ethers } from "ethers";
import { TronWeb } from "tronweb";

// USDT contract addresses (testnet)
const USDT_CONTRACT_SEPOLIA = "0x7169D38820dfd117C3FA1f22a697dBA58d90BA06";
const USDT_CONTRACT_NILE = "TXYZopYRdj2D9XRtbG411XZZ3kM5VkAeBf";

// ERC20 transfer ABI
const ERC20_ABI = ["function transfer(address to, uint256 amount) returns (bool)"];

interface TransferResult {
  txHash: string;
  gasFeeUsdt: number;
}

export async function transferErc20(toAddress: string, amount: number): Promise<TransferResult | { error: string }> {
  const privateKey = process.env.PRIVATE_KEY_ERC20;
  const infuraKey = process.env.TEST_ETH_API_KEY;
  if (!privateKey || !infuraKey) return { error: "ERC20 private key or Infura key not configured" };

  try {
    const provider = new ethers.JsonRpcProvider(`https://sepolia.infura.io/v3/${infuraKey}`);
    const wallet = new ethers.Wallet(privateKey, provider);
    const contract = new ethers.Contract(USDT_CONTRACT_SEPOLIA, ERC20_ABI, wallet);

    const amountWei = BigInt(Math.round(amount * 1e6));
    const tx = await contract.transfer(toAddress, amountWei);
    const receipt = await tx.wait();

    // Calculate gas fee in ETH then convert to USDT
    const gasUsed = receipt.gasUsed ?? BigInt(0);
    const effectiveGasPrice = receipt.gasPrice ?? receipt.effectiveGasPrice ?? tx.gasPrice ?? BigInt(0);
    const gasFeeWei = gasUsed * effectiveGasPrice;
    const gasFeeEth = parseFloat(ethers.formatEther(gasFeeWei));

    // Get ETH/USDT price from Binance
    let ethPrice = 3500; // fallback
    try {
      const priceRes = await fetch("https://api.binance.com/api/v3/ticker/price?symbol=ETHUSDT");
      const priceData = await priceRes.json();
      ethPrice = parseFloat(priceData?.price) || 3500;
    } catch { /* use fallback */ }

    const gasFeeUsdt = gasFeeEth * ethPrice;

    return { txHash: receipt.hash, gasFeeUsdt: Math.round(gasFeeUsdt * 1e6) / 1e6 };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "ERC20 transfer failed";
    return { error: message };
  }
}

export async function transferTrc20(toAddress: string, amount: number): Promise<TransferResult | { error: string }> {
  const privateKey = process.env.PRIVATE_KEY_TRC20;
  if (!privateKey) return { error: "TRC20 private key not configured" };

  try {
    const tronWeb = new TronWeb({
      fullHost: "https://nile.trongrid.io",
      privateKey,
    });

    const amountSun = Math.round(amount * 1e6);
    const contract = await tronWeb.contract().at(USDT_CONTRACT_NILE);
    const txResult = await contract.methods.transfer(toAddress, amountSun).send();
    const txHash = typeof txResult === "string" ? txResult : String(txResult);

    // TRC20: get actual fee from NileScan API
    let gasFeeUsdt = 0;
    try {
      // Retry up to 3 times with delay for tx to confirm
      let cost: Record<string, number> = {};
      for (let i = 0; i < 3; i++) {
        await new Promise((r) => setTimeout(r, (i + 1) * 3000));
        const res = await fetch(`https://nileapi.tronscan.org/api/transaction-info?hash=${txHash}`);
        const data = await res.json();
        if (data?.cost && (data.cost.net_fee || data.cost.energy_fee)) {
          cost = data.cost;
          break;
        }
      }

      const feeSun = (cost.net_fee ?? 0) + (cost.energy_fee ?? 0);
      const feeTrx = feeSun / 1e6;

      if (feeTrx > 0) {
        let trxPrice = 0.25;
        try {
          const priceRes = await fetch("https://api.binance.com/api/v3/ticker/price?symbol=TRXUSDT");
          const priceData = await priceRes.json();
          trxPrice = parseFloat(priceData?.price) || 0.25;
        } catch { /* use fallback */ }
        gasFeeUsdt = feeTrx * trxPrice;
      }
    } catch { /* gas fee = 0 if can't determine */ }

    return { txHash, gasFeeUsdt: Math.round(gasFeeUsdt * 1e6) / 1e6 };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "TRC20 transfer failed";
    return { error: message };
  }
}

// Estimate gas fee before transfer
export async function estimateGasFee(toAddress: string, amount: number, network: "ERC20" | "TRC20"): Promise<{ estimatedFeeUsdt: number } | { error: string }> {
  if (network === "ERC20") {
    const privateKey = process.env.PRIVATE_KEY_ERC20;
    const infuraKey = process.env.TEST_ETH_API_KEY;
    if (!privateKey || !infuraKey) return { error: "ERC20 keys not configured" };

    try {
      const provider = new ethers.JsonRpcProvider(`https://sepolia.infura.io/v3/${infuraKey}`);
      const wallet = new ethers.Wallet(privateKey, provider);
      const contract = new ethers.Contract(USDT_CONTRACT_SEPOLIA, ERC20_ABI, wallet);

      const amountWei = BigInt(Math.round(amount * 1e6));
      const gasEstimate = await contract.transfer.estimateGas(toAddress, amountWei);
      const feeData = await provider.getFeeData();
      const gasPrice = feeData.gasPrice ?? BigInt(0);
      const feeEth = parseFloat(ethers.formatEther(gasEstimate * gasPrice));

      let ethPrice = 3500;
      try {
        const res = await fetch("https://api.binance.com/api/v3/ticker/price?symbol=ETHUSDT");
        const data = await res.json();
        ethPrice = parseFloat(data?.price) || 3500;
      } catch {}

      return { estimatedFeeUsdt: Math.round(feeEth * ethPrice * 1e6) / 1e6 };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : "Estimation failed" };
    }
  } else {
    // TRC20: estimate energy cost
    const privateKey = process.env.PRIVATE_KEY_TRC20;
    if (!privateKey) return { error: "TRC20 key not configured" };

    try {
      const tronWeb = new TronWeb({ fullHost: "https://nile.trongrid.io", privateKey });
      const ownerAddress = tronWeb.defaultAddress.base58 as string;

      // Encode transfer(address,uint256) call
      const parameter = [
        { type: "address", value: toAddress },
        { type: "uint256", value: Math.round(amount * 1e6) },
      ];
      const { energy_used } = await tronWeb.transactionBuilder.triggerConstantContract(
        USDT_CONTRACT_NILE,
        "transfer(address,uint256)",
        {},
        parameter,
        ownerAddress
      );

      // Energy cost: ~420 SUN/energy unit on mainnet, Nile uses similar pricing
      // Plus bandwidth fee (~345000 SUN for typical TRC20 transfer)
      const energyFeeSun = (energy_used ?? 14650) * 100; // energy_fee_cost = 100 SUN on Nile
      const netFeeSun = 345000; // typical bandwidth cost
      const totalFeeTrx = (energyFeeSun + netFeeSun) / 1e6;

      let trxPrice = 0.25;
      try {
        const res = await fetch("https://api.binance.com/api/v3/ticker/price?symbol=TRXUSDT");
        const data = await res.json();
        trxPrice = parseFloat(data?.price) || 0.25;
      } catch {}

      return { estimatedFeeUsdt: Math.round(totalFeeTrx * trxPrice * 1e6) / 1e6 };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : "Estimation failed" };
    }
  }
}
