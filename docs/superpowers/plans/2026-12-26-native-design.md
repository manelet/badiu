# Native Design Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans. The coordinator chose execution in one session, without helpers.

**Goal:** The badiu app looks and moves as the design that the owner approved on 2026-12-26, on iOS and Android, in light and dark.

**Architecture:** The bars, sheets, menus, and choices come from each system (`expo-router`, `@expo/ui`). badiu adds four own parts: the colors, the light, the growing plant, and the texts. The routes and the server do not change, but two sheets and one language menu are new.

**Tech Stack:** Expo SDK 58, expo-router, Reanimated 4, and six new packages: `react-native-svg`, `expo-symbols`, `@expo/material-symbols`, `expo-haptics`, `@expo/ui`, `expo-glass-effect`.

**Spec:** the approved page (https://claude.ai/artifact/DvxjN9ZZg3TwDiPV3oEyxF) and `docs/superpowers/specs/2026-12-25-badiu-design.md`.

## Constraints

- Phase 1 only. No tab bar. `apps/server` does not change.
- Android uses the green of badiu, not the colors of the phone.
- `Link.AppleZoom` is alpha, so it is only in `components/ZoomLink.tsx`.
- `ca`, `es`, and `en` have the same keys.
- Each icon button has a label. Touch areas are 44 pt (iOS) and 48 dp (Android). Text contrast is WCAG AA.
- Animations run on the UI thread. With "Reduce motion", screens fade, and the plant and the light do not move.

## Files

```
src/theme.tsx                    colors for each system, light and dark, and for sheets
src/lib/haptics.ts               success and selection
src/components/
  PlantDrawing.tsx, plantShape.ts  the logo, from seed (0) to flower (1)
  Light.tsx                      the two soft circles: "quiet" or "strong"
  Icon.tsx, barIcons.ts          one name -> SF Symbol or Material Symbol
  Touch.tsx                      ripple on Android, spring on iOS
  Button.tsx, Field.tsx, Page.tsx, FormScreen.tsx   new style, same purpose
  Choice.tsx, DateInput.tsx, SystemSwitch.tsx       controls of the system, one file for each system
  HeaderActions.tsx              buttons and menus of the bar
  PhotoPage.tsx                  a large photo with a page that covers its lower part
  ZoomLink.tsx                   the only file with Link.AppleZoom
  Sheet.tsx                      content and options of a bottom sheet
  StartPlant.tsx                 the plant grows over the first screen
src/features/
  auth/LanguageMenu.tsx, ProviderButtons.tsx
  gardens/GardenCard.tsx, GardenView.tsx, MainAction.tsx, PlacePicker.tsx
  identify/Waiting.tsx, CandidateList.tsx, queries.ts
  photos/PhotoPager.tsx, usePlantPhotos.ts
  plants/useSavePlant.ts, FirstQuestions.tsx, SpeciesSheet.tsx, YearStrip.tsx
src/app/email.tsx, (app)/settings.tsx, (app)/plants/add.tsx   sheets
```

Removed: `LanguageChoice.tsx`, `PhotoStrip.tsx`, `Row.tsx`, `Title.tsx`, and all images of the Expo template.

## Tasks

Each task starts with the tests in its list, and ends with a commit.

1. **Icons and start screen.** Icon Composer file, three Android files, start image, predictive back. Checked on the devices.
2. **Colors, texts, plant, light, symbols, touch.** Tests: the drawing has the correct parts at 0, 0.36, 0.68, and 1; the three languages have the same keys.
3. **Sign-in.** Tests: the start screen shows the providers of the server, the email form opens in a sheet, a wrong password shows its message, and the language menu changes the language.
4. **Account sheet.** Tests: it opens from the list and from a single garden; the current language has a mark; another language starts the app again; sign-out returns to sign-in.
5. **Gardens and one garden.** Tests: a garden card shows the photos of up to three plants; a single garden opens directly and still gives access to a new garden; "add a plant" opens its sheet.
6. **Plant from a photo.** Tests: a tap on a name saves the plant with pot, full sun, and rain; the photo becomes the avatar; the species sheet starts; when the save fails, the photo and the names stay and a second tap operates; "none of these" opens the form with the photo.
7. **Two questions.** Tests: each answer sends only its own change; when an answer fails, the control shows the saved value and an error; the questions are only there after a new plant.
8. **Plant screen.** Tests: the menu changes the photo that is on the screen; "main photo" is not in the menu of the main photo; "delete" asks first, and then the newest other photo shows; a failed upload keeps the photo and can be sent again.
9. **Species sheet.** Tests: four facts, the year strip in words for screen readers, southern months, and the AI warning.
10. **Forms.** Sign-up, garden, and plant forms with the new controls.
11. **Checks.** Type check, lint, all tests, and the full flow on both devices: light, dark, large text, and "Reduce motion".

## Review Focus

1. The user goes back while the plant is saved: the photo and the species sheet must continue. (Task 6)
2. The user taps two names quickly: only one plant is saved. (Task 6)
3. The answer comes before the plant has grown: the names must not wait. (Task 6)
4. The text is very large: facts and year strip use one column, and a sheet scrolls. (Tasks 3, 9)
5. A plant without a photo: the screen and the menu operate, and no "delete photo" shows. (Task 8)
