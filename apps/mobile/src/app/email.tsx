import { useMutation } from "@tanstack/react-query";
import { ClientResponseError } from "pocketbase";
import { useState } from "react";

import { Button } from "@/components/Button";
import { Field, FieldGroup } from "@/components/Field";
import { Message } from "@/components/Message";
import { Sheet } from "@/components/Sheet";
import { requestPasswordReset, signIn } from "@/features/auth/api";
import { t } from "@/i18n";

/** Sign-in with email and password, in a sheet above the start screen. */
export default function EmailSignIn() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const enter = useMutation({ mutationFn: () => signIn(email, password) });
  const reset = useMutation({
    mutationFn: () => requestPasswordReset(email),
    onSuccess: () => setResetMessage(t("resetSent")),
  });

  const wrongPassword = enter.error instanceof ClientResponseError && enter.error.status === 400;
  const complete = !!email.trim() && !!password;

  function forgotPassword() {
    enter.reset();
    if (email.trim()) reset.mutate();
    else setResetMessage(t("resetNeedsEmail"));
  }

  return (
    <Sheet title={t("withEmail")}>
      <FieldGroup>
        <Field
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          label={t("email")}
          onChangeText={setEmail}
          value={email}
        />
        <Field
          autoCapitalize="none"
          autoComplete="current-password"
          label={t("password")}
          onChangeText={setPassword}
          onSubmitEditing={() => complete && enter.mutate()}
          returnKeyType="go"
          secureTextEntry
          value={password}
        />
      </FieldGroup>
      <Message error={wrongPassword ? t("wrongPassword") : (enter.error ?? reset.error)} text={resetMessage} />
      <Button busy={enter.isPending} disabled={!complete} onPress={() => enter.mutate()} title={t("signIn")} />
      <Button busy={reset.isPending} kind="plain" onPress={forgotPassword} title={t("forgotPassword")} />
    </Sheet>
  );
}
