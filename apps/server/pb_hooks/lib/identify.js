const { aiError } = require("./errors.js")
const { askWithinLimit } = require("./quota.js")

const MAX_CANDIDATES = 3
const LANGUAGES = { ca: "Catalan", es: "Spanish", en: "English" }

const SYSTEM = `You identify garden plants from one photo for people who look after a patio or a garden.

Give the most probable species, best first, with at most ${MAX_CANDIDATES} candidates. Give more than one only when similar species are really possible from what the photo shows. Never add a candidate only to fill the list.

Set isPlant to false and give no candidates when the photo shows no living plant, or when it is too dark, blurred, or distant to identify one. A wrong name leads to wrong care, so do not guess.

If the photo shows several plants, identify the one in the foreground or in the center.

- scientificName: the accepted botanical name, genus and epithet, without the author.
- commonName: the name that gardeners use in the requested language.
- confidence: "high" only when the photo shows features that separate the species from similar ones.
- reason: one short sentence in the requested language about the visible features.`

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["isPlant", "candidates"],
  properties: {
    isPlant: { type: "boolean" },
    candidates: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["scientificName", "commonName", "confidence", "reason"],
        properties: {
          scientificName: { type: "string" },
          commonName: { type: "string" },
          confidence: { type: "string", enum: ["high", "medium", "low"] },
          reason: { type: "string" },
        },
      },
    },
  },
}

/** Every JPEG starts with the bytes FF D8 FF, which are "/9j/" in base64. */
function isJpeg(image) {
  return typeof image === "string" && image.startsWith("/9j/")
}

function identifyPlant(app, user, { image, locale }) {
  if (!isJpeg(image)) throw aiError("invalid_image")

  const language = LANGUAGES[locale] || LANGUAGES.en
  const answer = askWithinLimit(app, user, "identify", {
    system: SYSTEM,
    schema: SCHEMA,
    content: [
      { type: "image", source: { type: "base64", media_type: "image/jpeg", data: image } },
      { type: "text", text: `Which plant is this? Requested language: ${language}.` },
    ],
  })

  const candidates = answer.isPlant ? answer.candidates.slice(0, MAX_CANDIDATES) : []
  return { isPlant: candidates.length > 0, candidates }
}

module.exports = { identifyPlant }
