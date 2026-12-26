import { avatarPhoto, plantPhotos } from "@/features/photos/avatar";
import { photo, plant } from "@/test/data";

const old = photo("old", "2026-03-01 10:00:00.000Z");
const recent = photo("recent", "2026-11-01 10:00:00.000Z");

function withPhotos(avatar: string, ...photos: ReturnType<typeof photo>[]) {
  return { ...plant, avatar, expand: { plant_photos_via_plant: photos } };
}

it("uses the chosen avatar", () => {
  expect(avatarPhoto(withPhotos("old", old, recent))).toBe(old);
});

it("uses the newest photo when no avatar is chosen", () => {
  expect(avatarPhoto(withPhotos("", old, recent))).toBe(recent);
  expect(avatarPhoto(withPhotos("", recent, old))).toBe(recent);
});

it("returns null when there are no photos", () => {
  expect(avatarPhoto(plant)).toBeNull();
  expect(avatarPhoto(withPhotos(""))).toBeNull();
});

it("lists the newest photo first", () => {
  expect(plantPhotos(withPhotos("", old, recent))).toEqual([recent, old]);
});
