export const GUIDE_NAV = [
  {
    label: 'Start',
    items: [
      { id: 'home', label: 'Using Nebula' },
      { id: 'start', label: 'Get started' },
      { id: 'account', label: 'Your account' },
    ],
  },
  {
    label: 'Talk',
    items: [
      { id: 'servers', label: 'Servers' },
      { id: 'chat', label: 'Chat' },
      { id: 'voice', label: 'Voice' },
      { id: 'friends', label: 'Friends and messages' },
    ],
  },
  {
    label: 'You',
    items: [
      { id: 'profile', label: 'Your profile' },
      { id: 'badges', label: 'Badges' },
      { id: 'settings', label: 'Settings and privacy' },
    ],
  },
];

const pages = {
  home: {
    title: 'Using Nebula',
    lede: 'Join servers, chat in channels, and talk in voice. This guide covers what you do as a member, from the first install to your profile and badges.',
    blocks: [
      { type: 'h2', text: 'Start here' },
      { type: 'p', text: 'New to Nebula? Get started walks through installing the app, creating an account, and finding your way around.' },
      { type: 'links', items: [{ id: 'start', label: 'Get started' }] },
      { type: 'h2', text: 'What you can do' },
      {
        type: 'list',
        items: [
          { lead: 'Join servers.', text: 'Open a server, look through its channels, and talk with the people in it.', id: 'servers' },
          { lead: 'Chat.', text: 'Send messages, reply, react, and share files and GIFs.', id: 'chat' },
          { lead: 'Talk in voice.', text: 'Join a voice channel or a stage. Mute, deafen, and use push to talk.', id: 'voice' },
          { lead: 'Message directly.', text: 'Add friends, then talk one to one or in a group.', id: 'friends' },
          { lead: 'Make it yours.', text: 'Set your profile, theme, and the badges you want people to see.', id: 'profile' },
        ],
      },
    ],
  },
  start: {
    title: 'Get started',
    lede: 'Install Nebula, create an account, and sign in. You need a recovery code or a passphrase every time you open the account.',
    blocks: [
      { type: 'h2', text: 'Install' },
      { type: 'p', text: 'On the Nebula home page, choose Download. The desktop app is a Windows installer. You can also use Nebula in the browser and sign in there.' },
      { type: 'h2', text: 'Create an account' },
      { type: 'p', text: 'Choose Sign up. Enter an email you control, a username, and a password of at least 6 characters. Then pick how you will unlock the account: a passphrase of at least 8 characters, or a recovery code you save somewhere safe.' },
      { type: 'p', text: 'If this server can send email, Nebula sends a 6-digit code. Enter it to finish. If it cannot send email, the account opens right away. Creating an account means you agree to the Terms, the Community Guidelines, and the Privacy Policy.' },
      { type: 'h2', text: 'Sign in' },
      { type: 'p', text: 'Choose Login and enter your email or username and your password. Nebula still asks for the recovery code or passphrase before the account opens. If authenticator is on, enter the 6-digit code from the app. You can also sign in with a passkey when one is saved on the account.' },
      { type: 'p', text: 'You can keep up to 7 accounts on this device and switch between them from Account settings.' },
    ],
  },
  account: {
    title: 'Your account',
    lede: 'Your username, email, password, and recovery secret are what open Nebula. Nebula will not ask you for your password or recovery secret in a chat.',
    blocks: [
      { type: 'h2', text: 'What you set' },
      {
        type: 'list',
        items: [
          { lead: 'Username.', text: 'Letters, numbers, dots, and underscores, up to 32 characters. Other people can find you by it. A normal account cannot end in _bot.' },
          { lead: 'Display name.', text: 'The name shown in chat. It can be different from the username.' },
          { lead: 'Email.', text: 'Used to sign in and, when email is configured, to send your verification code.' },
          { lead: 'Recovery.', text: 'A passphrase or a recovery code. You enter it every time you sign in. Nebula does not store the secret itself.' },
        ],
      },
      { type: 'h2', text: 'If you get locked out' },
      { type: 'p', text: 'Email and password are not enough. Without the recovery code or passphrase, the account does not open. Keep that secret with you. If an account is banned or disabled, the sign-in screen lets you send an appeal to staff.' },
    ],
  },
  servers: {
    title: 'Servers',
    lede: 'A server is a community. It has text channels, voice channels, and the people you let in.',
    blocks: [
      { type: 'h2', text: 'Join one' },
      { type: 'p', text: 'Open an invite link, or a short link such as nebulaapp.space/your-server. If you are signed in, Nebula joins you. Some servers ask an owner to accept you first. If you are banned, the invite will not let you in.' },
      { type: 'h2', text: 'Find your way around' },
      { type: 'p', text: 'The left rail is your servers. The sidebar is that server’s channels. Text channels are for messages. Voice channels are for talking. A stage channel has speakers and an audience. Threads hang off a text channel when a conversation splits off.' },
      { type: 'p', text: 'Roles decide what you can do. A server can also have a tag. If you belong to a server with a tag, you can show that tag next to your name from your profile badges.' },
    ],
  },
  chat: {
    title: 'Chat',
    lede: 'Messages show up as soon as they are sent. Message text and files are encrypted on your device before they are uploaded.',
    blocks: [
      { type: 'h2', text: 'Send a message' },
      { type: 'p', text: 'Pick a text channel and type at the bottom. You can reply to a message, add a reaction, pin one, and attach a file or a GIF. Mentions use @name. @everyone and @here reach the people that channel allows.' },
      { type: 'p', text: 'A green ring around someone’s picture means they are talking in a voice channel, not that they typed.' },
      { type: 'h2', text: 'Who can read it' },
      { type: 'p', text: 'People in that chat can read the message after their app decrypts it. Nebula still holds the keys on the account so another device can open the same chats. Do not send something that must stay secret from Nebula.' },
    ],
  },
  voice: {
    title: 'Voice',
    lede: 'Join a voice channel to talk. A stage channel lets speakers talk while the audience listens.',
    blocks: [
      { type: 'h2', text: 'Join' },
      { type: 'p', text: 'Click a voice channel. Nebula asks for the microphone when you join, unless you are joining a stage as the audience. Mute and deafen turn the sound off. They do not close the microphone until you leave.' },
      { type: 'p', text: 'You can start muted, or use push to talk, from Voice & Audio and Keybinds in settings. While you are talking and not muted, a green ring shows around your picture.' },
      { type: 'h2', text: 'Stages' },
      { type: 'p', text: 'On a stage, speakers can talk. The audience listens. Audience members join without having to speak.' },
      { type: 'p', text: 'Calls are between the devices in the call. Nebula does not record them. Nebula cannot reach emergency services.' },
    ],
  },
  friends: {
    title: 'Friends and messages',
    lede: 'Friends are people you chose. Direct messages and group chats sit outside a server.',
    blocks: [
      { type: 'h2', text: 'Friends' },
      { type: 'p', text: 'Open Friends and add someone by their username, or by a user id such as #1. They have to accept. Pending requests stay in Pending until someone accepts, ignores, or cancels them. You can remove a friend or block someone from their profile or the friends list.' },
      { type: 'p', text: 'The Online list counts people who are online. Idle, Do not disturb, and Offline are not counted there. Idle and Do not disturb still show under Away, with their own status.' },
      { type: 'h2', text: 'Direct messages' },
      { type: 'p', text: 'Open a friend to message them, or start a group. Privacy settings decide who can message you, add you to a group, or call you: everyone, people you share a server with, friends, or nobody.' },
    ],
  },
  profile: {
    title: 'Your profile',
    lede: 'Your profile is what people see when they open you. The app theme and the profile theme are separate.',
    blocks: [
      { type: 'h2', text: 'What you can change' },
      {
        type: 'list',
        items: [
          { lead: 'Identity.', text: 'Username, display name, and aliases.' },
          { lead: 'Looks.', text: 'Avatar, banner, colors, name style, and a profile song from a file or a YouTube link.' },
          { lead: 'About.', text: 'A short bio, a longer about section, and pronouns.' },
          { lead: 'Badges.', text: 'Which badges show on your profile, which one sits next to your name, and a server tag.', id: 'badges' },
        ],
      },
      { type: 'p', text: 'Open your picture, then Profile, change what you want, and save. Picture changes apply when you pick the image.' },
    ],
  },
  badges: {
    title: 'Badges',
    lede: 'Nebula has three profile badges. A badge says something specific about the account. Badges are not for sale, and a bot does not get them.',
    blocks: [
      { type: 'badges' },
      { type: 'h2', text: 'Nebula Staff' },
      { type: 'p', text: 'The purple shield. It sits next to the name in chat when that account is showing it. Nebula Staff is on accounts that have the Admin, Manager, or Moderator role in the official Nebula server. The shield does not mean that person speaks for Nebula except where Nebula has said they are staff. It can be removed if the account no longer qualifies.' },
      { type: 'h2', text: 'Early Supporter' },
      { type: 'p', text: 'The moon badge. An account created on or before 31 December 2026, UTC, is an Early Supporter. It stays on that account. You can hide it, but you cannot give it to someone else apart from the account.' },
      { type: 'h2', text: 'Developer' },
      { type: 'p', text: 'The developer badge. It is on accounts that have the Developer role in the official Nebula server. It marks someone who builds on Nebula. It is not a staff badge.' },
      { type: 'h2', text: 'Show or hide them' },
      { type: 'p', text: 'Open Profile, then badges. Turn a badge on to show it on your profile. Pick one badge under “Next to your name” if you want that one beside your display name. Pick None to show no badge there. You can only show a badge the account actually has.' },
      { type: 'p', text: 'A server tag is separate. It is the tag of a server you belong to, shown next to your name. It is not one of the three Nebula badges.' },
    ],
  },
  settings: {
    title: 'Settings and privacy',
    lede: 'Settings change this app. Privacy changes who can reach you.',
    blocks: [
      { type: 'h2', text: 'Settings' },
      {
        type: 'list',
        items: [
          { lead: 'Theme.', text: 'App colors. Your profile colors stay on the profile.' },
          { lead: 'Language.', text: 'The language of the app.' },
          { lead: 'Sounds.', text: 'Which events make a sound.' },
          { lead: 'Voice & Audio.', text: 'Microphone, speakers, and whether you join muted.' },
          { lead: 'Keybinds.', text: 'Shortcuts, including push to talk.' },
          { lead: 'Media.', text: 'How pictures and files are handled.' },
          { lead: 'Developer.', text: 'Bot accounts and the bot API, if you are building a bot.' },
        ],
      },
      { type: 'h2', text: 'Privacy' },
      { type: 'p', text: 'On your profile, Privacy sets who can message you, add you to a group, call you, send you links, send you files, and see your stories. Each one can be everyone, people you share a server with, friends, or nobody.' },
      { type: 'p', text: 'Last seen can be shown exactly, or only as recently, within a week, or within a month. People you hide it from see the same kind of time you see for them. Sending, reading, or typing can still show you online for a short time.' },
      { type: 'p', text: 'Online on the site means a connected person whose status is Online. Idle, Do not disturb, and Offline are not counted. Invisible is the Offline status.' },
    ],
  },
};

export function guidePage(id) {
  const page = pages[id] || pages.home;
  return { ...page, id: pages[id] ? id : 'home' };
}

export function guideIdFromPath(pathname) {
  const parts = String(pathname || '').split('/').filter(Boolean);
  if (parts[0] !== 'docs') return '';
  const id = parts[1] || 'home';
  return pages[id] ? id : 'home';
}
