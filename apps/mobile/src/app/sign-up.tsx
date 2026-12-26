import { useMutation } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { Button } from "@/components/Button";
import { Field, FieldGroup } from "@/components/Field";
import { FormScreen } from "@/components/FormScreen";
import { Message } from "@/components/Message";
import { signUp } from "@/features/auth/api";
import { ProviderButtons } from "@/features/auth/ProviderButtons";
import { t } from "@/i18n";

const MIN_PASSWORD = 8;

export default function SignUp() {
  // Set when a new user comes from the button of a provider in the sign-in screen.
  const { needsInvite } = useLocalSearchParams<{ needsInvite?: string }>();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [tooShort, setTooShort] = useState(false);
  const create = useMutation({ mutationFn: signUp });

  function submit() {
    const short = password.length < MIN_PASSWORD;
    setTooShort(short);
    if (!short) create.mutate({ name, email, password, inviteCode });
  }

  return (
    <FormScreen>
      {needsInvite ? <Message text={t("needsInviteCode")} /> : null}
      <FieldGroup>
        <Field label={t("name")} value={name} onChangeText={setName} autoComplete="name" />
        <Field
          label={t("email")}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
        />
        <Field
          label={t("password")}
          value={password}
          onChangeText={setPassword}
          autoCapitalize="none"
          autoComplete="new-password"
          secureTextEntry
        />
        <Field
          label={t("inviteCode")}
          help={t("inviteCodeHelp")}
          value={inviteCode}
          onChangeText={setInviteCode}
          autoCapitalize="none"
          autoCorrect={false}
        />
      </FieldGroup>
      <Message error={tooShort ? t("passwordTooShort") : create.error} />
      <Button
        title={t("signUpSubmit")}
        busy={create.isPending}
        disabled={!name.trim() || !email.trim() || !password || !inviteCode.trim()}
        onPress={submit}
      />
      <ProviderButtons help={t("signUpWithProvider")} inviteCode={inviteCode} />
    </FormScreen>
  );
}
