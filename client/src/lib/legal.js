export const LEGAL_PAGES = ['terms', 'privacy', 'guidelines'];

export function legalPageFromPath(pathname) {
  const part = String(pathname || '').replace(/\/+$/, '').split('/').filter(Boolean).pop() || '';
  return LEGAL_PAGES.includes(part) ? part : '';
}

const updated = '21 December 2026';

export const legalPages = {
  terms: {
    title: 'Terms of Service',
    updated,
    sections: [
      {
        paragraphs: [
          'These Terms of Service are a binding agreement between you and Nebula. By creating an account, signing in, or otherwise using Nebula, you accept them. If you do not agree, do not use Nebula.',
          'If you live in the United States, section 17 contains a binding arbitration agreement and a class-action waiver. It changes how disputes are resolved. You can opt out within 30 days, as section 17.5 describes.',
        ],
      },
      {
        heading: '1. About these Terms',
        paragraphs: [
          'These Terms and the Community Guidelines are the whole agreement between you and Nebula. If they conflict, these Terms win.',
          '“Nebula” or the “Service” means the Nebula app, the site you use to open it, voice and screen sharing, the bot API, and the other features offered through them. “Content” means anything you post, upload, send, or share, including messages, images, video, files, emoji, stickers, voice, profile details, and server names.',
          'Nothing in these Terms takes away a right the law gives you that a contract cannot waive.',
        ],
      },
      {
        heading: '2. How to reach Nebula',
        paragraphs: [
          'Nebula does not publish a personal name or a street address. Notices, reports, and appeals go to nebulasmtp@gmail.com. That mailbox is hosted by Google. Nebula communicates in English.',
        ],
      },
      {
        heading: '3. Government and law enforcement',
        paragraphs: [
          'Nebula does not work with any government. Nebula is not a government service, is not affiliated with any government, and does not act for one.',
          'Nebula does not accept requests from a government, a police force, an intelligence agency, or any law-enforcement body. That includes the FBI and any similar agency, in any country. Nebula also does not accept a request from someone acting for them.',
          'If a government, the FBI, or any similar body contacts Nebula, that contact will be ignored. Nebula will not reply, will not hand over account data, messages, or other records, and will not help with an investigation, a demand, a subpoena, a warrant, or any other government request.',
        ],
      },
      {
        heading: '4. Who can use Nebula',
        paragraphs: [
          'You must be at least 13 years old. If the law where you live sets a higher age to use a service like Nebula on your own, you must meet that age or have permission from a parent or legal guardian. Nebula does not ask for a date of birth. Nebula may ask you to confirm your age, and may limit or close an account until you do.',
          'If you are under 18, or under the age of majority where you live, you confirm that a parent or guardian has read these Terms and allows you to use Nebula. They are responsible for what you do on Nebula.',
          'You may not use Nebula if you have been banned, if the law bars you from receiving the service, or if you live in a place under comprehensive EU, UN, UK, or US sanctions, or you are on a government list of restricted parties.',
          'If Nebula learns that a child under 13 has an account, the account will be closed. A parent can write to nebulasmtp@gmail.com.',
        ],
      },
      {
        heading: '5. Your account',
        paragraphs: [
          'Give accurate information, use an email address you control, and keep your password, recovery code or passphrase, login sessions, and authenticator or passkey private. Nebula will not ask you for your password or recovery secret.',
          'You are responsible for what happens through your account, unless it happened because Nebula failed. Email nebulasmtp@gmail.com if you think someone else got in.',
          'You may have more than one account, but not to evade a ban, timeout, or limit, to fake activity, or to impersonate someone.',
          'You may sell or give away an account you own and control. The buyer must be allowed to use Nebula under these Terms, including the age rule. The sale is between you and the buyer. Nebula does not escrow it, insure it, or undo it. There is no transfer button: the seller gives the buyer the email, password, and recovery code or passphrase, and the buyer then controls the account, including the servers, messages, and badges on it.',
          'A staff or Developer badge can be removed after a sale if the buyer is not staff. Early Supporter stays on the account.',
          'You may not sell, buy, or trade an account you do not own, a stolen account, or an account in order to get around a ban, timeout, or investigation. Taking payment and not handing over the account is fraud.',
          'Until the buyer can sign in, the seller is responsible for the account. After the buyer can sign in, the buyer is responsible for it.',
          'Delete account, in Settings, removes the account immediately after you enter the password. Nebula deletes the profile, email, password, recovery vault, sessions, friends, memberships, direct messages, messages you sent, files you uploaded, and servers you alone own. The username can be registered again immediately. Other people can no longer open the profile or those messages. Hand a shared server to someone else first if you want that server to stay.',
          'A staff deletion marks an account deleted and can be restored. That is a different action from Delete account. While an account is locked for an investigation, email nebulasmtp@gmail.com.',
          'New accounts may be limited while spam and ban evasion are slowed down. The app shows the limit when one applies.',
          'Badges such as Early Supporter, Nebula staff, and Developer say something specific about an account. They are not for sale on their own and are not transferable apart from the account they sit on. Nebula may remove a badge if it was granted by mistake or the account no longer qualifies. A staff or developer badge does not mean that person speaks for Nebula, except where Nebula has said they are staff.',
        ],
      },
      {
        heading: '6. Your Content',
        paragraphs: [
          '6.1 You own it. You keep the rights you already have in Content you post. Nebula does not claim ownership of it.',
          '6.2 The license you give Nebula. So Nebula can run, you give a worldwide, non-exclusive, royalty-free license to host, store, copy, transmit, cache, and display your Content, and to adapt it only for technical reasons, such as storing an encrypted file. That license is only to operate, secure, provide, and enforce the rules of Nebula, and to show Content to the people you share it with. It may be passed only to a provider that helps run the Service, and only for that purpose.',
          'The license ends when the Content is deleted, except for copies kept to handle a report or dispute, or to protect someone’s safety; Content someone else already copied, quoted, forwarded, or replied to; and backups described in the Privacy Policy.',
          '6.3 Your promises. You promise that you have the rights needed to post your Content and to give this license, and that your Content and your use of Nebula follow these Terms and the law.',
          '6.4 Encryption, and what it does not hide. Message text and files you send in chat are encrypted on your device before they are uploaded. The server stores that ciphertext and the public keys used to wrap a room key for each member. It does not receive the private keys, and it does not keep a key that can open those messages. A recovery vault is stored wrapped with a secret only you know, so another device can open the same chats after you enter that secret. When someone leaves a server or group, or is kicked or banned, the remaining members replace the room key. The person who left keeps the previous key, so they can still open history they already had, and they cannot open messages sent after that. An invite link copied on a device that has the key can carry that key in the link fragment. The fragment is not sent to the server. Profile fields, server names, who messaged whom, and when, are not inside the message seal. Messages posted by a bot or a webhook are written by that bot and are not sealed the same way.',
          'Voice and screen sharing travel between the devices in the call. Nebula does not record calls. Who is in a voice channel is visible to the server. Someone in the call can still hear, see, or capture what you share.',
          '6.5 Nebula does not review Content before it is posted, and does not run a general automated scan of images or messages. Content is the responsibility of the person who posted it. Nebula is not responsible for Content posted by others, and the views in it are not Nebula’s. In the United States Nebula relies on 47 U.S.C. § 230, including the right to remove or restrict Content in good faith.',
          '6.6 Feedback. If you send ideas or bug reports, Nebula may use them without owing you anything.',
        ],
      },
      {
        heading: '7. What you must not do',
        paragraphs: [
          'Follow the Community Guidelines and the law. You must not use Nebula to post, share, promote, or do any of the following:',
        ],
        list: [
          'Anything illegal where you live or where the server runs, or that helps someone else break the law.',
          'Child sexual abuse material, Content that sexualizes minors, grooming, or sexual contact with anyone under 18. Nebula will remove it, ban the accounts involved, and report it where the law requires that.',
          'Intimate images of anyone shared without their consent, including edited or AI-generated ones.',
          'Harassment, bullying, threats, stalking, hate, or attacks based on race, ethnicity, religion, nationality, gender, sexuality, disability, or similar traits.',
          'Promoting violence, terrorism, or violent extremism, or encouraging suicide, self-harm, or eating disorders.',
          'Sharing someone’s private information without permission, such as a home address, phone number, or private photos.',
          'Impersonating a person, a server, a bot, or Nebula staff.',
          'Scams, phishing, fake giveaways, or selling access to an account you do not own.',
          'Spam, mass messages, mass friend requests or invites, or fake activity.',
          'Malware or other harmful files.',
          'Selling or arranging illegal or regulated goods or services, including drugs, weapons, or stolen accounts.',
          'Infringing someone’s copyright, trademark, privacy, or other rights.',
          'Automating a normal user account. Bots must use a bot account and the official bot API, and only where the server allows it.',
          'Scraping or bulk-collecting Content or user data, including to train an AI model, except through the bot API within section 9.',
          'Getting into accounts, servers, or data you are not allowed to see, or going around a ban, timeout, or other limit.',
          'Overloading or disrupting the Service.',
          'Reverse engineering the software except where the law expressly allows it.',
          'Filing a report you know is false.',
        ],
      },
      {
        paragraphs: [
          'If someone shared an intimate image of you without consent, or threatens to, email nebulasmtp@gmail.com with where it is and a statement that it shows you or someone you may act for. You do not need an account. Nebula will remove what it can find and act against the accounts that shared it.',
        ],
      },
      {
        heading: '8. Servers, owners, and moderators',
        paragraphs: [
          'Server owners may set extra rules, as long as those rules do not conflict with these Terms. Owners and the people they make moderators should enforce these Terms on their servers.',
          'Moderators can remove messages and kick, time out, or ban people in their own servers. They are ordinary users. They are not Nebula staff and cannot speak for Nebula. Nebula may act on any server, channel, message, or account, including where the owner did nothing.',
          'If an owner’s account is removed, Nebula may transfer, lock, or delete the server. Nebula may remove, lock, hide, or delete a server or channel that breaks these Terms or the law, without advance notice where safety or the law requires that.',
        ],
      },
      {
        heading: '9. Bots',
        paragraphs: [
          'Do not automate a normal user account. A bot uses a bot account created in Developer settings and the official bot API.',
          'If you run a bot, keep the token secret. You are responsible for what the bot does. If a token leaks, reset it. Use data the bot receives only for that bot’s features on the server that added it. Do not sell that data or pool it across servers. Do not make the bot look official.',
          'Nebula may limit, suspend, or remove a bot or a token at any time to protect users or the Service. Sealed messages are stored as ciphertext. The bot API does not decrypt them.',
        ],
      },
      {
        heading: '10. Money',
        paragraphs: [
          'Nebula does not sell subscriptions, virtual currency, or placements, and does not take card payments. A Premium flag, if you see one, is granted by staff. It is not a paid product, it has no cash value, and it can be removed. If Nebula ever charges money, the price and the terms will be shown before you pay, and these Terms will be updated first.',
        ],
      },
      {
        heading: '11. Nebula’s intellectual property',
        paragraphs: [
          'The Nebula name, logo, software, and material Nebula creates belong to Nebula or its licensors. You get a personal, revocable, non-exclusive, non-transferable license to use the Service as these Terms allow. You may not use the name or logo to suggest that Nebula endorses you without written permission.',
          'Do not scrape Nebula or use it to train an AI model without written permission, except through the bot API as section 9 allows, or where the law gives a right that cannot be reserved. This includes a reservation of text-and-data-mining rights under Article 4(3) of EU Directive 2019/790, where that law applies.',
        ],
      },
      {
        heading: '12. Reports and copyright',
        paragraphs: [
          'Anyone can report a user from the app. A report stores the reason, a short note, a message id if you included one, who was reported, who reported, and the time. It does not include the decrypted message. It goes to Nebula staff. You can also email nebulasmtp@gmail.com.',
          'If you believe Content infringes your copyright, email nebulasmtp@gmail.com with the subject “Copyright notice.” Include your signature, the work you own, where the material is on Nebula, your contact details, a good-faith statement that the use is not authorized, and a statement that the notice is accurate and that you are the owner or allowed to act for the owner. Nebula has not registered a separate DMCA agent. Notices go to that email. A knowingly false notice can make you liable for damages.',
          'If your Content was removed and you believe that was a mistake, you may send a counter-notice to the same address with your signature, what was removed, a good-faith statement that it was a mistake, and your contact details.',
          'Nebula may close accounts or servers that repeatedly infringe copyright.',
        ],
      },
      {
        heading: '13. Enforcement and appeals',
        paragraphs: [
          'If Nebula reasonably believes Content or conduct breaks these Terms or the law, or puts someone at risk, Nebula may remove Content, restrict features, warn you, time you out, or suspend or ban an account, server, or bot.',
          'Where Nebula can, and where it is lawful, Nebula will tell you what it did and how to appeal. Notice may be skipped where it would be illegal, would put someone at risk, or would help someone evade a ban.',
          'Appeal by emailing nebulasmtp@gmail.com with your username and the decision. A person will look at it. If you are in the EU, you may also use a dispute body or a court where the law allows. Nothing here limits a complaint to a regulator.',
          'Nebula does not take government or law-enforcement requests. Section 3 says how those contacts are handled.',
        ],
      },
      {
        heading: '14. Voice and screen sharing',
        paragraphs: [
          'Calls use a direct device-to-device connection. Setup uses Google’s public STUN servers so the devices can find each other. Nebula does not record the call. The server can see who joined a voice channel. People in the call can still capture what they hear or see. Do not record someone else where the law requires their consent. Nebula is not a telephone and cannot reach emergency services.',
        ],
      },
      {
        heading: '15. Other people’s services',
        paragraphs: [
          'Nebula links to or fetches from services it does not run. Nebula is not responsible for their content or their policies. The GIF picker, when it is available, is provided by KLIPY. Profile songs can be fetched from YouTube. The app loads fonts from Google. The Privacy Policy explains what each of those receives.',
        ],
      },
      {
        heading: '16. Changes',
        paragraphs: [
          'Nebula may add, change, or remove features, or stop offering the Service. If Nebula shuts down, it will try to give notice.',
          'These Terms may be updated. If a change materially affects you, Nebula will tell you in the app or by email at least 30 days before it takes effect, unless the law, security, fraud, or user safety requires something sooner. If you do not agree, stop using Nebula before the change takes effect. If you keep using Nebula after that, the new Terms apply.',
        ],
      },
      {
        heading: '17. Disputes, arbitration, and class-action waiver (United States)',
        paragraphs: [
          '17.1 Talk to Nebula first. Before a claim, email nebulasmtp@gmail.com with your name, username, what happened, and what you want. Nebula will try in good faith to resolve it for 60 days. This step is required before arbitration or court, except for a qualifying small claim.',
          '17.2 Arbitration. If you live in the United States, you and Nebula agree that a dispute arising out of these Terms or Nebula will be resolved by binding individual arbitration, except that either side may bring an individual claim in small claims court if it qualifies, or ask a court to stop infringement of intellectual property or unauthorized access. The Federal Arbitration Act governs this section. The arbitration will be administered by the American Arbitration Association under its Consumer Arbitration Rules, before one arbitrator, by video, phone, or writing.',
          '17.3 Class actions and juries. You and Nebula may bring claims only as individuals, not as a class, collective, or representative action. You and Nebula waive a jury trial. If a court finds this waiver unenforceable for a particular claim, that claim goes to court, not to arbitration.',
          '17.4 Time limit. To the extent the law allows, a claim must be brought within one year after it arose, or it is barred.',
          '17.5 Opt out. You may opt out of this arbitration agreement by emailing nebulasmtp@gmail.com with the subject “Arbitration opt-out,” your name, and your username, within 30 days after you first accept these Terms. Opting out does not change the rest of these Terms.',
          '17.6 If arbitration does not apply. You may bring the dispute in the courts where you live.',
        ],
      },
      {
        heading: '18. Governing law',
        paragraphs: [
          'These Terms do not name a home state. United States federal law applies where it must, including the Federal Arbitration Act for section 17. The mandatory consumer laws of the country where you live still apply to you. The UN Convention on Contracts for the International Sale of Goods does not apply.',
          'If you are a consumer in the EU, the EEA, the UK, or Switzerland, you keep the mandatory protections of the country where you live, and you may sue in the courts of that country.',
        ],
      },
      {
        heading: '19. Disclaimers and liability',
        paragraphs: [
          'To the extent permitted by law, Nebula is provided “as is” and “as available,” without warranties of merchantability, fitness for a particular purpose, title, or non-infringement. Nebula does not promise that it will be uninterrupted, secure, or error-free, or that Content will remain available. Keep your own copies of anything important.',
          'To the extent permitted by law, Nebula is not liable for indirect, incidental, special, consequential, or punitive damages, or for lost profits, data, or goodwill, and Nebula’s total liability for claims arising out of the Service or these Terms is limited to the greater of the amount you paid Nebula in the 12 months before the claim, or 100 US dollars. If you have not paid, that cap is 100 US dollars.',
          'Nothing in these Terms limits liability for death or personal injury caused by negligence, for fraud, or for any liability the law does not allow to be limited.',
          'If you are a consumer in the EU, the EEA, the UK, or Switzerland, Nebula is responsible for foreseeable loss caused by breaking these Terms or failing to use reasonable care, as the law of your country provides. Nebula is for personal use. Nebula is not responsible to you for business losses.',
          'To the extent permitted by law, you will indemnify Nebula against third-party claims arising from your Content, your bot, or your breach of these Terms. This does not apply to a consumer where the law of their country forbids it.',
        ],
      },
      {
        heading: '20. Other terms',
        paragraphs: [
          'If part of these Terms is invalid, the rest stays in force. If Nebula does not enforce a right, that is not a waiver. You may not transfer these Terms. Nebula may transfer the Service if your rights are not reduced, and will tell you by email. Nebula is not liable for delays caused by events outside its reasonable control. You agree to receive notices by email. These Terms are in English. If a translation conflicts with the English text, the English text wins unless the law where you live says otherwise.',
        ],
      },
      {
        heading: '21. Contact',
        paragraphs: ['nebulasmtp@gmail.com. Nebula does not publish a postal address.'],
      },
    ],
  },
  guidelines: {
    title: 'Community Guidelines',
    updated,
    sections: [
      {
        paragraphs: [
          'These rules apply everywhere on Nebula: servers, direct messages, group chats, profiles, emoji, and voice. They sit under the Terms of Service. Breaking them can get Content removed and accounts or servers suspended or banned.',
        ],
      },
      {
        heading: 'Do not',
        list: [
          'Share anything sexual involving anyone under 18. Accounts are removed, and Nebula reports it where the law requires that.',
          'Post porn or other sexual Content, or run a server or channel for it.',
          'Harass, bully, threaten, or stalk people, or tell others to.',
          'Keep flirting after someone has told you to stop.',
          'Attack people for their race, ethnicity, religion, nationality, gender, sexuality, disability, or a similar trait.',
          'Share someone’s private information without permission.',
          'Promote violence, terrorism, or violent extremism, or glorify a real-world attack.',
          'Encourage self-harm or suicide. If you are in crisis, contact a local emergency number or a crisis line.',
          'Scam or phish, spread malware, or try to take passwords or money. Selling an account you own is allowed. Selling a stolen account, or taking payment and not handing the account over, is not.',
          'Spam, raid, or use fake accounts to get around a ban.',
          'Pretend to be someone else, including Nebula staff.',
          'Sell or promote illegal goods, such as drugs or weapons.',
          'Post Content you do not have the rights to.',
          'Use Nebula as a place to dump backups or piles of files.',
          'Run a self-bot or a script on a normal user account.',
        ],
      },
      {
        heading: 'Minors',
        paragraphs: [
          'There is no place on Nebula for grooming or sexual exploitation of anyone under 18. An adult may not pursue a romantic or sexual relationship with a minor here, whatever the local age of consent. That includes flirting, sexual talk, and asking for intimate images. Moving that conversation to another app does not make it allowed. A minor’s safety comes before a claim of consent.',
        ],
      },
      {
        heading: 'Server owners',
        paragraphs: [
          'You run your server. Remove Content that breaks these rules. A server built to break them can be removed.',
        ],
      },
      {
        heading: 'Reports',
        paragraphs: [
          'Use Report on the message or profile. It goes to Nebula staff. You can also block someone. If you have no account, email nebulasmtp@gmail.com with where it is and what is wrong. Nebula does not automatically scan pictures. A person reviews reports.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated,
    sections: [
      {
        paragraphs: [
          'This policy says what Nebula collects, why, who else touches it, and what you can ask. It is written from the current app. Nebula does not sell your data and does not build advertising profiles. Nebula does not publish a personal name or a street address.',
        ],
      },
      {
        heading: 'Who is responsible',
        paragraphs: [
          'Nebula is the controller of the data described here. The published contact is nebulasmtp@gmail.com. Google hosts that inbox, so Google processes mail sent there.',
          'If you are in the EU or the UK, the GDPR or the UK GDPR applies to you. You can complain to the data protection authority where you live.',
        ],
      },
      {
        heading: 'Two different kinds of encryption',
        paragraphs: [
          'Chat encryption. The text of a message, and the bytes of a file you send in chat, are encrypted in the app with AES-GCM before upload. Each member gets a wrapped copy of the room key. The server stores the ciphertext and those wraps. It does not store the room key or your private key, so it cannot read the message. The bot API is given an empty body for a sealed message.',
          'Keys stay on your devices. Private keys are kept in the browser. A second device opens the same chats from a vault that is wrapped with your recovery secret before it is uploaded. The server stores that wrapped vault, a salt, and a check value. It does not store the recovery secret. Public keys are published so other people can wrap a room key for you.',
          'Disk encryption. Account, friend, and direct-message thread files are encrypted at rest with AES-256-GCM. Set DATA_KEY in the environment so that key is not left in a file beside the server. Message files are stored as the ciphertext clients already sent. The server key cannot open them.',
          'Profile text, usernames, server names, membership, and who sent a message in which room, and when, are readable by the server.',
        ],
      },
      {
        heading: 'What Nebula collects',
        list: [
          'Account. Username, display name, and a password hash. New passwords are stored with scrypt. After you create the account, the email address is encrypted on your device with your vault key. The server stores that ciphertext and a salted hash of the email so you can still sign in with it. The running server cannot read the address. Gmail sees the address when a sign-up code is sent.',
          'Sign-up code. If email is configured, a 6-digit code is kept with the pending signup for 15 minutes. The message is sent through Gmail.',
          'Recovery. A wrapped vault, salt, and check value, plus whether you use a code or a passphrase. Not the secret itself.',
          'Security. Authenticator secret while two-factor is on, passkey public keys, and login sessions. Session tokens are stored sealed.',
          'Profile. Avatar, banner, bio, about text, pronouns, colors, name style, status, gallery, stories, and an optional profile song. A song can be a file you upload or a YouTube link the server fetches audio for.',
          'Chat metadata. Room, author, time, reactions, pins, and reply ids. The message body and chat-file bytes are ciphertext. A reply preview of a sealed message is stored as “Encrypted message.” Poll questions are not accepted from user accounts.',
          'People. Friends, requests, blocks, and servers you belong to, including roles.',
          'Reports. Reason, a note of up to 500 characters, a message id, who was reported, who reported, and the time. A report does not include the decrypted message. The list is capped.',
          'Bots. Name, owner, token, and the servers it is in.',
          'Voice. Who is in a voice channel. Not a recording.',
          'Premium. A yes-or-no flag if staff granted it. No card number.',
          'On your device. The browser keeps the login token, vault material, private chat keys, read state, muted channels, and similar settings in local storage.',
        ],
      },
      {
        paragraphs: [
          'Nebula does not ask for a date of birth. Nebula does not store your IP address in the account record. The machine or proxy in front of Nebula may still log connection addresses in its own logs.',
        ],
      },
      {
        heading: 'Why Nebula uses it',
        paragraphs: [
          'To run the account, chats, calls, and email codes, and to enforce the rules and handle reports. Where the GDPR applies, that is the contract with you and, for safety and reports, legitimate interests or a legal duty. There is no advertising profile and no sale of personal data.',
        ],
      },
      {
        heading: 'Who can see it',
        paragraphs: [
          'Other users can see your username, profile, badges, and the messages in chats they belong to, after their app decrypts those messages. Server moderators can remove messages and ban people in their server. They do not get a tool that decrypts a chat they are not part of. When someone leaves, is kicked, or is banned, the remaining members get a new room key. The person who left keeps the old key, so they can still open history they already had, and they cannot open messages sent after that. The server stores ciphertext, public keys, and wrapped room keys. It does not store the room key.',
        ],
      },
      {
        heading: 'Who else processes data',
        list: [
          'Google Gmail sends the signup code, if a Gmail account is configured, and hosts nebulasmtp@gmail.com.',
          'Google Fonts. The app loads typefaces from fonts.googleapis.com, so Google receives the IP address of the device that opens Nebula.',
          'Google STUN (stun.l.google.com and stun1.l.google.com) during voice and screen sharing. Google can see the IP addresses in that lookup. Nebula does not send call audio to Google.',
          'KLIPY, if you search for a GIF. The search text goes to KLIPY.',
          'YouTube, if a profile song is taken from YouTube. The server requests that video’s audio.',
          'Cloudflare R2, only if R2 credentials are set. The message database can be stored there as the same at-rest encrypted blob. If R2 is not configured, that copy is not made.',
          'A host or tunnel in front of the server, if one is used, sees connection data such as IP addresses.',
        ],
      },
      {
        paragraphs: ['Nebula does not use a payment processor or an image-classification API.'],
      },
      {
        heading: 'How long Nebula keeps it',
        paragraphs: [
          'Delete account, in Settings, removes the account at once. Nebula deletes the profile, messages, direct messages, uploaded files, and servers that account alone owns, and it does not keep a copy for a waiting period. Other people can no longer open that profile or those messages. The username can be registered again immediately. Sign-up codes expire after 15 minutes. A staff deletion marks the account deleted and can be restored. A staff purge removes the record.',
        ],
      },
      {
        heading: 'Your rights',
        paragraphs: [
          'Where the law gives you the right, you may ask to access, correct, delete, or export your data, or to object to a use. Email nebulasmtp@gmail.com from the address on the account. Where the GDPR requires it, Nebula will answer within one month.',
          'You may complain to the data protection authority where you live.',
        ],
      },
      {
        heading: 'Government and law enforcement',
        paragraphs: [
          'Nebula does not work with any government, police force, intelligence agency, or law-enforcement body, including the FBI. Nebula does not accept government requests. If a government, the FBI, or any similar body contacts Nebula, that contact will be ignored. Nebula will not reply and will not hand over account data, messages, or other records. The Terms of Service say the same thing.',
        ],
      },
      {
        heading: 'Children',
        paragraphs: [
          'Nebula is not for children under 13. If you believe a child under 13 has an account, email nebulasmtp@gmail.com and Nebula will close it.',
        ],
      },
      {
        heading: 'Security',
        paragraphs: [
          'The connection to the server should be HTTPS. Passwords are hashed. Chat bodies are encrypted as this policy describes. If a breach creates a serious risk, Nebula will tell affected people and the authorities when the law requires that.',
        ],
      },
      {
        heading: 'Changes',
        paragraphs: [
          'If this policy changes in a way that matters, Nebula will tell you in the app or by email at least 30 days before it takes effect, unless the law or an urgent safety problem requires sooner notice.',
        ],
      },
    ],
  },
};
