import { focusManager, onlineManager, QueryClient } from "@tanstack/react-query";
import * as Network from "expo-network";
import { ClientResponseError } from "pocketbase";
import { AppState } from "react-native";

function canRetry(error: unknown) {
  return error instanceof ClientResponseError && !error.isAbort && (error.status === 0 || error.status >= 500);
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failures, error) => failures < 2 && canRetry(error),
      // Without a connection, fail with a message. The default is to wait without an end.
      networkMode: "always",
      refetchOnReconnect: true,
    },
    mutations: { networkMode: "always" },
  },
});

onlineManager.setEventListener((setOnline) => {
  const subscription = Network.addNetworkStateListener((state) => setOnline(state.isConnected !== false));
  return () => subscription.remove();
});

AppState.addEventListener("change", (state) => focusManager.setFocused(state === "active"));
