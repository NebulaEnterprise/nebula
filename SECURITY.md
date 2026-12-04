# What Nebula encrypts

This is the protection the server actually enforces. A client that skips a step is rejected on the paths below. It is not a claim that every feature is end-to-end encrypted.

## End-to-end encrypted

Text, images, videos, and voice notes in user chats are sealed on the device before they are sent.

- The body must start with `NEB2.` or the send is refused with `Message must be sealed`. This applies to channel, direct, group, and thread messages, and to edits.
- A chat file must be marked sealed (`enc: 1` or a lock box). A chat upload (`slot=file&chat=1`) must start with the bytes `NEB2` or the upload is refused. The server then wraps those already-sealed bytes with `DATA_KEY` so the disk copy is not a raw file. Removing that storage layer still leaves ciphertext the server cannot open.
- The server does not store room keys or private vault keys. Invites carry the room key in the link fragment (`#k=`), which the browser does not send to the server.

## Not end-to-end encrypted

- Polls. User messages that include a poll are rejected. Older plaintext poll questions and options are deleted from the message store at startup. The composer no longer offers them.
- Bots and webhooks. Their text is stored as written so the bot can read what it sent. This is intentional.
- Voice and video calls. The media uses WebRTC. The server learns who joined. Call media is not sealed with the room key.
- Metadata. Sender, room, time, size, reactions, pins, and reply ids are visible to the server.
- Accounts, friends, and server membership. Those files are sealed with `DATA_KEY` on the server. That is storage encryption. The server holds that key, so it is not end-to-end encryption.
- Profile images and other non-chat uploads. Those stay readable. They are not chat messages.

## Keys and leaving a chat

Each direct message, group, and server has one room key per epoch. It is not a per-message ratchet. A leaked current key opens every message sealed under that epoch.

When someone leaves, is kicked, or is banned, the server marks a rotation and drops that person's wrapped copy. It does not mint a new key. A remaining member creates the next key, wraps it for the people still there, and submits it with `PUT /api/servers/:id/key-wraps` or `PUT /api/groups/:id/key-wraps` (`replace: true` and the pending epoch). Until that finishes, new messages are still sealed with the previous key, which the person who left can still open. The app keeps up to eight older keys so history from earlier epochs still opens.
