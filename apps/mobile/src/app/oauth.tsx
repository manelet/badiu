import { useRouter } from "expo-router";
import { useEffect } from "react";

/**
 * Android also gives the link of the provider to the router, and it opens this empty screen.
 * The sign-in continues in the screen below, so go back to it.
 */
export default function OAuth() {
  const router = useRouter();
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  }, [router]);
  return null;
}
