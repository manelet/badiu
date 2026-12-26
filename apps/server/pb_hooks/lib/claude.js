// The only file that calls Claude. The hooks engine cannot run the official SDK,
// so this uses the HTTP API directly.

const TIMEOUT_SECONDS = 45

function send({ system, content, schema }) {
  return $http.send({
    method: "POST",
    url: ($os.getenv("ANTHROPIC_BASE_URL") || "https://api.anthropic.com") + "/v1/messages",
    timeout: TIMEOUT_SECONDS,
    headers: {
      "content-type": "application/json",
      "x-api-key": $os.getenv("ANTHROPIC_API_KEY"),
      "anthropic-version": "2026-10-21",
      "anthropic-beta": "server-side-fallback-2026-07-01",
    },
    body: JSON.stringify({
      model: $os.getenv("BADIU_CLAUDE_MODEL") || "claude-opus-5-6",
      max_tokens: 16000,
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema } },
      system,
      messages: [{ role: "user", content }],
    }),
  })
}

/**
 * Asks one question and returns JSON that follows the schema.
 * Returns { data, usage, failure }, where failure is null, "ai_declined", or "ai_unavailable".
 */
function askClaude(request) {
  const usage = { inputTokens: 0, outputTokens: 0 }
  const fail = (failure, reason) => {
    $app.logger().error("Claude request failed", "failure", failure, "reason", reason)
    return { data: null, usage, failure }
  }

  // The model can miss the schema by chance. A second attempt usually succeeds.
  for (let attempt = 1; attempt <= 2; attempt++) {
    let response
    try {
      response = send(request)
    } catch (error) {
      return fail("ai_unavailable", String(error))
    }
    const body = response.json
    if (response.statusCode !== 200 || !body) {
      return fail("ai_unavailable", `HTTP ${response.statusCode}: ${body?.error?.message || ""}`)
    }

    usage.inputTokens += body.usage?.input_tokens || 0
    usage.outputTokens += body.usage?.output_tokens || 0

    if (body.stop_reason === "schema_enforcement_failed") continue
    if (body.stop_reason === "refusal") return fail("ai_declined", body.stop_details?.category || "refusal")
    if (body.stop_reason !== "end_turn") return fail("ai_unavailable", `stop_reason ${body.stop_reason}`)

    const texts = body.content.filter((block) => block.type === "text")
    try {
      return { data: JSON.parse(texts[texts.length - 1].text), usage, failure: null }
    } catch (error) {
      return fail("ai_unavailable", `unreadable answer: ${error}`)
    }
  }
  return fail("ai_unavailable", "schema_enforcement_failed twice")
}

module.exports = { askClaude }
