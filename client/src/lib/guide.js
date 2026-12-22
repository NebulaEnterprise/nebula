const h2 = (text) => ({ type: 'h2', text });
const p = (text) => ({ type: 'p', text });
const list = (items) => ({ type: 'list', items });
const doc = (title, lede, blocks) => ({ title, lede, blocks });

export const GUIDE_NAV = [
  {
    id: 'get-started',
    label: 'Get started',
    items: [
      { id: 'get-started/overview', label: 'Overview' },
      { id: 'get-started/install', label: 'Install Nebula' },
      { id: 'get-started/create-account', label: 'Create an account' },
      { id: 'get-started/sign-in-out', label: 'Sign in and out' },
      { id: 'get-started/navigate', label: 'Navigate Nebula' },
      { id: 'get-started/settings', label: 'Set up your settings' },
      { id: 'get-started/whats-next', label: "What's next?" },
    ],
  },
  {
    id: 'communities',
    label: 'Communities',
    items: [
      { id: 'communities/overview', label: 'Overview' },
      { id: 'communities/discover', label: 'Community Discovery' },
      { id: 'communities/join', label: 'Join a community' },
      { id: 'communities/leave', label: 'Leave a community' },
      { id: 'communities/switch', label: 'Switch communities' },
      { id: 'communities/favorites', label: 'Favorite communities' },
      { id: 'communities/navigate', label: 'Navigate a community' },
      { id: 'communities/search', label: 'Search a community' },
      { id: 'communities/mark-read', label: 'Mark channels as read' },
      { id: 'communities/roles', label: 'Assign yourself a role' },
      { id: 'communities/invite', label: 'Invite people' },
    ],
  },
  {
    id: 'text',
    label: 'Text channels',
    items: [
      { id: 'text/overview', label: 'Overview' },
      { id: 'text/encryption', label: 'How encryption works' },
      { id: 'text/send', label: 'Send messages' },
      { id: 'text/format', label: 'Markdown formatting' },
      { id: 'text/edit', label: 'Edit and delete messages' },
      { id: 'text/react', label: 'React to messages' },
      { id: 'text/pin', label: 'Pin messages' },
      { id: 'text/links', label: 'Message and app links' },
      { id: 'text/files', label: 'Share files and images' },
      { id: 'text/images', label: 'View and save images' },
      { id: 'text/gifs', label: 'Send GIFs' },
    ],
  },
  {
    id: 'voice',
    label: 'Voice and video',
    items: [
      { id: 'voice/overview', label: 'Overview' },
      { id: 'voice/channels', label: 'Voice channels' },
      { id: 'voice/chat', label: 'Chat in a voice channel' },
      { id: 'voice/calls', label: 'Direct message calls' },
      { id: 'voice/controls', label: 'Call controls' },
      { id: 'voice/screen', label: 'Share your screen' },
    ],
  },
  {
    id: 'messages',
    label: 'Direct messages',
    items: [
      { id: 'messages/overview', label: 'Overview' },
      { id: 'messages/encryption', label: 'How encryption works' },
      { id: 'messages/start', label: 'Start a conversation' },
      { id: 'messages/groups', label: 'Group conversations' },
      { id: 'messages/manage', label: 'Manage conversations' },
      { id: 'messages/pin', label: 'Pin messages' },
    ],
  },
  {
    id: 'friends',
    label: 'Friends',
    items: [
      { id: 'friends/overview', label: 'Overview' },
      { id: 'friends/add', label: 'Add and remove friends' },
      { id: 'friends/groups', label: 'Friend groups' },
    ],
  },
  { id: 'notifications', label: 'Notifications', items: [] },
  { id: 'apps', label: 'Apps and Bots', items: [] },
  {
    id: 'profile',
    label: 'Profile',
    items: [
      { id: 'profile/overview', label: 'Overview' },
      { id: 'profile/edit', label: 'Edit your profile' },
      { id: 'profile/style', label: 'Profile style and cosmetics' },
      { id: 'profile/status', label: 'Set your online status' },
      { id: 'profile/custom-status', label: 'Set your custom status' },
      { id: 'profile/badges', label: 'Profile badges' },
      { id: 'profile/email', label: 'Change your email' },
      { id: 'profile/verify-email', label: 'Verify your email' },
      { id: 'profile/password', label: 'Change your password' },
      { id: 'profile/passkeys', label: 'Passkeys' },
      { id: 'profile/switch-accounts', label: 'Switch accounts' },
      { id: 'profile/delete', label: 'Delete your account' },
    ],
  },
  { id: 'settings', label: 'Settings', items: [] },
  {
    id: 'storage',
    label: 'Storage',
    items: [
      { id: 'storage/overview', label: 'Overview' },
      { id: 'storage/open', label: 'Open Storage' },
      { id: 'storage/password', label: 'Storage password' },
      { id: 'storage/encryption', label: 'How encryption works' },
      { id: 'storage/save', label: 'Save photos and videos' },
      { id: 'storage/manage', label: 'View, rename, and delete' },
    ],
  },
  {
    id: 'privacy-settings',
    label: 'Privacy',
    items: [
      { id: 'privacy-settings/overview', label: 'Overview' },
      { id: 'privacy-settings/contact', label: 'Manage contact privacy' },
      { id: 'privacy-settings/block', label: 'Block and unblock users' },
      { id: 'privacy-settings/report-message', label: 'Report a message' },
      { id: 'privacy-settings/report-user', label: 'Report a user' },
      { id: 'privacy-settings/links', label: 'Open external links' },
    ],
  },
];

