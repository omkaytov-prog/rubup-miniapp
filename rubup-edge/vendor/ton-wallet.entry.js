// ============================================================================
// Генерация TON-кошелька ВНУТРИ расширения (у пользователя в браузере).
// Повторяет деривацию из src/server/tradeWallet.ts: 24-словная seed →
// mnemonicToPrivateKey → WalletContractV5R1 (mainnet networkGlobalId -239).
// Seed НИКУДА не отправляется: панель показывает её один раз и не хранит.
//
// Сборка (esbuild, браузерный IIFE с инъекцией Buffer):
//   node node_modules/esbuild/bin/esbuild rubup-edge/vendor/ton-wallet.entry.js \
//     --bundle --format=iife --platform=browser \
//     --define:process.env.NODE_ENV='"production"' \
//     --inject:rubup-edge/vendor/buffer-shim.js \
//     --outfile=rubup-edge/vendor/ton-wallet.bundle.js
// ============================================================================
import { WalletContractV5R1 } from "@ton/ton";
import { mnemonicNew, mnemonicToPrivateKey } from "@ton/crypto";

const NETWORK_GLOBAL_ID = -239; // mainnet (кабинет RubUP)

function contractFor(publicKey) {
  return WalletContractV5R1.create({ publicKey, walletId: { networkGlobalId: NETWORK_GLOBAL_ID } });
}

export async function createWallet() {
  const words = await mnemonicNew(24);
  const key = await mnemonicToPrivateKey(words);
  const c = contractFor(key.publicKey);
  return {
    mnemonic: words, // 24 слова — показать ОДИН раз, не сохранять открытым
    addressFriendly: c.address.toString({ bounceable: false, testOnly: false }),
    addressRaw: c.address.toRawString(),
    publicKeyHex: key.publicKey.toString("hex"),
  };
}

export async function addressFromMnemonic(words) {
  const key = await mnemonicToPrivateKey(words);
  const c = contractFor(key.publicKey);
  return {
    addressFriendly: c.address.toString({ bounceable: false, testOnly: false }),
    addressRaw: c.address.toRawString(),
    publicKeyHex: key.publicKey.toString("hex"),
  };
}

// Классический глобаль для панели расширения.
globalThis.TonWallet = { createWallet, addressFromMnemonic };
