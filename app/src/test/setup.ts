// The Jest environment has no keychain, so this keeps the values in memory.
const mockKeychain = new Map<string, string>();

jest.mock("expo-secure-store", () => ({
  getItemAsync: async (key: string) => mockKeychain.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockKeychain.set(key, value),
  deleteItemAsync: async (key: string) => void mockKeychain.delete(key),
}));

jest.mock("expo-localization", () => ({
  getLocales: () => [{ languageCode: "ca", languageTag: "ca-ES" }],
  getCalendars: () => [{ timeZone: "Europe/Madrid" }],
}));

beforeEach(() => mockKeychain.clear());

jest.mock("expo-network", () => ({ addNetworkStateListener: () => ({ remove() {} }) }));

jest.mock("expo-location", () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));
