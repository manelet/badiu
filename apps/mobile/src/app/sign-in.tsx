import { useMutation } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { ClientResponseError } from "pocketbase";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/Button";
import { Field } from "@/components/Field";
import { FormScreen } from "@/components/FormScreen";
import { LanguageChoice } from "@/components/LanguageChoice";
import { Message } from "@/components/Message";
import { requestPasswordReset, signIn } from "@/features/auth/api";
import { ProviderButtons } from "@/features/auth/ProviderButtons";
import { t } from "@/i18n";
import { useColors } from "@/theme";

export default function SignIn() {
  const colors = useColors();
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const enter = useMutation({ mutationFn: () => signIn(email, password) });
  const reset = useMutation({
    mutationFn: () => requestPasswordReset(email),
    onSuccess: () => setResetMessage(t("resetSent")),
  });

  const wrongPassword = enter.error instanceof ClientResponseError && enter.error.status === 400;

  function forgotPassword() {
    enter.reset();
    if (email.trim()) reset.mutate();
    else setResetMessage(t("resetNeedsEmail"));
  }

  return (
    <FormScreen>
      <View style={[styles.header, { paddingTop: top + 40 }]}>
        <Text style={[styles.name, { color: colors.accent }]}>{t("appName")}</Text>
        <Text style={[styles.tagline, { color: colors.muted }]}>{t("tagline")}</Text>
      </View>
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
        autoComplete="current-password"
        secureTextEntry
      />
      <Message error={wrongPassword ? t("wrongPassword") : (enter.error ?? reset.error)} text={resetMessage} />
      <Button
        title={t("signIn")}
        busy={enter.isPending}
        disabled={!email.trim() || !password}
        onPress={() => enter.mutate()}
      />
      <ProviderButtons onNeedsInvite={() => router.push({ pathname: "/sign-up", params: { needsInvite: "1" } })} />
      <Button kind="plain" title={t("signUp")} onPress={() => router.push("/sign-up")} />
      <Button kind="plain" title={t("forgotPassword")} busy={reset.isPending} onPress={forgotPassword} />
      <LanguageChoice />
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 4, paddingBottom: 12 },
  name: { fontSize: 44, fontWeight: "700" },
  tagline: { fontSize: 17 },
});
