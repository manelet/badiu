const AI_ERRORS = {
  invalid_image: [400, "The image must be a JPEG in base64."],
  species_not_found: [404, "There is no plant with this name."],
  ai_limit_reached: [429, "The daily limit of AI requests is reached."],
  ai_declined: [502, "The AI declined the request."],
  ai_unavailable: [502, "The AI is not available."],
}

/** The app reads the code at response.data.ai.code. */
function aiError(code) {
  const [status, text] = AI_ERRORS[code]
  return new ApiError(status, text, { ai: new ValidationError(code, text) })
}

module.exports = { aiError }
