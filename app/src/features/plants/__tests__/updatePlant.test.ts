import { updatePlant } from "@/features/plants/queries";
import { plant } from "@/test/data";
import { PLANT } from "@/test/plantServer";
import { fakeServer } from "@/test/server";

// PocketBase saves the complete record, so two changes at the same time can remove each other.
it("sends two changes one after the other", async () => {
  let active = 0;
  let most = 0;
  const { requests } = fakeServer({
    [`PATCH ${PLANT}`]: async () => {
      most = Math.max(most, ++active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active--;
      return { body: plant };
    },
  });
  await Promise.all([updatePlant(plant.id, { species: "s1" }), updatePlant(plant.id, { avatar: "p1" })]);
  expect(requests.map((request) => request.body)).toEqual([{ species: "s1" }, { avatar: "p1" }]);
  expect(most).toBe(1);
});

it("continues after a change that failed", async () => {
  const { routes } = fakeServer({ [`PATCH ${PLANT}`]: () => "offline" });
  await expect(updatePlant(plant.id, { species: "s1" })).rejects.toThrow();
  routes[`PATCH ${PLANT}`] = () => ({ body: plant });
  await expect(updatePlant(plant.id, { avatar: "p1" })).resolves.toMatchObject({ id: plant.id });
});
