import { pb } from "@/lib/pocketbase";

const users = () => pb.collection("users");

export async function signIn(email: string, password: string) {
  await users().authWithPassword(email.trim(), password);
}

export type NewAccount = { name: string; email: string; password: string; inviteCode: string };

export async function signUp({ name, email, password, inviteCode }: NewAccount) {
  await users().create({
    name: name.trim(),
    email: email.trim(),
    password,
    passwordConfirm: password,
    inviteCode: inviteCode.trim(),
  });
  await signIn(email, password);
}

export function signOut() {
  pb.authStore.clear();
}

export async function requestPasswordReset(email: string) {
  await users().requestPasswordReset(email.trim());
}
