/** True only when the server has a code and the given one matches it. */
function isValidInvite(given, expected) {
  const clean = (value) => (typeof value === "string" ? value.trim().toLowerCase() : "")
  return clean(expected) !== "" && clean(given) === clean(expected)
}

module.exports = { isValidInvite }
