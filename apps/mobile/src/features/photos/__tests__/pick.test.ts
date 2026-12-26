import * as ImagePicker from "expo-image-picker";

import { CameraDeniedError, pickPhoto, reducePhoto } from "@/features/photos/pick";

const library = jest.mocked(ImagePicker.launchImageLibraryAsync);

function picks(asset: object) {
  library.mockResolvedValueOnce({ canceled: false, assets: [asset] } as never);
}

it("reduces a photo to 1600 pixels on the long edge", async () => {
  picks({ uri: "file:///4000x3000.heic" });
  expect((await pickPhoto("library"))?.uri).toBe("file:///1600x1200.jpg");
  picks({ uri: "file:///3000x4000.heic" });
  expect((await pickPhoto("library"))?.uri).toBe("file:///1200x1600.jpg");
});

it("does not enlarge a small photo", async () => {
  expect((await reducePhoto("file:///640x480.jpg", { longEdge: 1024, quality: 0.7 })).width).toBe(640);
});

it("reads the date of an old photo", async () => {
  picks({ uri: "file:///4000x3000.heic", exif: { DateTimeOriginal: "2025:05:04 10:11:12" } });
  expect((await pickPhoto("library"))?.takenAt).toBe(new Date(2025, 4, 4, 10, 11, 12).toISOString().replace("T", " "));
});

it.each([undefined, null, {}, { DateTimeOriginal: "0000:00:00 00:00:00" }, { DateTimeOriginal: "?" }])(
  "uses the current time when the date is %j",
  async (exif) => {
    picks({ uri: "file:///4000x3000.heic", exif });
    const takenAt = new Date((await pickPhoto("library"))!.takenAt.replace(" ", "T")).getTime();
    expect(Math.abs(Date.now() - takenAt)).toBeLessThan(5000);
  },
);

it("returns null when the user cancels", async () => {
  library.mockResolvedValueOnce({ canceled: true, assets: null });
  expect(await pickPhoto("library")).toBeNull();
});

it("rejects when there is no access to the camera", async () => {
  jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValueOnce({ granted: false } as never);
  await expect(pickPhoto("camera")).rejects.toBeInstanceOf(CameraDeniedError);
  expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
});
