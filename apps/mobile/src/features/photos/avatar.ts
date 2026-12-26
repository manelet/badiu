import type { Plant } from "@/features/plants/queries";

export type PlantPhoto = {
  id: string;
  plant: string;
  image: string;
  takenAt: string;
  collectionId: string;
  collectionName: string;
};

/** The photos of a plant, the newest first. */
export function plantPhotos(plant: Plant): PlantPhoto[] {
  return [...(plant.expand?.plant_photos_via_plant ?? [])].sort((a, b) => b.takenAt.localeCompare(a.takenAt));
}

/** The chosen avatar. Without one, the newest photo. */
export function avatarPhoto(plant: Plant): PlantPhoto | null {
  const photos = plantPhotos(plant);
  return photos.find((photo) => photo.id === plant.avatar) ?? photos[0] ?? null;
}
