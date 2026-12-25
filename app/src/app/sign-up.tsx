import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { FormScreen } from "@/components/FormScreen";
import { Message } from "@/components/Message";
import { signUp } from "@/features/auth/api";
import { t } from "@/i18n";

const MIN_PASSWORD = 8;

export default function SignUp() {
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
      <Message error={tooShort ? t("passwordTooShort") : create.error} />
      <Button
        title={t("signUpSubmit")}
        busy={create.isPending}
        disabled={!name.trim() || !email.trim() || !password || !inviteCode.trim()}
        onPress={submit}
      />
    </FormScreen>
  );
}
