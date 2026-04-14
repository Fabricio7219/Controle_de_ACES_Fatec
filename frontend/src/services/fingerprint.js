import FingerprintJS from '@fingerprintjs/fingerprintjs';

let cachedFingerprint = null;

export const getDeviceFingerprint = async () => {
  if (cachedFingerprint) return cachedFingerprint;

  const stored = localStorage.getItem('fatecweek_fingerprint');
  if (stored) {
    cachedFingerprint = stored;
    return stored;
  }

  const fp = await FingerprintJS.load();
  const result = await fp.get();
  cachedFingerprint = result.visitorId;
  localStorage.setItem('fatecweek_fingerprint', cachedFingerprint);
  return cachedFingerprint;
};
