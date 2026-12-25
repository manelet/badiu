import { act, screen, waitFor } from "expo-router/testing-library";
import * as ImagePicker from "expo-image-picker";
import { Alert, Linking } from "react-native";

import { press, startSignedIn } from "@/test/app";
import { garden, photo, plant } from "@/test/data";
import { type FakeRequest, list } from "@/test/server";

const PHOTOS = "/api/collections/plant_photos/records";
const PLANT = `/api/collections/plants/records/${plant.id}`;
const old = photo("photoold0000001", "2026-03-01 10:00:00.000Z");
const recent = photo("photorecent0001", "2026-11-01 10:00:00.000Z");
const added = photo("photoadded00001", "2026-12-25 10:00:00.000Z");
const camera = jest.mocked(ImagePicker.launchCameraAsync);

/** A server that keeps the photos of one plant, and clears the avatar like the real one. */
function photoServer(photos: (typeof old)[], avatar = "") {
  let current = { photos, avatar };
  const saved = () => ({ ...plant, avatar: current.avatar, expand: { plant_photos_via_plant: current.photos } });
  return {
    "GET /api/collections/gardens/records": () => ({ body: list([garden]) }),
    [`GET /api/collections/gardens/records/${garden.id}`]: () => ({ body: garden }),
    "GET /api/collections/plants/records": () => ({ body: list([saved()]) }),
    "POST /api/files/token": () => ({ body: { token: "file-token" } }),
    [`GET ${PLANT}`]: () => ({ body: saved() }),
    [`PATCH ${PLANT}`]: ({ body }: FakeRequest) => {
      current = { ...current, ...body };
      return { body: saved() };
    },
    [`POST ${PHOTOS}`]: () => {
      current = { ...current, photos: [...current.photos, added] };
      return { body: added };
    },
    ...Object.fromEntries(
      photos.map(({ id }) => [
        `DELETE ${PHOTOS}/${id}`,
        () => {
          const rest = current.photos.filter((item) => item.id !== id);
          current = { photos: rest, avatar: current.avatar === id ? "" : current.avatar };
          return { status: 204 };
        },
      ]),
    ),
  };
}

/** Waits until the large photo has this text in its address. */
function expectPhoto(text: string) {
  return waitFor(() => {
    const image = screen.getByLabelText(`Foto de ${plant.nickname}`);
    expect(JSON.stringify(image.props.source ?? "")).toContain(text);
  });
}

const open = (routes: ReturnType<typeof photoServer>) => startSignedIn(routes, `/plants/${plant.id}`);

it("shows the avatar with a token, because photos are private", async () => {
  await open(photoServer([old, recent], old.id));
  await expectPhoto(`${old.id}/${old.image}`);
  await expectPhoto("token=file-token");
  await expectPhoto("thumb=800x0");
});

it("shows the newest remaining photo after the avatar is deleted", async () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  await open(photoServer([old, recent], old.id));
  await press("Esborra la foto");
  await act(async () => alert.mock.calls.at(-1)![2]!.find((button) => button.style === "destructive")!.onPress!());
  await expectPhoto(recent.id);
});

it("makes another photo the avatar", async () => {
  const { requests } = await open(photoServer([old, recent]));
  await expectPhoto(recent.id);
  await press("Foto 2 de 2");
  await expectPhoto(old.id);
  await press("Fes-la la foto principal");
  await waitFor(() =>
    expect(requests.find((request) => request.method === "PATCH")?.body).toEqual({ avatar: old.id }),
  );
  await waitFor(() => expect(screen.queryByRole("button", { name: "Fes-la la foto principal" })).toBeNull());
});

it("adds a photo from the camera", async () => {
  camera.mockResolvedValueOnce({ canceled: false, assets: [{ uri: "file:///4000x3000.heic" }] } as never);
  const { requests } = await open(photoServer([]));
  await press("Fes una foto");
  await expectPhoto(added.id);
  const { body } = requests.find((request) => request.method === "POST" && request.path === PHOTOS)!;
  expect(body.get("plant")).toBe(plant.id);
  expect(await body.get("image").text()).toBe("file:///1600x1200.jpg");
  expect(body.get("takenAt")).toMatch(/^\d{4}-\d\d-\d\d /);
});

it("does nothing when the user cancels the camera", async () => {
  camera.mockResolvedValueOnce({ canceled: true, assets: null });
  const { requests } = await open(photoServer([]));
  await press("Fes una foto");
  expect(requests.some((request) => request.path === PHOTOS)).toBe(false);
  expect(screen.getByRole("button", { name: "Fes una foto" })).toBeEnabled();
});

it("explains how to turn on camera access after it is denied", async () => {
  jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValueOnce({ granted: false } as never);
  const settings = jest.spyOn(Linking, "openSettings").mockResolvedValue();
  await open(photoServer([]));
  await press("Fes una foto");
  expect(await screen.findByText(/dona a badiu accés a la càmera/)).toBeOnTheScreen();
  await press("Obre la configuració");
  expect(settings).toHaveBeenCalled();
});

it("keeps the photo when the upload fails, and sends it again", async () => {
  camera.mockResolvedValueOnce({ canceled: false, assets: [{ uri: "file:///4000x3000.heic" }] } as never);
  const server = photoServer([]);
  const works = server[`POST ${PHOTOS}`];
  const { routes } = await open({ ...server, [`POST ${PHOTOS}`]: () => "offline" as never });
  await press("Fes una foto");
  expect(await screen.findByText(/No hi ha connexió/)).toBeOnTheScreen();
  routes[`POST ${PHOTOS}`] = works;
  await press("Torna a enviar la foto");
  await expectPhoto(added.id);
  expect(camera).toHaveBeenCalledTimes(1);
});

it("shows the avatar in the list of the garden", async () => {
  await startSignedIn(photoServer([old, recent], old.id));
  const row = await screen.findByRole("button", { name: plant.nickname });
  await waitFor(() => {
    const [image] = row.queryAll((node) => Boolean(node.props.source));
    expect(JSON.stringify(image?.props.source ?? "")).toContain(`${old.id}/${old.image}?thumb=200x200`);
  });
});

beforeEach(() => jest.clearAllMocks());
