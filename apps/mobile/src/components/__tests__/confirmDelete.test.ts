import { Alert } from "react-native";

import { confirmDelete } from "../confirmDelete";

it("closes with the Back gesture of Android, and deletes nothing", () => {
  const alert = jest.spyOn(Alert, "alert").mockImplementation(() => {});
  const onConfirm = jest.fn();
  confirmDelete("Vols esborrar aquesta foto?", "No es pot desfer.", onConfirm);
  expect(alert.mock.calls[0][3]).toMatchObject({ cancelable: true });
  expect(onConfirm).not.toHaveBeenCalled();
});
