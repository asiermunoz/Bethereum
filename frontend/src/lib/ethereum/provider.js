export function isRealMetaMaskProvider(provider, info = null) {
  if (!provider) return false;

  if (info?.rdns) {
    return info.rdns === "io.metamask" || info.rdns.startsWith("io.metamask.");
  }

  return Boolean(
    provider.isMetaMask &&
      !provider.isPhantom &&
      !provider.isBraveWallet &&
      !provider.isRabby &&
      !provider.isCoinbaseWallet &&
      !provider.isTrust &&
      !provider.isOkxWallet,
  );
}

export function selectMetaMaskProvider(announcedProviders = [], windowEthereum = undefined) {
  const fromEip6963 = announcedProviders.find((entry) =>
    isRealMetaMaskProvider(entry?.provider, entry?.info),
  );
  if (fromEip6963?.provider) {
    return fromEip6963.provider;
  }

  if (Array.isArray(windowEthereum?.providers)) {
    const fromArray = windowEthereum.providers.find((p) => isRealMetaMaskProvider(p));
    if (fromArray) return fromArray;
  }

  if (isRealMetaMaskProvider(windowEthereum)) {
    return windowEthereum;
  }

  return null;
}

export function withTimeout(promise, ms, timeoutMessage) {
  let timerId;
  const timeoutPromise = new Promise((_, reject) => {
    timerId = setTimeout(() => {
      const err = new Error(timeoutMessage);
      err.code = "WALLET_TIMEOUT";
      reject(err);
    }, ms);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timerId);
  });
}
