// The Jest environment has no keychain, so this keeps the values in memory.
const mockKeychain = new Map<string, string>();

jest.mock("expo-secure-store", () => ({
  getItem: (key: string) => mockKeychain.get(key) ?? null,
  setItem: (key: string, value: string) => void mockKeychain.set(key, value),
  getItemAsync: async (key: string) => mockKeychain.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockKeychain.set(key, value),
  deleteItemAsync: async (key: string) => void mockKeychain.delete(key),
}));

jest.mock("expo-localization", () => ({
  getLocales: () => [{ languageCode: "ca", languageTag: "ca-ES" }],
  getCalendars: () => [{ timeZone: "Europe/Madrid" }],
}));

beforeEach(() => mockKeychain.clear());

jest.mock("expo", () => ({ ...jest.requireActual("expo"), reloadAppAsync: jest.fn() }));

// The tests do not wait for animations: they run with "Reduce motion". The test library of the router uses this mock.
jest.mock("react-native-reanimated/mock", () => {
  const mock = jest.requireActual("react-native-reanimated/mock");
  return { ...mock, useReducedMotion: jest.fn(() => true) };
});

// Jest does not have the native view of the zoom, and without that view the router does not draw the photo.
jest.mock("@/components/ZoomLink", () => ({
  ...jest.requireActual("@/components/ZoomLink"),
  ZoomSource: ({ children }: { children: unknown }) => children,
}));

jest.mock("expo-haptics", () => ({
  ...jest.requireActual("expo-haptics"),
  notificationAsync: jest.fn(async () => {}),
  selectionAsync: jest.fn(async () => {}),
}));

jest.mock("expo-network", () => ({ addNetworkStateListener: () => ({ remove() {} }) }));

jest.mock("expo-location", () => ({
  Accuracy: { Balanced: 3 },
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  reverseGeocodeAsync: jest.fn(),
}));

jest.mock("expo-image-picker", () => ({
  requestCameraPermissionsAsync: jest.fn(async () => ({ granted: true })),
  launchCameraAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
}));

// Calculates sizes like the real library: it reduces a photo to the limits, but does not enlarge it.
// The name of a file gives its size: "file:///4000x3000.heic".
jest.mock("expo-image-manipulator", () => ({
  SaveFormat: { JPEG: "jpeg" },
  ImageManipulator: {
    manipulate(uri: string, { maxWidth = Infinity, maxHeight = Infinity } = {}) {
      const [width, height] = uri
        .match(/(\d+)x(\d+)/)!
        .slice(1)
        .map(Number);
      const scale = Math.min(1, maxWidth / width, maxHeight / height);
      const size = { width: Math.round(width * scale), height: Math.round(height * scale) };
      const name = `${size.width}x${size.height}`;
      const saveAsync = async ({ base64 }: { base64?: boolean }) => ({
        ...size,
        uri: `file:///${name}.jpg`,
        base64: base64 ? `/9j/${name}` : undefined,
      });
      return { renderAsync: async () => ({ ...size, saveAsync }) };
    },
  },
}));

// The content of the file is its address, so a test can read which photo was sent.
jest.mock("expo-file-system", () => ({
  File: class extends Blob {
    constructor(uri: string) {
      super([uri], { type: "image/jpeg" });
    }
  },
}));

jest.mock("expo-web-browser", () => ({ openAuthSessionAsync: jest.fn() }));
