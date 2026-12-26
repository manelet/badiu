import { useMutation } from "@tanstack/react-query";

import { type PickedPhoto, reducePhoto } from "@/features/photos/pick";
import { locale } from "@/i18n";
import { pb } from "@/lib/pocketbase";

export type Candidate = {
  scientificName: string;
  /** In the language of the app. */
  commonName: string;
  confidence: "high" | "medium" | "low";
  reason: string;
};
export type IdentifyResult = { isPlant: boolean; candidates: Candidate[] };

/** Asks which plant is in a photo. `variables` keeps the photo for another attempt. */
export function useIdentify() {
  return useMutation({
    mutationFn: async (photo: PickedPhoto): Promise<IdentifyResult> => {
      const { base64 } = await reducePhoto(photo.uri, { longEdge: 1024, quality: 0.7, base64: true });
      return pb.send("/api/badiu/identify", { method: "POST", body: { image: base64, locale } });
    },
  });
}
