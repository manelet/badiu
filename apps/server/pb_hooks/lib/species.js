const { aiError } = require("./errors.js")
const { askWithinLimit } = require("./quota.js")

const SYSTEM = `You write species sheets for a gardening app. The users look after patios and gardens near Barcelona. Every user of the app sees the same sheet, so describe the species, not one plant.

Set found to false and profile to null when the name is not the name of a real plant. Correct small spelling errors and replace synonyms: acceptedName is the accepted botanical name now, without the author. Keep a variety or subspecies when the name has one. When the name is only a genus, describe the species of that genus that is most common in gardens, and keep the genus as acceptedName.

- texts: write ca in Catalan, es in Spanish, and en in English, in a natural and friendly tone.
  - commonName: the name that gardeners use.
  - description: at most 40 words about its appearance and use.
  - careNotes: at most 80 words of practical advice about light, cold, pruning, and feeding.
  - soil: at most 12 words.
- waterNeed: compared with other garden plants outdoors in summer.
- droughtTolerant: true only when an established plant survives several weeks in summer without water.
- sunNeed: the position where it grows best.
- minTempC and maxTempC: the limits that an established plant survives without damage.
- maxHeightCm: the usual height of an adult plant in a garden.
- edible: true when people normally eat a part of it.
- toxicToPets: for cats or dogs. Use null when you are not sure. Never say false without a good basis.
- sowingMonths, floweringMonths, harvestMonths: months from 1 to 12 in the northern hemisphere with a Mediterranean climate. sowingMonths includes planting out. Use an empty list when it does not apply. harvestMonths is empty when edible is false.`

const text = { type: "string" }
const months = { type: "array", items: { type: "integer", enum: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] } }
const object = (properties) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
})
const texts = object({ commonName: text, description: text, careNotes: text, soil: text })

const PROFILE = object({
  family: text,
  texts: object({ ca: texts, es: texts, en: texts }),
  waterNeed: { type: "string", enum: ["low", "moderate", "high"] },
  droughtTolerant: { type: "boolean" },
  sunNeed: { type: "string", enum: ["full", "partial", "shade"] },
  minTempC: { type: "integer" },
  maxTempC: { type: "integer" },
  maxHeightCm: { type: "integer" },
  lifecycle: { type: "string", enum: ["annual", "biennial", "perennial"] },
  evergreen: { type: "boolean" },
  edible: { type: "boolean" },
  toxicToPets: { type: ["boolean", "null"] },
  sowingMonths: months,
  floweringMonths: months,
  harvestMonths: months,
})

const SCHEMA = object({
  found: { type: "boolean" },
  acceptedName: text,
  profile: { anyOf: [PROFILE, { type: "null" }] },
})

/**
 * Reduces a botanical name to "genus epithet", plus a variety or subspecies.
 * It drops authors, cultivars, and hybrid signs, so all spellings share one sheet.
 * Returns "" when the text cannot be a plant name.
 */
function speciesKey(name) {
  if (typeof name !== "string") return ""
  const isWord = (part) => /^[a-z][a-z-]+$/i.test(part || "")
  const parts = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/×/g, " ")
    .split(/\s+/)
    .filter((part) => part && part.toLowerCase() !== "x")

  const [genus, epithet] = parts
  if (!isWord(genus)) return ""
  if (!isWord(epithet) || /^spp?$/i.test(epithet)) return genus.toLowerCase()

  let key = `${genus} ${epithet}`.toLowerCase()
  const at = parts.findIndex((part, index) => index > 1 && /^(var|subsp|ssp)\.?$/.test(part))
  if (at > 0 && isWord(parts[at + 1])) {
    key += ` ${parts[at].startsWith("var") ? "var." : "subsp."} ${parts[at + 1].toLowerCase()}`
  }
  return key
}

function findSpecies(app, key) {
  try {
    return app.findFirstRecordByData("species", "key", key)
  } catch {
    return null
  }
}

function saveSpecies(app, key, scientificName, profile) {
  const record = new Record(app.findCollectionByNameOrId("species"), { key, scientificName, profile })
  try {
    app.save(record)
    return record
  } catch (error) {
    // Another user can save the same species while Claude answers.
    const saved = findSpecies(app, key)
    if (saved) return saved
    throw error
  }
}

function findOrCreateSpecies(app, user, scientificName) {
  const key = speciesKey(scientificName)
  if (!key) throw aiError("species_not_found")
  const known = findSpecies(app, key)
  if (known) return known

  // Claude gets the cleaned key, not the text of the user, because all users share the answer.
  const answer = askWithinLimit(app, user, "species", {
    system: SYSTEM,
    schema: SCHEMA,
    content: [{ type: "text", text: `Botanical name: ${key}` }],
  })
  const acceptedKey = answer.found && answer.profile ? speciesKey(answer.acceptedName) : ""
  if (!acceptedKey) throw aiError("species_not_found")
  return findSpecies(app, acceptedKey) || saveSpecies(app, acceptedKey, answer.acceptedName, answer.profile)
}

module.exports = { findOrCreateSpecies, speciesKey }
