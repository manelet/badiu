/// <reference path="../pb_data/types.d.ts" />

// Each handler runs in isolation, so it must load its own library files.

// Runs for email, Google, and Apple: PocketBase sends all three through this event.
onRecordCreateRequest((e) => {
  const { isValidInvite } = require(`${__hooks}/lib/invite.js`)
  const DAILY_LIMIT = 20

  const body = e.requestInfo().body
  if (e.hasSuperuserAuth()) {
    if (body["aiDailyLimit"] === undefined) e.record.set("aiDailyLimit", DAILY_LIMIT)
    return e.next()
  }

  if (!isValidInvite(body["inviteCode"], $os.getenv("BADIU_INVITE_CODE"))) {
    throw new BadRequestError("Invalid invite code.", {
      inviteCode: new ValidationError("invalid_invite_code", "Invalid invite code."),
    })
  }
  e.record.set("aiDailyLimit", DAILY_LIMIT)
  e.next()
}, "users")
