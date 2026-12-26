/// <reference path="../pb_data/types.d.ts" />

migrate(
  (app) => {
    const me = "@request.auth.id"
    const signedIn = `${me} != ""`
    // Lets an update keep a field, or change it only when the condition is true.
    const unlessChanged = (field, condition) => `(@request.body.${field}:isset = false || ${condition})`
    const timestamps = [
      { type: "autodate", name: "created", onCreate: true, onUpdate: false },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ]

    const users = app.findCollectionByNameOrId("users")
    users.fields.add(new NumberField({ name: "aiDailyLimit", min: 0, onlyInt: true }))
    users.updateRule = `id = ${me} && @request.body.aiDailyLimit:isset = false`
    // People do not open a garden app every week, and the default session is only 7 days.
    users.authToken.duration = 90 * 24 * 3600
    app.save(users)

    const ownsGarden = `owner = ${me}`
    const gardens = new Collection({
      type: "base",
      name: "gardens",
      listRule: ownsGarden,
      viewRule: ownsGarden,
      createRule: `${signedIn} && ${ownsGarden}`,
      updateRule: `${ownsGarden} && ${unlessChanged("owner", `@request.body.owner = ${me}`)}`,
      deleteRule: ownsGarden,
      indexes: ["CREATE INDEX idx_gardens_owner ON gardens (owner)"],
      fields: [
        { type: "text", name: "name", required: true, max: 80 },
        { type: "relation", name: "owner", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
        { type: "number", name: "latitude", min: -90, max: 90 },
        { type: "number", name: "longitude", min: -180, max: 180 },
        { type: "text", name: "placeName", max: 120 },
        { type: "text", name: "timezone", max: 64 },
        ...timestamps,
      ],
    })
    app.save(gardens)

    const species = new Collection({
      type: "base",
      name: "species",
      listRule: signedIn,
      viewRule: signedIn,
      indexes: ["CREATE UNIQUE INDEX idx_species_key ON species (`key`)"],
      fields: [
        { type: "text", name: "key", required: true, max: 120 },
        { type: "text", name: "scientificName", required: true, max: 120 },
        { type: "json", name: "profile", required: true, maxSize: 50000 },
        ...timestamps,
      ],
    })
    app.save(species)

    const ownsPlant = `garden.owner = ${me}`
    const plants = new Collection({
      type: "base",
      name: "plants",
      listRule: ownsPlant,
      viewRule: ownsPlant,
      createRule: ownsPlant,
      deleteRule: ownsPlant,
      indexes: ["CREATE INDEX idx_plants_garden ON plants (garden)"],
      fields: [
        { type: "text", name: "nickname", required: true, max: 80 },
        { type: "relation", name: "garden", required: true, collectionId: gardens.id, maxSelect: 1, cascadeDelete: true },
        { type: "relation", name: "species", collectionId: species.id, maxSelect: 1, cascadeDelete: false },
        { type: "text", name: "scientificName", max: 120 },
        { type: "select", name: "placement", required: true, maxSelect: 1, values: ["ground", "pot"] },
        { type: "number", name: "potLitres", min: 0 },
        { type: "select", name: "sun", required: true, maxSelect: 1, values: ["full", "partial", "shade"] },
        { type: "bool", name: "rainExposed" },
        { type: "date", name: "plantedAt" },
        { type: "text", name: "notes", max: 2000 },
        ...timestamps,
      ],
    })
    app.save(plants)

    const ownsPhoto = `plant.garden.owner = ${me}`
    const photos = new Collection({
      type: "base",
      name: "plant_photos",
      listRule: ownsPhoto,
      viewRule: ownsPhoto,
      createRule: ownsPhoto,
      deleteRule: ownsPhoto,
      indexes: ["CREATE INDEX idx_plant_photos_plant ON plant_photos (plant)"],
      fields: [
        { type: "relation", name: "plant", required: true, collectionId: plants.id, maxSelect: 1, cascadeDelete: true },
        {
          type: "file",
          name: "image",
          required: true,
          maxSelect: 1,
          maxSize: 5 * 1024 * 1024,
          mimeTypes: ["image/jpeg", "image/png", "image/webp"],
          thumbs: ["200x200", "800x0"],
          protected: true,
        },
        { type: "date", name: "takenAt" },
        ...timestamps,
      ],
    })
    app.save(photos)

    // plants and plant_photos refer to each other, so the avatar comes last.
    plants.fields.add(
      new RelationField({ name: "avatar", collectionId: photos.id, maxSelect: 1, cascadeDelete: false }),
    )
    plants.updateRule = [
      ownsPlant,
      unlessChanged("garden", `@request.body.garden.owner = ${me}`),
      unlessChanged("avatar", `@request.body.avatar = "" || @request.body.avatar.plant = id`),
    ].join(" && ")
    app.save(plants)

    // No rules: only the server and the administrator can use this collection.
    app.save(
      new Collection({
        type: "base",
        name: "ai_usage",
        indexes: ["CREATE INDEX idx_ai_usage_user_created ON ai_usage (user, created)"],
        fields: [
          { type: "relation", name: "user", required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
          {
            type: "select",
            name: "kind",
            required: true,
            maxSelect: 1,
            values: ["identify", "species", "diagnose", "suggest"],
          },
          { type: "select", name: "status", required: true, maxSelect: 1, values: ["started", "ok", "failed"] },
          { type: "number", name: "inputTokens", min: 0, onlyInt: true },
          { type: "number", name: "outputTokens", min: 0, onlyInt: true },
          ...timestamps,
        ],
      }),
    )
  },
  (app) => {
    const plants = app.findCollectionByNameOrId("plants")
    plants.updateRule = null
    plants.fields.removeByName("avatar")
    app.save(plants)

    for (const name of ["ai_usage", "plant_photos", "plants", "species", "gardens"]) {
      app.delete(app.findCollectionByNameOrId(name))
    }

    const users = app.findCollectionByNameOrId("users")
    users.updateRule = "id = @request.auth.id"
    users.authToken.duration = 7 * 24 * 3600
    users.fields.removeByName("aiDailyLimit")
    app.save(users)
  },
)
