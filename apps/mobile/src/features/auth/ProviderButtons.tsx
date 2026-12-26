import { useMutation, useQuery } from "@tanstack/react-query";

import { Button } from "@/components/Button";
import { Message } from "@/components/Message";
import { t } from "@/i18n";
import { errorCode } from "@/lib/errors";

import { listProviders, PROVIDERS, type ProviderName, signInWithProvider } from "./oauth";

type Props = {
  help?: string;
  inviteCode?: string;
  /** Called in place of an error message when a new user has no correct invite code. */
  onNeedsInvite?: () => void;
};

/** One button for each provider that the server has. Without a connection there are none. */
export function ProviderButtons({ help, inviteCode, onNeedsInvite }: Props) {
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
      {providers.data.map((name) => (
        <Button
          key={name}
          kind="plain"
          title={t("signInWith", { provider: PROVIDERS[name] })}
          busy={enter.isPending && enter.variables === name}
          disabled={enter.isPending}
          onPress={() => enter.mutate(name)}
        />
      ))}
    </>
  );
}

function needsInvite(error: unknown) {
  return errorCode(error) === "invalid_invite_code";
}
