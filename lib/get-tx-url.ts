export function getAddressUrl(address: string, network: "TRC20" | "ERC20"): string {
  if (network === "TRC20") {
    const base = process.env.NEXT_PUBLIC_NETWORK_EXPLORER_TRC_URL || "https://nile.tronscan.org";
    return `${base}/#/address/${address}`;
  }
  const base = process.env.NEXT_PUBLIC_NETWORK_EXPLORER_ERC_URL || "https://sepolia.etherscan.io";
  return `${base}/address/${address}`;
}

export function getTxHashUrl(txHash: string, network: "TRC20" | "ERC20"): string {
  if (network === "TRC20") {
    const base = process.env.NEXT_PUBLIC_NETWORK_EXPLORER_TRC_URL || "https://nile.tronscan.org";
    return `${base}/#/transaction/${txHash}`;
  }
  const base = process.env.NEXT_PUBLIC_NETWORK_EXPLORER_ERC_URL || "https://sepolia.etherscan.io";
  return `${base}/tx/${txHash}`;
}

// Legacy alias
export const getTxUrl = getAddressUrl;
