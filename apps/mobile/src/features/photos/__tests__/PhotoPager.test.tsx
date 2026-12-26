import { act, fireEvent, screen, waitFor } from "expo-router/testing-library";
import * as ImagePicker from "expo-image-picker";
import { Alert, Dimensions, Linking } from "react-native";

import { press, startSignedIn } from "@/test/app";
import { nativeNames } from "@/test/native";
import { photo, plant } from "@/test/data";
import { addedPhoto, PHOTOS, PLANT, plantServer } from "@/test/plantServer";
import { sent } from "@/test/server";

const old = photo("photoold0000001", "2026-03-01 10:00:00.000Z");
const recent = photo("photorecent0001", "2026-11-01 10:00:00.000Z");
const camera = jest.mocked(ImagePicker.launchCameraAsync);

/** Waits until the photo at this place has this text in its address. */
function expectPhoto(text: string, number = 1) {
  return waitFor(() => {
    const image = screen.getAllByLabelText(new RegExp(`^Foto de ${plant.nickname}`))[number - 1];
    expect(JSON.stringify(image.props.source ?? "")).toContain(text);
  });
}

async function swipeTo(number: number) {
  const contentOffset = { x: (number - 1) * Dimensions.get("window").width, y: 0 };
  await fireEvent(screen.getByTestId("photos"), "momentumScrollEnd", { nativeEvent: { contentOffset } });
}

const open = (routes: ReturnType<typeof plantServer>) => startSignedIn(routes, `/plants/${plant.id}`);

it("shows the avatar first, with a token, because photos are private", async () => {
  await open(plantServer({ avatar: old.id }, [old, recent]));
  await expectPhoto(`${old.id}/${old.image}`);
  await expectPhoto("token=file-token");
  await expectPhoto("thumb=800x0");
  await expectPhoto(recent.id, 2);
});

it("tells a screen reader the place of each photo", async () => {
  await open(plantServer({}, [old, recent]));
  expect(await screen.findByLabelText(`Foto de ${plant.nickname}. Foto 2 de 2`)).toBeOnTheScreen();
});

it("shows the newest remaining photo after the avatar is deleted", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  await open(plantServer({ avatar: old.id }, [old, recent]));
  await press("Esborra la foto");
  await act(async () => alert.mock.calls.at(-1)![2]!.find((button) => button.style === "destructive")!.onPress!());
  await expectPhoto(recent.id);
});

it("makes another photo the avatar from the menu", async () => {
  const { requests } = await open(plantServer({}, [old, recent]));
  await expectPhoto(recent.id);
  expect(nativeNames()).not.toContain("Fes-la la foto principal");
  await swipeTo(2);
  await press("Fes-la la foto principal");
  await waitFor(() => expect(sent(requests, "PATCH", PLANT)[0]?.body).toEqual({ avatar: old.id }));
  await expectPhoto(old.id);
  await waitFor(() => expect(nativeNames()).not.toContain("Fes-la la foto principal"));
});

it("deletes the photo that is in view", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  const { requests } = await open(plantServer({}, [old, recent]));
  await expectPhoto(recent.id);
  await swipeTo(2);
  await press("Esborra la foto");
  await act(async () => alert.mock.calls.at(-1)![2]!.find((button) => button.style === "destructive")!.onPress!());
  await waitFor(() => expect(sent(requests, "DELETE", `${PHOTOS}/${old.id}`)).toHaveLength(1));
  await waitFor(() => expect(screen.getByLabelText(`Foto de ${plant.nickname}`)).toBeOnTheScreen());
});

it("offers no photo actions when the plant has no photo, but offers to edit the plant", async () => {
  await open(plantServer());
  await waitFor(() => expect(nativeNames()).toContain("Edita la planta"));
  expect(nativeNames()).not.toContain("Esborra la foto");
  expect(nativeNames()).not.toContain("Fes-la la foto principal");
  await press("Edita la planta");
  expect(screen).toHavePathname(`/plants/${plant.id}/edit`);
});

it("adds a photo from the camera", async () => {
  camera.mockResolvedValueOnce({ canceled: false, assets: [{ uri: "file:///4000x3000.heic" }] } as never);
  const { requests } = await open(plantServer());
  await press("Fes una foto");
  await expectPhoto(addedPhoto.id);
  const { body } = sent(requests, "POST", PHOTOS)[0];
  expect(body.get("plant")).toBe(plant.id);
  expect(await body.get("image").text()).toBe("file:///1600x1200.jpg");
  expect(body.get("takenAt")).toMatch(/^\d{4}-\d\d-\d\d /);
});

it("does nothing when the user cancels the camera", async () => {
  camera.mockResolvedValueOnce({ canceled: true, assets: null });
  const { requests } = await open(plantServer());
  await press("Fes una foto");
  expect(sent(requests, "POST", PHOTOS)).toHaveLength(0);
  expect(nativeNames()).toContain("Fes una foto");
});

it("explains how to turn on camera access after it is denied", async () => {
  jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValueOnce({ granted: false } as never);
  const settings = jest.spyOn(Linking, "openSettings").mockResolvedValue();
  await open(plantServer());
  await press("Fes una foto");
  expect(await screen.findByText(/dona a badiu accés a la càmera/)).toBeOnTheScreen();
  await press("Obre la configuració");
  expect(settings).toHaveBeenCalled();
});

it("keeps the photo when the upload fails, and sends it again", async () => {
  camera.mockResolvedValueOnce({ canceled: false, assets: [{ uri: "file:///4000x3000.heic" }] } as never);
  const server = plantServer();
  const { routes } = await open({ ...server, [`POST ${PHOTOS}`]: () => "offline" as never });
  await press("Fes una foto");
  expect(await screen.findByText(/No hi ha connexió/)).toBeOnTheScreen();
  Object.assign(routes, server);
  await expectPhoto("file:///1600x1200.jpg");
  await press("Torna a enviar la foto");
  await expectPhoto(addedPhoto.id);
  expect(camera).toHaveBeenCalledTimes(1);
});

it("shows the avatar in the list of the garden", async () => {
  await startSignedIn(plantServer({ avatar: old.id }, [old, recent]));
  await waitFor(() => {
    const card = screen.getByRole("button", { name: plant.nickname });
    const [image] = card.queryAll((node) => Boolean(node.props.source));
    expect(JSON.stringify(image?.props.source ?? "")).toContain(`${old.id}/${old.image}?thumb=800x0`);
  });
});

beforeEach(() => jest.clearAllMocks());