const pages = {
  home: doc(
    'Using Nebula',
    'Nebula is for servers, chat, voice, and direct messages. This guide is the member manual. Communities in Nebula are called servers.',
    [],
  ),
  'get-started': doc(
    'Get started',
    'Install Nebula, create an account, and learn the layout.',
    [],
  ),
  'get-started/overview': doc(
    'Overview',
    'Nebula is a place to talk with people you choose. A server holds channels. A direct message is a conversation outside a server.',
    [
      list([
        { lead: 'Servers.', text: 'Text channels, voice channels, stages, and the people in that community.', id: 'communities' },
        { lead: 'Chat.', text: 'Messages, replies, reactions, files, GIFs, and pins. Text and files are sealed on your device before upload.', id: 'text' },
        { lead: 'Voice.', text: 'Talk in a voice channel, on a stage, or in a call.', id: 'voice' },
        { lead: 'People.', text: 'Friends, direct messages, and group chats.', id: 'friends' },
        { lead: 'You.', text: 'Profile, badges, settings, and privacy.', id: 'profile' },
        { lead: 'Storage.', text: 'On the Windows desktop app, a private vault on this computer for photos and videos.', id: 'storage' },
      ]),
      p('You can use Nebula in the browser or in the Windows desktop app. An account needs an email, a password, and a recovery code or passphrase.'),
    ],
  ),
  'get-started/install': doc(
    'Install Nebula',
    'The desktop app is a Windows installer. The browser works without an install.',
    [
      h2('Desktop app'),
      p('On the Nebula home page, choose Download. Save Nebula.exe and run it. The desktop app adds a Desktop app page and a Storage page in settings after it is installed.'),
      h2('Browser'),
      p('Open nebulaapp.space and sign in. The same account works in the browser and in the desktop app. Keep the recovery code or passphrase with you on every device.'),
    ],
  ),
  'get-started/create-account': doc(
    'Create an account',
    'Sign up asks for an email, a username, a password, and a way to unlock the account.',
    [
      list([
        { lead: 'Email.', text: 'An address you control. It is used to sign in and, when mail is configured, to send a 6-digit code.' },
        { lead: 'Username.', text: 'Letters, numbers, periods, underscores, and hyphens, up to 32 characters. It has to include a letter or number, so a name cannot be only a symbol such as . or _. Other people can find you by it. A normal account cannot end in _bot.' },
        { lead: 'Password.', text: 'At least 6 characters.' },
        { lead: 'Unlock secret.', text: 'A passphrase of at least 8 characters, or a recovery code you save somewhere safe. You enter it every time you sign in. Nebula does not store the secret itself.' },
      ]),
      p('If this server can send email, Nebula sends a 6-digit code. Enter it to finish. If it cannot send mail, the account opens right away. Creating an account means you agree to the Terms, the Community Guidelines, and the Privacy Policy.'),
      list([
        { lead: 'Encryption.', text: 'The unlock secret wraps your account vault with PBKDF2-SHA256 (150,000 rounds) and AES-256-GCM. That vault holds the keys that open your chats. The server stores the wrapped vault. It does not store the secret.', id: 'text/encryption' },
      ]),
      p('Nebula will not ask you for your password or recovery secret in a chat.'),
    ],
  ),
  'get-started/sign-in-out': doc(
    'Sign in and out',
    'Login uses your email or username, your password, and the recovery code or passphrase.',
    [
      h2('Sign in'),
      p('Choose Login. Enter the email or username and the password. Nebula then asks for the recovery code or passphrase. If the account has an authenticator, enter the 6-digit code. If a passkey is already saved, the login screen can offer Sign in with a passkey.'),
      p('You can keep up to 7 accounts on this device. Switch accounts holds each one and asks for that account’s recovery secret when you open it.'),
      h2('Sign out'),
      p('Open Settings and choose Sign out at the bottom of the menu. Signing out leaves voice and removes that account from this device. Account also lists signed-in sessions, and you can log one of those sessions out.'),
      p('If an account is banned or disabled, the sign-in screen lets you send an appeal to staff.'),
    ],
  ),
  'get-started/navigate': doc(
    'Navigate Nebula',
    'The far left rail is how you move between the main areas.',
    [
      list([
        { lead: 'Messages.', text: 'Direct messages and group chats. Those conversations are sealed on your device the same way as a text channel.', id: 'messages' },
        { lead: 'Friends.', text: 'Your friends, requests, blocked people, and suggestions.' },
        { lead: 'Servers.', text: 'The communities you have joined, plus a way to create one.' },
        { lead: 'Discover.', text: 'Servers that have turned discovery on.' },
        { lead: 'Settings.', text: 'Your account, profile, and app settings. Your picture at the bottom of the rail opens them too.' },
      ]),
      p('On the desktop app, Storage is a page in Settings. It is not a tab on the left rail.'),
      p('Inside a server, the sidebar is the channel list. The middle is the chat. The right side is the member list when that server shows it. On a phone, the rail, the channel list, and the chat take turns.'),
      p('Ctrl+K opens the quick switcher. Type a channel, a person, or a server and jump there. Alt and the arrow keys move between text channels. Those shortcuts can be changed in Keybinds.'),
    ],
  ),
  'get-started/settings': doc(
    'Set up your settings',
    'Open Settings from the left rail. The first useful pages are Profile, Theme, Sounds, and Voice & Audio.',
    [
      list([
        { lead: 'Profile.', text: 'Name, picture, about, status, badges, and who can reach you.', id: 'profile' },
        { lead: 'Theme.', text: 'App colors. Profile colors stay on the profile.' },
        { lead: 'Language.', text: 'The language of the app.' },
        { lead: 'Sounds.', text: 'Which events make a sound.' },
        { lead: 'Voice & Audio.', text: 'Microphone, speakers, and whether you join a call muted.' },
        { lead: 'Keybinds.', text: 'Shortcuts, including push to talk, mute, and the quick switcher.' },
        { lead: 'Storage.', text: 'On the desktop app only. A private vault on this computer for photos and videos.', id: 'storage' },
      ]),
      p('A full list of the settings pages is in Settings.'),
    ],
  ),
  'get-started/whats-next': doc(
    "What's next?",
    'After the account exists, join a server or add a friend.',
    [
      list([
        { lead: 'Join a server.', text: 'Open an invite, or look through Discover.', id: 'communities/join' },
        { lead: 'Add a friend.', text: 'Search a username on Friends, then Find.', id: 'friends/add' },
        { lead: 'Set your profile.', text: 'Picture, name, and the badge next to your name.', id: 'profile/edit' },
        { lead: 'Choose a status.', text: 'Online, Idle, Do not disturb, or Invisible.', id: 'profile/status' },
      ]),
    ],
  ),
  communities: doc(
    'Communities',
    'A community in Nebula is a server. It has channels, roles, and the people you let in.',
    [],
  ),
  'communities/overview': doc(
    'Overview',
    'Each server you join stays on the Servers page.',
    [
      p('Text channels are for messages. Voice channels are for talking. A stage has speakers and an audience. Threads hang off a text channel when a conversation splits off. Roles decide what you can do. A server can also have a tag you show next to your name.'),
      p('The official Nebula server is always in your list. Other servers come from an invite or from Discover.'),
    ],
  ),
  'communities/discover': doc(
    'Community Discovery',
    'Discover lists servers that turned discovery on.',
    [
      p('Open Discover on the left rail. Search by name, description, or tag. Pinned servers sit at the top. Everything else is in All Servers. The pin on a card keeps that server in Pinned. The arrow at the bottom right jumps back to the top.'),
      p('A server appears here only when its owner turns discovery on. Owners pick tags in server settings. Search still matches those tags. An invite still works for a server that is hidden from Discover. If you are in a call, a timer and mute controls stay at the top of Discover.'),
    ],
  ),
  'communities/join': doc(
    'Join a community',
    'Use an invite link, a short link such as nebulaapp.space/your-server, or Discover.',
    [
      p('If you are signed in, Nebula joins you. Some servers ask an owner to accept you first. Some ask onboarding questions so you land in the right place. A ban stops the invite from letting you in.'),
      p('On the Servers page, Add a server lets you create from a template, start from scratch, or join with an invite.'),
    ],
  ),
  'communities/leave': doc(
    'Leave a community',
    'Open the server menu and choose Leave server.',
    [
      p('Leaving removes you from that server. You need a new invite to come back. The official Nebula server stays in your list.'),
    ],
  ),
  'communities/switch': doc(
    'Switch communities',
    'Click a server icon on the strip, or open it from the Servers page.',
    [
      p('The Servers page lists the communities you joined. Filter by All, Favorites, Online, or Most Active. Star a server to keep it in Favorites. Recent activity sits on the right. Ctrl+K can jump to a server by name. Opening a server shows its channel sidebar.'),
    ],
  ),
  'communities/favorites': doc(
    'Favorite communities',
    'Star a server on the Servers page to keep it in Favorites.',
    [
      p('Click an icon to go back. Search servers on that page when the list is long. There is a separate star for GIFs in the GIF picker, and that star is only for GIFs.'),
    ],
  ),
  'communities/navigate': doc(
    'Navigate a community',
    'The sidebar groups channels into categories.',
    [
      list([
        { lead: 'Text.', text: 'A hash channel. Click it to read and send messages.', id: 'text' },
        { lead: 'Voice.', text: 'A speaker channel. Click it to join the call.', id: 'voice/channels' },
        { lead: 'Stage.', text: 'Speakers talk. The audience listens.' },
        { lead: 'Threads.', text: 'A side conversation started from a message. It stays under the channel it came from.' },
      ]),
      p('The member list is on the right when the server shows it. Unread channels keep a mark until you read them or mark them read.'),
    ],
  ),
  'communities/search': doc(
    'Search a community',
    'The search box at the top of a channel searches that chat.',
    [
      p('Open a text channel, a thread, a direct message, or a group and use the search field in the header. It looks through the messages loaded for that conversation.'),
      p('The Servers page searches the names of servers you have joined. Discover searches public servers. Ctrl+K searches channels, people, and servers you can open.'),
    ],
  ),
  'communities/mark-read': doc(
    'Mark channels as read',
    'Right-click a channel and choose Mark as read.',
    [
      p('Shift+Esc marks the whole current server as read. Esc, when you are not typing, marks the open chat as read and jumps to the newest message. The message menu also has Mark Unread if you want a message to stay new.'),
    ],
  ),
  'communities/roles': doc(
    'Assign yourself a role',
    'Some servers let members pick ping roles. Those roles are for notifications, and picking one never gives you extra permissions.',
    [
      p('Open the server menu and choose Ping roles. Check the roles you want. If the list says the server has no roles you can pick yet, the owner has not offered any.'),
      p('A server can also ask onboarding questions when you join, and an answer can place you in a role. A moderator with Manage Roles can add or remove roles from your profile. That is separate from the roles you pick yourself.'),
    ],
  ),
  'communities/invite': doc(
    'Invite people',
    'Invite people sits at the top of the channel sidebar when you are allowed to invite.',
    [
      p('Open it and copy the link. A short link looks like nebulaapp.space/your-server. Send that link to the person you want. They have to be signed in to join. You only see the button when your role includes Invite.'),
    ],
  ),
  text: doc(
    'Text channels',
    'A text channel is a shared chat. Messages show up as soon as they are sent. The body and files are sealed on your device before upload.',
    [
      list([
        { lead: 'Overview.', text: 'Pick a channel, type, reply, react, pin, and attach files.', id: 'text/overview' },
        { lead: 'Encryption.', text: 'AES-256-GCM on your device. The server stores ciphertext. It does not hold the room key.', id: 'text/encryption' },
        { lead: 'Files and images.', text: 'Photos, videos, and other files are sealed with the same room key.', id: 'text/files' },
        { lead: 'Viewing media.', text: 'The viewer decrypts the picture on your device, then shows it.', id: 'text/images' },
      ]),
    ],
  ),
  'text/overview': doc(
    'Overview',
    'Pick a text channel in the sidebar. The history is in the middle. The box at the bottom is where you type.',
    [
      p('You can reply, react, pin, attach a file, send a GIF, start a thread, and forward a message. @name mentions a person. @everyone and @here reach the people that channel allows. @here includes people who are online or idle, and leaves out Do not disturb.'),
      list([
        { lead: 'Encryption.', text: 'Message text and files are sealed on your device with AES-256-GCM before they are uploaded. The server stores ciphertext. It does not hold the room key.', id: 'text/encryption' },
      ]),
    ],
  ),
  'text/encryption': doc(
    'How encryption works',
    'Chat text and files are encrypted on your device before they leave it. The server stores ciphertext. It cannot read the message.',
    [
      h2('What is sealed'),
      p('The body of a message, and the bytes of a photo, video, or other file you send in chat, are sealed with AES-256-GCM. A random 12-byte nonce is used for each seal. The sealed payload is stored as NEB2 ciphertext. People in that chat decrypt it on their device.'),
      p('The file’s name and type ride inside that same seal. A spoiler flag is metadata on the message, not extra encryption. Opening the picture decrypts it first, then shows it.'),
      h2('Photos, videos, and files'),
      p('A photo, video, voice clip, or other file you attach is sealed the same way as text: AES-256-GCM with that chat’s room key, then uploaded as NEB2 ciphertext. The server cannot open the file. People in the chat decrypt it on their device, then the viewer shows it.'),
      p('A GIF from the picker is a short token inside the sealed message, not a file upload. The token (the GIF’s address) is encrypted with the rest of the message. The GIF file itself is fetched from the GIF source when someone opens it.'),
      list([
        { lead: 'Storage.', text: 'Profile pictures and banners are not sealed with a room key. Photos you copy into Storage on the desktop app are a separate vault on this computer.', id: 'storage' },
      ]),
      h2('The room key'),
      p('Each server, channel thread, direct message, and group has a room key: 256 random bits. That key is what AES-256-GCM uses. It is not your account password, and it is not your recovery passphrase.'),
      p('Every member of that chat gets their own wrapped copy of the room key. Wrapping uses ECDH on the P-256 curve: your app makes an ephemeral key pair, agrees a secret with that member’s public vault key, and seals the room key with AES-256-GCM. The server stores those wraps. It does not store the room key, and it does not store anyone’s private key.'),
      h2('Your vault'),
      p('Your account has a vault on the device: a master key and an ECDH P-256 key pair. The public half is published so other people can wrap a room key for you. The private half never goes to the server in the clear.'),
      p('When you set a recovery code or passphrase, the vault is wrapped with it using PBKDF2-SHA256 (150,000 rounds) and AES-256-GCM, then uploaded. The server keeps that wrapped vault, a salt, and a check value. It does not keep the recovery secret. Another device opens the same chats after you enter that secret.'),
      h2('When someone leaves'),
      p('If someone leaves a server or group, or is kicked or banned, the remaining members make a new room key and wrap it for everyone who is still in. New messages use the new key. The person who left keeps the previous key, so they can still open history they already had. They cannot open messages sent after that.'),
      h2('Invites'),
      p('An invite copied on a device that already has the room key can put that key in the link fragment after #. The fragment stays in the browser. It is not sent to the server.'),
      h2('What is not sealed'),
      p('Who sent a message, which room it was in, the time, reactions, pins, and reply ids are visible to the server. Profile fields and server names are not inside the message seal. A reply preview of a sealed message is stored as “Encrypted message.”'),
      p('A bot or webhook post is written by that bot. It is not sealed the same way. The bot API is given an empty body for a sealed member message, so the bot cannot read the chat.'),
    ],
  ),
  'text/send': doc(
    'Send messages',
    'Type in the box and press Enter. Shift+Enter starts a new line.',
    [
      list([
        { lead: 'Reply.', text: 'Open the message menu and choose Reply. The composer shows who you are answering.' },
        { lead: 'Mention.', text: 'Type @ and pick a person or a role. @everyone and @here are there when the channel allows them.' },
        { lead: 'Sticker or emoji.', text: 'Open the picker. Custom emoji use :name: in the message.' },
        { lead: 'Voice message.', text: 'Hold the microphone in the composer to record one.' },
        { lead: 'Thread.', text: 'Create Thread on a message starts a side conversation in that channel.' },
      ]),
    ],
  ),
  'text/format': doc(
    'Markdown formatting',
    'A message is sent as you type it. Wrap text in markdown to style it. Mentions, links, emoji, GIFs, and stickers still work the same way.',
    [
      list([
        { lead: 'Bold.', text: '**text**' },
        { lead: 'Italic.', text: '*text* or _text_' },
        { lead: 'Underline.', text: '__text__' },
        { lead: 'Strikethrough.', text: '~~text~~' },
        { lead: 'Spoiler.', text: '||text|| hides it until someone clicks.' },
        { lead: 'Inline code.', text: 'Wrap a word in backticks.' },
        { lead: 'Code block.', text: 'Wrap several lines in three backticks. You can put a language name after the first three, like js.' },
        { lead: 'Quote.', text: 'Start the line with > and a space.' },
        { lead: 'List.', text: 'Start a line with - or 1. and a space. Shift+Enter makes the next item (2., 3., …). An empty item ends the list.' },
        { lead: 'Heading.', text: 'Start a line with #, ##, or ### and a space. Needs the Use Big Text permission in that channel.' },
        { lead: 'Link.', text: '[Visit Nebula](https://nebulaapp.space) shows Visit Nebula. A plain https address still becomes a link.' },
        { lead: 'Mention.', text: '@username, @everyone, @here, or @role.' },
        { lead: 'Emoji.', text: 'Pick one, or type :name: for a custom emoji the server has.' },
        { lead: 'New line.', text: 'Shift+Enter. Enter sends the message.' },
      ]),
    ],
  ),
  'text/edit': doc(
    'Edit and delete messages',
    'Open the message menu on your own message. Choose Edit Message or Delete Message.',
    [
      p('With the composer empty, the Up arrow edits your last message. Esc cancels an edit or a reply. Shift-click Delete removes the message without an extra confirm. You can delete your own messages from that menu.'),
      p('An edited message keeps an edited mark. Deleting removes it from the channel for everyone in the chat.'),
    ],
  ),
  'text/react': doc(
    'React to messages',
    'Open the message menu and choose Add Reaction, or use the quick emoji on a phone.',
    [
      p('Click a reaction under a message to add yours, or to take it off. Hover a reaction to see who used it. View Reactions lists everyone on each emoji.'),
    ],
  ),
  'text/pin': doc(
    'Pin messages',
    'Open the message menu and choose Pin Message. Pin Message again unpins it.',
    [
      p('The pin icon in the channel header opens Pinned messages. The same pin works in a text channel, a thread, a direct message, and a group.'),
    ],
  ),
  'text/links': doc(
    'Message and app links',
    'Copy Message Link on a message copies a link to that message.',
    [
      p('Someone who can see the channel can open the link and land on the message. An invite link, including a short nebulaapp.space link, offers to join that server.'),
      p('A bot can post a message in a channel it was added to. Those messages can include links and embeds. Building a bot is covered under Apps and Bots, and the Developers button has the bot API.'),
    ],
  ),
  'text/files': doc(
    'Share files and images',
    'Use the plus or the file button in the composer, or drop a file into the chat.',
    [
      p('You can rename the attachment, add a short description, and mark it as a spoiler before it sends. A spoiler stays hidden until someone chooses to look. Photos, videos, and other files all go through the same composer.'),
      list([
        { lead: 'Encryption.', text: 'The file is sealed on your device with AES-256-GCM using that chat’s room key before it is uploaded. The name and type are inside the seal. The server stores ciphertext. People in the chat decrypt it on their device.', id: 'text/encryption' },
      ]),
      p('Who can send you files in a direct message is a privacy setting. Friends can send media unless you choose Nobody. Blocked people cannot.'),
    ],
  ),
  'text/images': doc(
    'View and save images',
    'Click a picture in the chat to open it.',
    [
      p('The viewer decrypts the picture on your device, then shows it. Download saves that decrypted copy. Spoiler images stay covered until you reveal them. Profile pictures and banners open the same way when you click them. Those profile pictures are not sealed with a room key.'),
      list([
        { lead: 'Encryption.', text: 'Chat photos and videos are AES-256-GCM ciphertext until your device opens them with the room key. The server cannot display the picture.', id: 'text/encryption' },
        { lead: 'Storage.', text: 'On the desktop app, the viewer has Storage in the top right. That copies the picture or video into the vault on this computer. Saving does not ask for a password. Opening Storage in settings does.', id: 'storage' },
      ]),
    ],
  ),
  'text/gifs': doc(
    'Send GIFs',
    'Open the emoji picker and choose the GIF tab. Search, then click a GIF to send it.',
    [
      p('The star on a GIF saves it to Favorites in that picker. Search Favorites to use it again. GIF search needs the picker to be able to reach its source. If search is unavailable, the picker says so.'),
      p('The message that holds the GIF is sealed with AES-256-GCM like any other text, so the GIF’s address is ciphertext on the server. The GIF file itself is fetched from the GIF source when someone opens it.'),
    ],
  ),
  voice: doc(
    'Voice and video',
    'Voice channels, stages, and calls are live between the devices in them. Nebula does not record the call. Nebula cannot reach emergency services.',
    [],
  ),
  'voice/overview': doc(
    'Overview',
    'Click a voice channel to talk with the server. A stage is for speakers and an audience. A call is a direct message or a group.',
    [
      p('Nebula asks for the microphone when you join, unless you are joining a stage as the audience. Mute and deafen turn your sound off. They do not close the microphone until you leave. A green ring around a picture means that person is talking and is not muted.'),
      p('You can share your screen in a call. Watch Stream appears for everyone else.'),
    ],
  ),
  'voice/channels': doc(
    'Voice channels',
    'Click the voice channel in the sidebar. You join the room and the people already there show on the channel.',
    [
      p('Voice & Audio can start you muted. Keybinds can turn on push to talk, and the default mute and deafen shortcuts are Ctrl+Shift+M and Ctrl+Shift+D.'),
      h2('Stages'),
      p('On a stage, speakers can talk. The audience listens and joins without having to speak. A moderator starts the stage and can bring listeners up. Leave quietly hangs up without ending the stage for everyone.'),
    ],
  ),
  'voice/chat': doc(
    'Chat in a voice channel',
    'A voice channel has its own text chat under the call.',
    [
      p('Open the voice channel and the call screen shows above the chat. Hide call and Show call fold that screen. Hide chat and Show chat fold the messages. Neither one leaves the call. The call controls sit inside the chat box.'),
      p('The call screen shows only while you are looking at that voice channel. Joining it hides the chat so the call fills the window. Show chat brings the messages back. Other channels and direct messages keep their own chat.'),
      p('A direct message call keeps the chat open and shows the people in the call in a panel above the messages.'),
      list([
        { lead: 'Encryption.', text: 'Chat in a voice channel is sealed the same way as a text channel: AES-256-GCM with that channel’s room key.', id: 'text/encryption' },
      ]),
    ],
  ),
  'voice/calls': doc(
    'Direct message calls',
    'Open a direct message or a group and start a call. The other person gets a ring if your privacy and theirs allow it.',
    [
      p('Answer joins the call. The phone and video buttons on an open call join the same voice room. Who can call you is a privacy setting: everyone, people in your servers and friends, friends, or nobody. Friends can call unless you pick Nobody. Blocked people cannot.'),
      p('A call needs the recovery secret to be set up, because signalling for the call is sealed with AES-256-GCM using a key agreed over ECDH P-256 with the other person. If the recovery secret is missing, Nebula asks you to set a recovery code first. The voice and video themselves travel between the devices in the call. Nebula does not record the call.'),
    ],
  ),
  'voice/controls': doc(
    'Call controls',
    'The bar in the chat has mute, deafen, devices, screen share, and disconnect.',
    [
      list([
        { lead: 'Mute.', text: 'Stops your microphone from sending. The green speaking ring goes away.' },
        { lead: 'Deafen.', text: 'Mutes you and silences everyone else for you.' },
        { lead: 'Devices.', text: 'Pick the microphone and speakers. Noise suppression and echo cancellation are on that menu.' },
        { lead: 'Soundboard.', text: 'Plays a sound the server has added. An empty server says it has no sounds.' },
        { lead: 'Clip.', text: 'Saves the last 30 seconds of your microphone from this device. Alt+C starts a clip.' },
        { lead: 'Disconnect.', text: 'Leaves the call. On a stage, Leave quietly drops you without ending it for the room.' },
      ]),
    ],
  ),
  'voice/screen': doc(
    'Share your screen',
    'In a call, choose Share screen and pick the screen or window the browser or desktop app asks for.',
    [
      p('Share screen again, or Stop streaming, ends it. Other people see Watch Stream and can open it, fill the screen, or pop it out. Allow screen sharing if the browser asks. Screen share sends the picture. It does not turn on a camera of your face.'),
    ],
  ),
  messages: doc(
    'Direct messages',
    'Direct messages and group chats sit outside a server. They live under Messages on the left rail. They use the same seal as a text channel.',
    [
      list([
        { lead: 'Overview.', text: 'One person, or a group of friends. Same composer as a channel.', id: 'messages/overview' },
        { lead: 'Encryption.', text: 'Each conversation has its own room key. The server stores ciphertext. It cannot read the chat.', id: 'messages/encryption' },
        { lead: 'Groups.', text: 'Adding or removing someone wraps or rotates that key.', id: 'messages/groups' },
      ]),
    ],
  ),
  'messages/overview': doc(
    'Overview',
    'A direct message is one person. A group is several friends. Both use the same composer as a text channel.',
    [
      p('The Messages sidebar lists open conversations. Search DMs filters that list. Privacy decides who can message you, add you to a group, or call you.'),
      list([
        { lead: 'Encryption.', text: 'Direct messages and groups use the same AES-256-GCM room-key seal as a text channel. Photos and files in those chats are sealed too. The server stores ciphertext.', id: 'messages/encryption' },
      ]),
    ],
  ),
  'messages/encryption': doc(
    'How encryption works',
    'A direct message and a group are sealed the same way as a text channel. The body and the files are encrypted on your device. The server cannot read them.',
    [
      h2('The room key'),
      p('Each direct message and each group has its own 256-bit room key. Message text and file bytes are sealed with AES-256-GCM and that key. A random nonce is used every time. The sealed text is stored as NEB2 ciphertext.'),
      p('A photo, video, or other file in a DM is sealed the same way: the bytes, the name, and the type go into AES-256-GCM with that conversation’s key. The viewer decrypts them on your device. A GIF from the picker is a token inside the sealed message; the GIF file is fetched from the GIF source when someone opens it.'),
      p('In a one-to-one chat, the key is wrapped for you and for the other person. In a group, it is wrapped for every member. Wrapping uses ECDH on P-256 and AES-256-GCM. The server stores the wraps. It does not store the room key or anyone’s private key.'),
      h2('Your vault'),
      p('The same account vault used for servers holds DM and group keys. It is wrapped with your recovery code or passphrase (PBKDF2-SHA256, 150,000 rounds, then AES-256-GCM) so another device can open the same conversations after you enter that secret. The server never has the secret.'),
      h2('When membership changes'),
      p('If someone leaves a group, or is removed, the remaining members replace the room key. New messages use the new key. The person who left keeps the previous key, so they can still open history they already had. They cannot open messages sent after that. A one-to-one chat does not rotate that way unless the conversation is reset.'),
      h2('What is not sealed'),
      p('Who the conversation is with, the time of a message, reactions, and pins are visible to the server. A reply preview of a sealed message is stored as “Encrypted message.” Profile pictures are not sealed with the room key.'),
      p('Voice and video in a DM call travel between the devices. Signalling is sealed. Nebula does not record the call. Chat encryption for servers is under Text channels.'),
    ],
  ),
  'messages/start': doc(
    'Start a conversation',
    'Open a friend and choose Message, or click them in the friends list.',
    [
      p('You can also message someone from their profile. If their privacy blocks the message, it does not send. Friends can always message you. Blocked people cannot.'),
    ],
  ),
  'messages/groups': doc(
    'Group conversations',
    'In Messages, choose New group. Pick friends, name the group, and create it.',
    [
      p('A group has its own chat, call, and member list. Someone can add you only when your group privacy allows it. With Nobody, no one can put you in a group, including friends. You can still make your own.'),
      list([
        { lead: 'Encryption.', text: 'The group has its own room key. When someone is added, the key is wrapped for them. When someone leaves or is removed, the remaining members get a new key.', id: 'messages/encryption' },
      ]),
    ],
  ),
  'messages/manage': doc(
    'Manage conversations',
    'Right-click a conversation in the Messages list.',
    [
      list([
        { lead: 'Pin DM.', text: 'Keeps that conversation at the top. Unpin DM puts it back.' },
        { lead: 'Close.', text: 'Hides it from the list until a new message opens it again.' },
        { lead: 'Mute.', text: 'The bell on the chat mutes it for 15 minutes, 1 hour, 8 hours, 24 hours, or until you turn it back on.' },
      ]),
    ],
  ),
  'messages/pin': doc(
    'Pin messages',
    'Pin Message on a direct message or a group works the same way as in a channel.',
    [
      p('The pin icon in the header lists what is pinned in that conversation. Pinning a whole conversation is separate: that is Pin DM on the conversation in the sidebar.'),
    ],
  ),
  friends: doc(
    'Friends',
    'Friends are people you chose. Requests stay pending until someone accepts.',
    [],
  ),
  'friends/overview': doc(
    'Overview',
    'Open Friends on the left rail. The tabs are All friends, Online, Pending, Blocked, Suggested, and Find.',
    [
      p('Online counts people who are Online, Idle, or Do not disturb. Invisible and Offline are not counted. A custom status, when the account has one, replaces the last-seen line under the name.'),
    ],
  ),
  'friends/add': doc(
    'Add and remove friends',
    'Choose Add friend, or open Find and search a username. You can also add someone by a user id such as #1.',
    [
      p('They have to accept. Pending shows requests you sent and requests you received. Accept, ignore, or cancel them there. Remove friend is on their profile menu. Block is on that same menu and moves them to Blocked.'),
    ],
  ),
  'friends/groups': doc(
    'Friend groups',
    'Friends are listed in All, Online, Pending, Blocked, Suggested, and Find.',
    [
      p('Online is people who are Online, Idle, or Do not disturb. Suggested is people Nebula thinks you may know. Find searches by username. Search friends filters the list you are looking at. Group chats are separate from these tabs and live under Messages.'),
    ],
  ),
  notifications: doc(
    'Notifications',
    'Each channel can notify you for every message, only mentions, or nothing.',
    [
      h2('A channel'),
      p('Open the bell on a text channel. Choose Use server default, All messages, Only @mentions, or Nothing. You can also mute that chat for 15 minutes, 1 hour, 8 hours, 24 hours, or until you turn it back on. A direct message uses the same mute lengths.'),
      h2('A server'),
      p('The server menu has Notification settings and a mute for the whole server, from 15 minutes up to until you turn it back on.'),
      h2('Inbox'),
      p('The inbox icon collects mentions and friend requests. Sounds, in settings, chooses which events make a noise. Do not disturb is a status: @here skips you, and you still count as online.'),
      p('The desktop app can slide a card in from the corner with the person’s name and the message. That switch is in Settings, under Desktop app. Turn it off to use the Windows notification instead.'),
    ],
  ),
  apps: doc(
    'Apps and Bots',
    'A bot is an account a developer creates. It can post in servers where it was added. A bot does not get profile badges.',
    [
      p('Open Settings, then Developer, to create a bot, name it, and copy its token. The token is shown when you create or reset it. Treat it like a password.'),
      p('The Developers button on the Nebula home page, and Developer in settings, document the bot API. Member chat does not use slash commands. A bot message shows up in the channel like any other message, and it can include links and embeds.'),
    ],
  ),
  profile: doc(
    'Profile',
    'Your profile is what people see when they open you. The app theme and the profile theme are separate.',
    [],
  ),
  'profile/overview': doc(
    'Overview',
    'Open Settings, then Profile. Identity, Looks, About, and Privacy are the four parts. Save changes writes them.',
    [
      p('Picture changes apply when you pick the image. The preview on the right shows the profile as you edit it. Anyone can open nebulaapp.space/yourusername to send you a message or open Nebula in the browser.'),
    ],
  ),
  'profile/edit': doc(
    'Edit your profile',
    'Profile holds the name, the pictures, and the text people read.',
    [
      list([
        { lead: 'Identity.', text: 'Username, display name, and aliases. Aliases show on the profile. They are not extra usernames. You can add 10.' },
        { lead: 'Looks.', text: 'Avatar, banner, colors, and name style. Drag a banner to reposition it.' },
        { lead: 'About.', text: 'Pronouns, a longer about section, a profile song, and details such as birthday with the year and age, location, languages, website, occupation, and relationship.' },
        { lead: 'Badges.', text: 'Which badges show, which one sits next to your name, and a server tag.', id: 'profile/badges' },
      ]),
    ],
  ),
  'profile/style': doc(
    'Profile style and cosmetics',
    'Looks is where the profile gets its colors. Choose Solid, Gradient, Glow, or Rainbow, then pick the colors.',
    [
      p('The app Theme page changes the app around the profile. It does not replace these colors. A profile song can play when someone opens your profile if Play on open is on. Avatars and banners can be a still image or a GIF.'),
    ],
  ),
  'profile/status': doc(
    'Set your online status',
    'Open the account menu and choose a status.',
    [
      list([
        { lead: 'Online.', text: 'You show as online and are counted on the site and in the friends Online tab.' },
        { lead: 'Idle.', text: 'You show as idle. You still count as online. @here can still include you.' },
        { lead: 'Do not disturb.', text: 'You show as Do not disturb. You still count as online, and @here skips you.' },
        { lead: 'Invisible.', text: 'You show as offline. You are not counted as online.' },
      ]),
      p('The choice saves as soon as you pick it. A green, yellow, red, or gray dot follows that choice.'),
    ],
  ),
  'profile/custom-status': doc(
    'Set your custom status',
    'Friends see a custom status under your name when the account has one. Otherwise they see a last-seen line.',
    [
      p('The status you choose yourself is Online, Idle, Do not disturb, or Invisible, from the account menu. Last seen can be shown exactly, or hidden so people only see recently, within a week, or within a month. Sending, reading, or typing can still show you online for a short time.'),
    ],
  ),
  'profile/badges': doc(
    'Profile badges',
    'Nebula has three profile badges. A badge says something specific about the account. Badges are not for sale, and a bot does not get them.',
    [
      { type: 'badges' },
      h2('Nebula Staff'),
      p('The purple shield. It sits next to the name in chat when that account is showing it. Nebula Staff is on accounts that have the Admin, Manager, or Moderator role in the official Nebula server. The shield means Nebula has marked that account as staff. It can be removed if the account no longer qualifies.'),
      h2('Early Supporter'),
      p('The moon badge. An account created on or before 31 December 2026, UTC, is an Early Supporter. It stays on that account. You can hide it. You cannot give it to someone else apart from the account.'),
      h2('Developer'),
      p('The developer badge. It is on accounts that have the Developer role in the official Nebula server. It marks someone who builds on Nebula. It is a different badge from Nebula Staff.'),
      h2('Show or hide them'),
      p('Open Profile, then badges. Turn a badge on to show it on your profile. Pick one badge under Next to your name if you want that one beside your display name. Pick None to show no badge there. You can only show a badge the account actually has.'),
      p('A server tag is separate. It is the tag of a server you belong to, shown next to your name. It is not one of the three Nebula badges.'),
    ],
  ),
  'profile/email': doc(
    'Change your email',
    'Open Settings, then Account, and choose Edit on Email.',
    [
      p('Enter the new address and the account password. Reveal shows the current address. Hide covers it again. Nebula uses the email to sign in.'),
    ],
  ),
  'profile/verify-email': doc(
    'Verify your email',
    'When Nebula can send mail, creating an account sends a 6-digit code to the email you entered. Enter that code to finish.',
    [
      p('That code is the email check. If mail is not configured, the account opens without a code. Changing the address later is under Account, on Email, and it asks for your password.'),
    ],
  ),
  'profile/password': doc(
    'Change your password',
    'Open Settings, then Account, and choose Edit on Password.',
    [
      p('Enter the current password, the new password, and the new password again. The passphrase is separate. Edit Passphrase on the same page to replace it. A passkey is added in Security, and it asks for your password before it makes a code like XXXX-XXXX-XXXX-XXXX.'),
    ],
  ),
  'profile/passkeys': doc(
    'Passkeys',
    'If a passkey is already saved on the account, the login screen offers Sign in with a passkey. During an authenticator prompt, Use a passkey instead is there when a passkey is one of the methods.',
    [
      p('A passkey is tied to this site on a secure page. The usual login still asks for the recovery code or passphrase before the account opens. Keep that secret. Nebula will not ask you for it in a chat.'),
    ],
  ),
  'profile/switch-accounts': doc(
    'Switch accounts',
    'Settings, then Switch accounts, lists the accounts saved on this device. You can keep up to 7.',
    [
      p('Choosing another account asks for that account’s recovery code or passphrase. Add account on the login screen saves another one beside the current login. Sign out removes the current account from this device.'),
    ],
  ),
  'profile/delete': doc(
    'Delete your account',
    'Open Settings, then Account, and choose Delete on Delete account.',
    [
      p('Enter the account password. This deletes the profile, the messages, the direct messages, the files, and servers you alone own. Other people can no longer see them. The username is free again. It cannot be undone.'),
    ],
  ),
  settings: doc(
    'Settings',
    'Open Settings from the left rail, or click your picture at the bottom of the rail.',
    [
      list([
        { lead: 'Account.', text: 'Username, email, password, passphrase, signed-in sessions, and delete account.' },
        { lead: 'Profile.', text: 'Identity, looks, about, badges, and privacy.', id: 'profile' },
        { lead: 'Media.', text: 'How pictures and files are handled in the app. Chat photos and files are still sealed with the room key before upload.', id: 'text/encryption' },
        { lead: 'Theme.', text: 'App colors. Profile colors stay on the profile.' },
        { lead: 'Language.', text: 'The language of the app.' },
        { lead: 'Sounds.', text: 'Which events make a sound.' },
        { lead: 'Voice & Audio.', text: 'Microphone, speakers, and whether you join muted.' },
        { lead: 'Keybinds.', text: 'Shortcuts. Click one, then press the keys or mouse button. Esc cancels.' },
        { lead: 'Desktop app.', text: 'Shown in the desktop app.' },
        { lead: 'Storage.', text: 'On the desktop app only. A private vault on this computer for photos and videos you save.', id: 'storage' },
        { lead: 'Developer.', text: 'Bot accounts and the bot API.', id: 'apps' },
        { lead: 'Switch accounts.', text: 'The other logins saved on this device.', id: 'profile/switch-accounts' },
        { lead: 'Sign out.', text: 'Leaves this account on this device.' },
      ]),
    ],
  ),
  storage: doc(
    'Storage',
    'Storage is a private vault on this computer for photos, videos, and audio. It is only in the Windows desktop app, on a page in Settings.',
    [
      list([
        { lead: 'What it is.', text: 'A vault on this machine for files you save. They are not stored on Nebula’s servers.', id: 'storage/overview' },
        { lead: 'How to open it.', text: 'Settings, then Storage. It asks for the Storage password every time.', id: 'storage/open' },
        { lead: 'The password.', text: 'It is not your account password or recovery passphrase. Nebula cannot recover it.', id: 'storage/password' },
        { lead: 'Encryption.', text: 'AES-256-GCM on this computer. The Storage password wraps the vault key. Files are not sent to Nebula’s servers.', id: 'storage/encryption' },
        { lead: 'Saving files.', text: 'From a photo or video viewer, or Upload inside Storage. Saving from a viewer does not ask for a password.', id: 'storage/save' },
        { lead: 'Managing files.', text: 'View, rename, or delete after you unlock Storage.', id: 'storage/manage' },
      ]),
    ],
  ),
  'storage/overview': doc(
    'Overview',
    'Storage keeps copies of photos and videos on this computer. They are not uploaded to Nebula’s servers.',
    [
      p('Use it when you want a file from a chat, a profile, or your PC to stay on this machine. Each file is encrypted on disk with AES-256-GCM. Opening the Storage page in settings asks for a Storage password, which unwraps the vault key. Saving a file into Storage does not ask for that password.'),
      list([
        { lead: 'Where it lives.', text: 'Settings, then Storage. It is not on the left rail.' },
        { lead: 'Who can use it.', text: 'Only the Windows desktop app. The browser does not have Storage.' },
        { lead: 'What it holds.', text: 'Pictures, videos, and audio you save from a viewer or upload from this computer.' },
        { lead: 'How it is sealed.', text: 'A random 256-bit key encrypts the files. Your Storage password wraps that key. Nebula never has the password.', id: 'storage/encryption' },
      ]),
    ],
  ),
  'storage/open': doc(
    'Open Storage',
    'Install the Windows desktop app, sign in, then open Settings and choose Storage.',
    [
      p('On the home page, choose Download, save Nebula.exe, and run it. After the app is installed, Settings shows Storage under the desktop pages, next to Overlay and Desktop app.'),
      p('Every time you open that page, Nebula asks for the Storage password. Leave the page and it locks again. The files stay on this computer. They are not in the browser copy of Nebula.'),
    ],
  ),
  'storage/password': doc(
    'Storage password',
    'The first time you open Storage, you create a password that is only for this vault on this computer.',
    [
      p('Use at least 8 characters. Do not reuse your account password or your recovery passphrase. Type it twice to save it. Nebula cannot recover this password if you forget it.'),
      p('The password is not stored. Nebula keeps a salt and a hash so it can tell a wrong guess from the right one. The password is stretched with PBKDF2-SHA256 (210,000 rounds) and used to wrap the 256-bit vault key. That vault key is what actually encrypts the files.'),
      p('You enter that password every time you open Storage in settings. That loads the vault key into memory so you can view, rename, and delete files. Leave the page and the key is wiped from memory. The ciphertext stays on disk.'),
      p('Saving a photo or video from a viewer does not ask for this password. How that still stays encrypted is under How encryption works.'),
    ],
  ),
  'storage/encryption': doc(
    'How encryption works',
    'Storage encrypts files on this computer. Nebula’s servers never receive the photos, the videos, the vault key, or the Storage password.',
    [
      h2('What is encrypted'),
      p('Every saved file is sealed with AES-256-GCM. The list of files (names, sizes, dates) is sealed the same way. On disk you only have ciphertext. A unique random nonce is used for each seal, so two copies of the same picture do not look the same on disk.'),
      p('Files are written in 1 MB chunks. Each chunk is encrypted on its own. A file can be up to 80 MB.'),
      h2('The vault key'),
      p('When you create Storage, the app makes a random 256-bit vault key. That key encrypts and decrypts every file in the vault. It is not your password. Your password only wraps this key so the key can sit on disk without being readable.'),
      p('Wrapping uses PBKDF2-SHA256 with 210,000 iterations and a random salt, then AES-256-GCM. The Storage password itself is never written down. A separate hash of the password is kept so a wrong password is rejected before anything is decrypted.'),
      h2('Unlock and lock'),
      p('Opening Storage in settings asks for the password, unwraps the vault key, and keeps that key in memory while the page is open. That is the only time files can be listed, viewed, renamed, or deleted. Close Storage and the key is dropped from memory. The encrypted files stay where they are.'),
      h2('Saving without unlocking'),
      p('The Storage button on a photo or video does not ask for the password. If the vault is already unlocked, the file is encrypted with the vault key and stored. If the vault is locked, the file is encrypted first with a key Windows keeps for this app (DPAPI), in a holding area on this computer. The next time you unlock Storage, those files are moved into the vault and re-encrypted with the vault key, and the holding area is wiped.'),
      h2('Viewing'),
      p('View decrypts the file into a temporary copy in memory so the app can show it. Stop, or leaving Storage, shreds that copy. The sealed file on disk is not removed.'),
      h2('Delete'),
      p('Delete overwrites the ciphertext with random data, then removes the file. The name is taken out of the encrypted list. If you delete the last file, the vault key is replaced with a new random key so the old key cannot read anything that used to be there.'),
      h2('If you forget the password'),
      p('The files remain as ciphertext on this computer. Nobody at Nebula can unwrap them. There is no reset, no email code, and no recovery passphrase for Storage. A new Storage password cannot open the old vault.'),
    ],
  ),
  'storage/save': doc(
    'Save photos and videos',
    'You can drop a file into Storage from a picture or video viewer, or upload from this computer.',
    [
      h2('From a photo or video'),
      p('Open a picture or video. On the desktop app, Storage is in the top right of the viewer. Choose it. Nebula copies the file into the vault on this computer. It does not ask for the Storage password.'),
      h2('From this computer'),
      p('Open Settings, then Storage, unlock it, and choose Upload. Pick photos, videos, or audio from this PC. They are encrypted with the vault key as they are written.'),
      p('A saved file is listed by the date and time it was added, unless you give it a name. Generic names such as image are not used.'),
      p('If you save from a viewer while Storage is locked, the file is still encrypted on this computer and lands in the vault the next time you unlock Storage. That path is described under How encryption works.'),
    ],
  ),
  'storage/manage': doc(
    'View, rename, and delete',
    'Unlock Storage in settings to see the files on this computer.',
    [
      list([
        { lead: 'View.', text: 'Select a file and choose View. Pictures, videos, and audio open inside the app. Stop wipes the temporary copy. Leaving Storage does the same.' },
        { lead: 'Rename.', text: 'Select a file and choose Rename. The list shows your name instead of the date and time. Clear the name and it goes back to the date it was saved.' },
        { lead: 'Delete.', text: 'Select a file and choose Delete. The ciphertext is overwritten with random data, then removed. This cannot be undone.' },
      ]),
      p('Files in Storage stay on this device as ciphertext. They are not shared with a server, a friend, or another computer unless you send them yourself. How the vault is sealed is under How encryption works.'),
    ],
  ),
  'privacy-settings': doc(
    'Privacy',
    'Privacy changes who can reach you. It is on your profile, and blocking and reports are on a person’s menu.',
    [],
  ),
  'privacy-settings/overview': doc(
    'Overview',
    'Open Profile, then Privacy. Each control saves on its own.',
    [
      p('You can limit messages, group invites, calls, links, files, and stories. Last seen can be shown to everyone or hidden. Blocking is stronger than those settings: a blocked person cannot message you, call you, or send files and links.'),
      list([
        { lead: 'Encryption.', text: 'The body of a message and the bytes of a chat file are sealed on your device. Who you talk to, and when, is still visible to the server.', id: 'text/encryption' },
      ]),
      p('The legal Privacy Policy is a separate page at nebulaapp.space/privacy.'),
    ],
  ),
  'privacy-settings/contact': doc(
    'Manage contact privacy',
    'Profile, then Privacy, sets who can contact you.',
    [
      list([
        { lead: 'Last seen.', text: 'Everyone, or Nobody. People you hide it from see recently, within a week, or within a month. You see the same kind of time for them.' },
        { lead: 'Messages.', text: 'Everyone, people in your servers and friends, or friends. Friends can always message you. Blocked people never can.' },
        { lead: 'Group chats.', text: 'Everyone, friends of friends, friends, or nobody. Nobody blocks friends too. You can still make your own groups.' },
        { lead: 'Calls.', text: 'Everyone, people in your servers and friends, friends, or nobody. Friends can call unless you pick Nobody.' },
        { lead: 'Links and media.', text: 'Everyone, people in your servers and friends, friends, or nobody. Friends can send them unless you pick Nobody.' },
        { lead: 'Stories.', text: 'The same choices. Stories stay on your profile for 24 hours.' },
      ]),
    ],
  ),
  'privacy-settings/block': doc(
    'Block and unblock users',
    'Open someone’s profile menu and choose Block. Unblock is on that same menu, and on the Blocked tab in Friends.',
    [
      p('A blocked person cannot message you, add you to a group, call you, or send links and files. You can still see them in a server you both belong to. Unblock returns them to normal privacy.'),
    ],
  ),
  'privacy-settings/report-message': doc(
    'Report a message',
    'Open the message menu on someone else’s message and choose Report Message.',
    [
      p('Pick a reason: harassment, hate, sexual content, child safety, threats, self-harm, spam, something illegal, or something else. You can add a note. Send report goes to Nebula’s admins. They will not know it was you. The report includes the message.'),
    ],
  ),
  'privacy-settings/report-user': doc(
    'Report a user',
    'Open their profile menu and choose Report.',
    [
      p('It uses the same reasons as a message report. Only Nebula’s admins see it, and they will not know who sent it. Inside a server, moderators can also review message reports from that server’s settings.'),
    ],
  ),
  'privacy-settings/links': doc(
    'Open external links',
    'A link in a message, or a website on a profile, opens after you confirm it. Nebula asks: This link will make you leave Nebula.',
    [
      p('Yes opens it in a new tab. No stays in the app. Invite links for a Nebula server stay inside Nebula and join that server. Who can send you links is under Profile, then Privacy.'),
    ],
  ),
};

const ALIAS = {
  start: 'get-started',
  account: 'get-started/create-account',
  servers: 'communities',
  chat: 'text',
  badges: 'profile/badges',
  privacy: 'privacy-settings',
};

export function guideHref(id) {
  if (!id || id === 'home') return '/docs';
  return '/docs/' + id;
}

export function guideSection(id) {
  const group = GUIDE_NAV.find((row) => row.id === id || (row.items || []).some((item) => item.id === id));
  return group ? group.label : 'Docs';
}

export function guidePage(id) {
  const page = pages[id] || pages.home;
  return { ...page, id: pages[id] ? id : 'home' };
}

export function guideIdFromPath(pathname) {
  const parts = String(pathname || '').split('/').filter(Boolean);
  if (parts[0] !== 'docs') return '';
  const raw = parts.slice(1).join('/') || 'home';
  const id = ALIAS[raw] || raw;
  return pages[id] ? id : 'home';
}
