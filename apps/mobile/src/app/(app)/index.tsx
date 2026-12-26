import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";

import { Button } from "@/components/Button";
import { LanguageChoice } from "@/components/LanguageChoice";
import { Message } from "@/components/Message";
import { Page } from "@/components/Page";
import { QueryState } from "@/components/QueryState";
import { Row } from "@/components/Row";
import { Title } from "@/components/Title";
import { signOut } from "@/features/auth/api";
import { GardenView } from "@/features/gardens/GardenView";
import { useGardens } from "@/features/gardens/queries";
import { t } from "@/i18n";
import { queryClient } from "@/lib/queryClient";

export default function Home() {
  const router = useRouter();
  const gardens = useGardens();
  const addGarden = () => router.push("/gardens/new");

  return (
    <Page onRefresh={() => queryClient.refetchQueries({ type: "active" })}>
      <Content gardens={gardens} onAdd={addGarden} />
      <View style={styles.footer}>
        {gardens.data?.length ? <Button kind="plain" title={t("newGarden")} onPress={addGarden} /> : null}
        <LanguageChoice />
        <Button kind="plain" title={t("signOut")} onPress={signOut} />
      </View>
    </Page>
  );
}

function Content({ gardens, onAdd }: { gardens: ReturnType<typeof useGardens>; onAdd: () => void }) {
  const router = useRouter();
  if (gardens.data?.length === 1) return <GardenView gardenId={gardens.data[0].id} />;

  return (
    <>
      <Title title={t("myGardens")} />
      {!gardens.data ? <QueryState query={gardens} /> : null}
      {gardens.data?.length === 0 ? (
        <>
          <Message text={t("noGardens")} />
          <Button title={t("firstGarden")} onPress={onAdd} />
        </>
      ) : null}
      {gardens.data?.map((garden) => (
        <Row
          key={garden.id}
          title={garden.name}
          subtitle={`${garden.placeName} · ${t("plantCount", { count: garden.plantCount })}`}
          onPress={() => router.push({ pathname: "/gardens/[gardenId]", params: { gardenId: garden.id } })}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({ footer: { marginTop: 12, gap: 4 } });
