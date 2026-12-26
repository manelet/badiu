/**
 * Turns on "Sign in with Google" from the environment, so that nobody has to use the admin page.
 * Without both variables, the settings of the admin page stay as they are.
 */
function setUpGoogle(app) {
  const clientId = $os.getenv("GOOGLE_CLIENT_ID")
  const clientSecret = $os.getenv("GOOGLE_CLIENT_SECRET")
  if (!clientId || !clientSecret) return

  // On the first start, the users collection does not exist until the migrations run.
  app.runAllMigrations()

  const users = app.findCollectionByNameOrId("users")
  // PocketBase keeps the saved settings of a provider that has only a name here.
  const others = users.oauth2.providers.map(({ name }) => ({ name })).filter(({ name }) => name !== "google")
  const providers = [...others, { name: "google", clientId, clientSecret }]
  unmarshal({ oauth2: { enabled: true, providers } }, users)
  app.save(users)
}

module.exports = { setUpGoogle }
