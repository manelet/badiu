import { useMutation, useQuery } from "@tanstack/react-query";
import { Platform } from "react-native";

import { Button } from "@/components/Button";
import { Message } from "@/components/Message";
import { t } from "@/i18n";
import { errorCode } from "@/lib/errors";
import { useDark } from "@/theme";

import { listProviders, PROVIDERS, type ProviderName, signInWithProvider } from "./oauth";
import { ProviderLogo } from "./ProviderLogo";

/** The company of the phone is first. */
const ORDER: ProviderName[] = Platform.OS === "ios" ? ["apple", "google"] : ["google", "apple"];

type Props = {
  help?: string;
  inviteCode?: string;
  /** Called in place of an error message when a new user has no correct invite code. */
  onNeedsInvite?: () => void;
};

/** One button for each provider that the server has. Without a connection there are none. */
export function ProviderButtons({ help, inviteCode, onNeedsInvite }: Props) {
  const isDark = useDark();
  const providers = useQuery({ queryKey: ["providers"], queryFn: listProviders });
  const enter = useMutation({
    mutationFn: (name: ProviderName) => signInWithProvider(name, inviteCode),
    onError: (error) => {
      if (needsInvite(error)) onNeedsInvite?.();
    },
  });

  if (!providers.data?.length) return null;
  return (
    <>
      <Message text={help} />
      <Message error={onNeedsInvite && needsInvite(enter.error) ? null : enter.error} />
      {ORDER.filter((name) => providers.data.includes(name)).map((name) => {
        const look = lookOf(name, isDark);
        return (
          <Button
            busy={enter.isPending && enter.variables === name}
            disabled={enter.isPending}
            image={<ProviderLogo color={look.text} name={name} />}
            key={name}
            look={look}
            onPress={() => enter.mutate(name)}
            title={t("signInWith", { provider: PROVIDERS[name] })}
          />
        );
      })}
    </>
  );
}

/** Apple and Google give the colors of their buttons. On Android, the two buttons look the same. */
function lookOf(name: ProviderName, isDark: boolean) {
  if (name === "apple" && Platform.OS === "ios") {
    return isDark ? { background: "#FFFFFF", text: "#000000" } : { background: "#000000", text: "#FFFFFF" };
  }
  return isDark
    ? { background: "#131314", text: "#E3E3E3", border: "#8E918F" }
    : { background: "#FFFFFF", text: "#1F1F1F", border: "#747775" };
}

function needsInvite(error: unknown) {
  return errorCode(error) === "invalid_invite_code";
}
