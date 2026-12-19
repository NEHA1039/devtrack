Code0 Development Log – DevTrack

Project: DevTrack – Developer Task Management System (MERN) Tool: CodeZero (Code0) VS Code extension, chat provider: OpenRouter (free models)

This log records where I used Code0, what it produced, what I independently verified, and the outcome.

Activity 1: Reviewing the User model

Task: Security and validation review of server/models/User.js

What I asked Code0:

"Review models/User.js. Any security or validation problems?"

What Code0 produced: Five findings:

No email format validation
No password length cap or complexity rules
Missing user-management fields (isActive, lastLogin, reset tokens, emailVerified)
No brute-force or rate-limiting protection
No length limit on name

What I verified and decided myself:

Suggestion	Decision	Reason
Email regex	Accepted	Prevents malformed emails at the schema level
Password complexity rules	Partly accepted	Added maxlength: 72 because bcrypt only uses the first 72 bytes; skipped forced character classes (length matters more than composition)
Extra user fields	Rejected for now	Not needed for the core workflow; listed as future improvement
Rate limiting	Deferred	It belongs in route middleware (e.g. express-rate-limit on login), not in the model
Name length limit	Accepted	Added maxlength: 50

Gap I noticed that Code0 did not mention: the register endpoint must never accept role from req.body, otherwise a user could make themselves an admin. I will pick only name, email and password in the controller.

How I verified the changes: I wrote a temporary Node script that connects to the database and tests:

Invalid email is rejected
73-character password is rejected
51-character name is rejected
A valid user is saved with a bcrypt hash (starts with $2b$), not plain text
Password is hidden from normal queries (select: false)
comparePassword accepts the right password and rejects a wrong one
Duplicate email is rejected (MongoDB error code 11000)

Outcome: Schema updated with email regex, name limit and password max length. All checks passed after the fix below. Test script removed afterwards.

Bug found during verification (found by my own test, not by Code0)

Problem: Saving a user crashed with TypeError: next is not a function in the pre('save') hook.

Cause: The installed Mongoose version no longer passes a next callback to async hooks. Code from older tutorials (and AI suggestions) that calls next() breaks.

Fix: Removed the next parameter and the next() calls:

js
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

Lesson: Generated or tutorial code can be outdated for the installed library version. Run and test it before trusting it.