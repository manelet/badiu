import type { PlantPhoto } from "@/features/photos/avatar";
import type { Plant, Profile, Species } from "@/features/plants/queries";

import { user } from "./server";

export const garden = {
  id: "garden000000001",
  owner: user.id,
  name: "Terrat",
  latitude: 41.45,
  longitude: 2.25,
  placeName: "Badalona",
  timezone: "Europe/Madrid",
};

export const profile: Profile = {
  family: "Rutaceae",
  texts: {
    ca: { commonName: "Llimoner", description: "Arbre fruiter.", careNotes: "Protegeix-lo del fred.", soil: "Ben drenat" },
    es: { commonName: "Limonero", description: "Árbol frutal.", careNotes: "Protégelo del frío.", soil: "Bien drenado" },
    en: { commonName: "Lemon tree", description: "Fruit tree.", careNotes: "Protect it from the cold.", soil: "Well drained" },
  },
  waterNeed: "moderate",
  droughtTolerant: false,
  sunNeed: "full",
  minTempC: -3,
  maxTempC: 40,
  maxHeightCm: 600,
  lifecycle: "perennial",
  evergreen: true,
  edible: true,
  toxicToPets: true,
  sowingMonths: [3, 4],
  floweringMonths: [4, 5],
  harvestMonths: [11, 12, 1],
};

export const species: Species = { id: "species00000001", key: "citrus limon", scientificName: "Citrus limon", profile };

export const plant: Plant = {
  id: "plant0000000001",
  garden: garden.id,
  species: "",
  nickname: "Llimoner del racó",
  scientificName: "",
  placement: "pot",
  potLitres: 40,
  sun: "full",
  rainExposed: true,
  plantedAt: "",
  notes: "",
  avatar: "",
};

export function photo(id: string, takenAt: string): PlantPhoto {
  return { id, plant: plant.id, collectionName: "plant_photos", collectionId: "photos", image: `${id}.jpg`, takenAt };
}
