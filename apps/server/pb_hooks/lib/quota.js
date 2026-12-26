const { askClaude } = require("./claude.js")
const { aiError } = require("./errors.js")

/** Saves the use before the request, so parallel requests also count. */
function startUse(app, user, kind) {
  let use = null
  app.runInTransaction((tx) => {
    const today = `${new Date().toISOString().slice(0, 10)} 00:00:00.000Z`
    const used = tx.countRecords(
      "ai_usage",
      $dbx.exp("user = {:user} AND status != 'failed' AND created >= {:today}", { user: user.id, today }),
    )
    if (used >= user.getInt("aiDailyLimit")) return
    use = new Record(tx.findCollectionByNameOrId("ai_usage"), { user: user.id, kind, status: "started" })
    tx.save(use)
  })
  if (!use) throw aiError("ai_limit_reached")
  return use
}

function finishUse(app, use, status, usage) {
  use.set("status", status)
  use.set("inputTokens", usage.inputTokens)
  use.set("outputTokens", usage.outputTokens)
  app.save(use)
}

/** Asks Claude for a user, within the daily limit. Returns the data or throws an aiError. */
function askWithinLimit(app, user, kind, request) {
  const use = startUse(app, user, kind)
  const { data, usage, failure } = askClaude(request)
  finishUse(app, use, failure ? "failed" : "ok", usage)
  if (failure) throw aiError(failure)
  return data
}

module.exports = { askWithinLimit }
