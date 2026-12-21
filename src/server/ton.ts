/** TON blockchain access (toncenter) and the bot wallet. */
import { Address, TonClient, WalletContractV4, WalletContractV5R1 } from "@ton/ton";
import { mnemonicToPrivateKey, type KeyPair } from "@ton/crypto";
import { config, toncenterEndpoint } from "./config";

const g = globalThis as unknown as { __tonClient?: TonClient; __botKey?: Promise<KeyPair> };

export function ton(): TonClient {
  if (!g.__tonClient) {
    g.__tonClient = new TonClient({ endpoint: toncenterEndpoint(), apiKey: config.toncenterApiKey });
  }
  return g.__tonClient;
}

export const isTestnet = () => config.network === "testnet";

/** Canonical form for storing and comparing addresses. */
export const rawAddress = (a: Address | string) => (typeof a === "string" ? Address.parse(a) : a).toRawString();

/** Address shown to users (non-bounceable, correct network flag). */
export const friendlyAddress = (a: Address | string) =>
  (typeof a === "string" ? Address.parse(a) : a).toString({ bounceable: false, testOnly: isTestnet() });

async function botKey(): Promise<KeyPair> {
  const words = config.botMnemonic;
  if (!words) throw new Error("BOT_MNEMONIC is not set");
  if (!g.__botKey) g.__botKey = mnemonicToPrivateKey(words);
  return g.__botKey;
}

export async function botWallet() {
  const key = await botKey();
  const contract =
    config.botWalletVersion === "v4"
      ? WalletContractV4.create({ workchain: 0, publicKey: key.publicKey })
      : WalletContractV5R1.create({
          publicKey: key.publicKey,
          walletId: { networkGlobalId: isTestnet() ? -3 : -239 },
        });
  return { contract, key };
}

/** Bot wallet address, or null when BOT_MNEMONIC is not configured. */
export async function botAddress(): Promise<Address | null> {
  if (!config.botMnemonic) return null;
  return (await botWallet()).contract.address;
}

/** Reads owner and collection of an NFT item from the chain (get_nft_data). */
export async function getNftData(nft: Address) {
  const res = await ton().runMethod(nft, "get_nft_data");
  const initialized = res.stack.readBoolean();
  res.stack.readBigNumber(); // index
  const collection = res.stack.readAddressOpt();
  const owner = res.stack.readAddressOpt();
  return { initialized, collection, owner };
}
