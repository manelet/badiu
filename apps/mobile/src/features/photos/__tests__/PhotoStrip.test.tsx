import { act, screen, waitFor } from "expo-router/testing-library";
import * as ImagePicker from "expo-image-picker";
import { Alert, Linking } from "react-native";

import { press, startSignedIn } from "@/test/app";
import { photo, plant } from "@/test/data";
import { addedPhoto, PHOTOS, PLANT, plantServer } from "@/test/plantServer";
import { sent } from "@/test/server";

const old = photo("photoold0000001", "2026-03-01 10:00:00.000Z");
const recent = photo("photorecent0001", "2026-11-01 10:00:00.000Z");
const camera = jest.mocked(ImagePicker.launchCameraAsync);

/** Waits until the large photo has this text in its address. */
function expectPhoto(text: string) {
  return waitFor(() => {
    const image = screen.getByLabelText(`Foto de ${plant.nickname}`);
    expect(JSON.stringify(image.props.source ?? "")).toContain(text);
  });
}

const open = (routes: ReturnType<typeof plantServer>) => startSignedIn(routes, `/plants/${plant.id}`);

it("shows the avatar with a token, because photos are private", async () => {
  await open(plantServer({ avatar: old.id }, [old, recent]));
  await expectPhoto(`${old.id}/${old.image}`);
  await expectPhoto("token=file-token");
  await expectPhoto("thumb=800x0");
});

it("shows the newest remaining photo after the avatar is deleted", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  await open(plantServer({ avatar: old.id }, [old, recent]));
  await press("Esborra la foto");
  await act(async () => alert.mock.calls.at(-1)![2]!.find((button) => button.style === "destructive")!.onPress!());
  await expectPhoto(recent.id);
});

it("makes another photo the avatar", async () => {
  const { requests } = await open(plantServer({}, [old, recent]));
  await expectPhoto(recent.id);
  await press("Foto 2 de 2");
  await expectPhoto(old.id);
  await press("Fes-la la foto principal");
  await waitFor(() =>
    expect(sent(requests, "PATCH", PLANT)[0]?.body).toEqual({ avatar: old.id }),
  );
  await waitFor(() => expect(screen.queryByRole("button", { name: "Fes-la la foto principal" })).toBeNull());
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
  expect(screen.getByRole("button", { name: "Fes una foto" })).toBeEnabled();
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
  await press("Torna a enviar la foto");
  await expectPhoto(addedPhoto.id);
  expect(camera).toHaveBeenCalledTimes(1);
});

it("shows the avatar in the list of the garden", async () => {
  await startSignedIn(plantServer({ avatar: old.id }, [old, recent]));
  const row = await screen.findByRole("button", { name: plant.nickname });
  await waitFor(() => {
    const [image] = row.queryAll((node) => Boolean(node.props.source));
    expect(JSON.stringify(image?.props.source ?? "")).toContain(`${old.id}/${old.image}?thumb=200x200`);
  });
});

beforeEach(() => jest.clearAllMocks());
