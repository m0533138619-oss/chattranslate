// ChatTranslate — שפות וטקסטים של הממשק
window.LANGS = [
  ["he","עברית"],["en","English"],["ar","العربية"],["ru","Русский"],["th","ไทย"],["zh","中文"],["hi","हिन्दी"],
  ["es","Español"],["fr","Français"],["de","Deutsch"],["it","Italiano"],["pt","Português"],["uk","Українська"],
  ["yi","ייִדיש"],["am","አማርኛ"],["ti","ትግርኛ"],["tr","Türkçe"],["fa","فارسی"],["ur","اردو"],["bn","বাংলা"],
  ["ja","日本語"],["ko","한국어"],["vi","Tiếng Việt"],["id","Bahasa Indonesia"],["ms","Bahasa Melayu"],["tl","Filipino"],
  ["ne","नेपाली"],["si","සිංහල"],["ta","தமிழ்"],["te","తెలుగు"],["mr","मराठी"],["gu","ગુજરાતી"],["pa","ਪੰਜਾਬੀ"],
  ["my","မြန်မာ"],["km","ខ្មែរ"],["lo","ລາວ"],["mn","Монгол"],["kk","Қазақ"],["uz","Oʻzbek"],["ka","ქართული"],
  ["hy","Հայերեն"],["az","Azərbaycan"],["pl","Polski"],["ro","Română"],["hu","Magyar"],["cs","Čeština"],["sk","Slovenčina"],
  ["bg","Български"],["sr","Српски"],["hr","Hrvatski"],["el","Ελληνικά"],["nl","Nederlands"],["sv","Svenska"],
  ["no","Norsk"],["da","Dansk"],["fi","Suomi"],["lt","Lietuvių"],["lv","Latviešu"],["et","Eesti"],["sw","Kiswahili"],
  ["ha","Hausa"],["yo","Yorùbá"],["ig","Igbo"],["so","Soomaali"],["zu","isiZulu"],["af","Afrikaans"],["ps","پښتو"],
  ["ku","Kurdî"],["sq","Shqip"],["mk","Македонски"],["sl","Slovenščina"],["be","Беларуская"],["ca","Català"],
];
window.RTL = ["he","ar","fa","ur","yi","ps"];
window.langName = c => (LANGS.find(l => l[0] === c) || [c, c])[1];

window.S = {};
S.en = {
  correctedBy:"Corrected by {name}", wrongTr:"Wrong translation", correct:"Correct / note", pronounce:"How to pronounce", wordLookup:"Word meaning", linkSum:"Summarize link",
  improve:"Improve / tone", improveSub:"Rewrite your message before sending — in your own language. The translation follows.", toneFix:"Fix mistakes and clarify", toneFormal:"Formal", toneFriendly:"Friendly", toneRespect:"Very respectful", useIt:"Use this", writeFirst:"Write a message first",
  trDisplay:"Translation display", modeTr:"Translation only", modeBoth:"Translation + original", modeOff:"No translation (original only)", ttsTitle:"Read-aloud voice", ttsRate:"Speed", ttsVoice:"Voice", auto:"Automatic", test:"Test",
  olderMsgs:"Older messages", editMsg:"Edit message", saveEdit:"Save and translate again", editSaved:"The message was updated", edited:"edited", deleteAll:"Delete for everyone", deleteAllQ:"Delete this message for everyone?", deleteAllSub:"It will disappear for you and for everyone in the chat. This cannot be undone.", msgDeleted:"This message was deleted", youDeleted:"You deleted this message", archive:"Archive", archiveSub:"Chats you archived. Tap to go back", toArchive:"Move to archive", unarchive:"Take out of archive", archived:"Moved to archive", unarchived:"Taken out of archive",
  exportChat:"Export chat to a file", dictate:"Dictate into the text box", noDictation:"Dictation is not supported on this device", speakNow:"Speak now…",
  domainTitle:"Field of the conversation:", domainPrefix:"Field:", domains:["Medical","Business","Construction","Legal","Technology","Family","Studies","Shopping","Travel"],
  requests:"Requests", requestsSub:"Messages from people who are not in your contacts. Reply or save them to move them to your chats.", notContact:"Not in your contacts", saveContact:"Save contact", missedN:"You missed {n} messages",
  myWords:"My words", myWordsSub:"Words you saved from chats — listen and practice", noWords:"No saved words yet. Tap a message → Word meaning → Save.", saveWord:"Save word", alternatives:"Other ways to say it", example:"Example", wordPick:"Tap a word:",
  practice:"Practice", practiceDone:"Great job!", tapReveal:"Tap to see the meaning", notYet:"Not yet", knewIt:"I knew it", wordOfDay:"Word of the day",
  phrasebook:"Phrasebook by situation", pb_restaurant:"Restaurant", pb_doctor:"Doctor", pb_travel:"Travel & transport", pb_shopping:"Shopping", pb_work:"Work", pb_emergency:"Emergency",
  neverTr:"Never translate these languages", neverTrSub:"Messages in these languages will be shown as they are", theme:"App colors", darkMode:"Dark mode", autoRead:"Read aloud automatically",
  camText:"Text", camObject:"Objects", wrongTrSub:"Write the correct translation. It is saved for you, and you can add a term to this chat's glossary so it is always translated right.", addGlossary:"Add to glossary (optional):",
  correctSub:"Fix the other person's sentence and/or add a note. Both of you will see it.", correctText:"Corrected text", noteLabel:"Note (optional)", removeCorr:"Remove correction",
  voiceCall:"Voice call", callOut:"Outgoing call", callIn:"Incoming call", callDeclined:"Call declined", callNoAnswer:"No answer", callMissed:"Missed call",
  callBusy:"You're already in a call", callPeerBusy:"The other side is in another call", callFailed:"The call couldn't connect (network blocked). Try Wi-Fi.",
  dictNone:"Nothing clear was heard. Move closer and try again",
  netErr:"No connection right now. Check the internet and try again", attach:"Attach", emoji:"Emoji", mute:"Mute", camera:"Camera", flipCam:"Switch camera", textSize:"Text size", remove:"Remove",
  callWait:"Wait, {name} is speaking…", groupCall:"Conference call", groupCallOpen:"in progress - tap 📞 above to join", incomingGroup:"Incoming conference call…",
  callRelay:"Voice through the server (slight delay)", callNoVideo:"This network blocks video - continuing with voice", callLost:"The call was disconnected", callReconnect:"Reconnecting…", callAnswerBtn:"Answer", callDeclineBtn:"Decline", callHang:"Hang up",
  incomingCall:"Incoming call…", calling:"Calling…", connecting:"Connecting…", callReadTr:"Read translation aloud", youSaid:"You said",
  callCtx:"Live phone call - short spoken sentence",
  vsub:"Video with subtitles", vsubSub2:"Your language subtitles for any video", vsubSub:"Pick a video from your phone (or open one sent in a chat). The app listens to the speech and writes subtitles in the language you choose. Tap a line to jump to it.",
  vsubPick:"Choose video", vsubMake:"Create subtitles", vsubOrig:"Show original too", vsubSrt:"Download subtitles (SRT)", vsubBig:"The video is too large (max 400MB)",
  vsubAudio:"Extracting the audio…", vsubWork:"Writing subtitles", vsubDone:"Subtitles ready", vsubErr:"Couldn't read this video. Try MP4.", vsubBtn:"Subtitles in my language",
  schedule:"Scheduled message", scheduleSub:"Write now — it will be translated and sent automatically at the time you choose, even if your phone is off.", sendAt:"Send at", scheduleBtn:"Schedule", scheduled:"Waiting to be sent", noScheduled:"Nothing scheduled", schedPast:"Choose a future time", schedOk:"Will be sent on",
  mindmap:"Mind map of the chat", mindmapWait:"Building the map…", autoDetect:"Auto-detect speaker", autoDetectSub:"Press any 🎤 — the app recognises which language was spoken and translates to the other side.", suggested:"Suggested",
  lecture:"Translated lecture", lectureSub2:"Speak to a crowd — each hears his language", lectureSub:"You speak, and everyone who scans your code sees live subtitles in his own language (and can hear them read aloud). Good for a lesson, a tour, a meeting or an event.",
  lectureStart:"I'm the speaker — start", lectureJoin:"Join a lecture", join:"Join", lectureCode:"Room code", listeners:"listening", lectureSpeak:"Start speaking — your sentences will appear here and be sent to the listeners.", lectureWait:"Waiting for the speaker…",
  lectureEnded:"The speaker ended the lecture", lectureCtx:"Live lecture / talk to an audience", lectureInvite:"Join my translated lecture on ChatTranslate (code {code}): {link}",
  more:"More", fromLang:"from {lang}", noActive:"No active chats yet", noActiveReq:"You have new messages waiting under \"Requests\".",
  chatEmptyTitle:"Say hello!", chatEmptySub:"Write in your language — the other side will read it in his. Tap a sentence to start:", chatExamples:"Hello! How are you?|Nice to meet you|What time do we meet?|Thank you very much",
  selfEmptyTitle:"Your personal translator", selfEmptySub:"Write or speak anything and get it translated at once. Try:", selfExamples:"Where is the bus station?|How much does it cost?|I need a doctor|Thank you very much",
  welcomeTitle:"Welcome!", welcomeSub:"One last step and you can start talking with anyone in the world.", onbStep1:"You write in your language", onbStep2:"We translate", onbStep3:"He reads in his",
  namePh:"Your name, as others will see it", secProfile:"My profile", secAccount:"Account", secTranslate:"Translation", secLook:"Look", secApp:"App",
  intro1t:"Write in your language", intro1s:"Type, record or speak — exactly like you are used to. No need to know any other language.", intro2t:"Everyone reads in his own language", intro2s:"Thai, Russian, Arabic or Spanish — each side gets the message translated, naturally and at once.",
  intro3t:"Talk, call and understand", intro3s:"Voice messages, calls with live subtitles, photos of signs and documents — everything gets translated.", next:"Next", start:"Let's start",
  theirTime:"{t} there", tzUnknown:"Time zone not known yet", goodToCall:"good time", notNow:"they may be asleep", worldClock:"World clock", worldClockSub2:"What time is it for each contact", worldClockSub:"The local time of every contact, so you know when it's OK to call or write. Tap a contact to open the chat.", me:"Me",
  myNameWorld:"My name in the world", myNameWorldSub2:"Your name in 20 scripts", myNameWorldSub:"Type a name and see how it is written in 20 languages and alphabets. Tap 🔊 to hear it.", show:"Show", landingLink:"The app's page — to share with others", translateTo:"Translate to", videoCall:"Video call", incomingVideo:"Incoming video call…", smartReplies:"Suggested replies", smartRepliesSub:"Ready answers under the last message — tap to send", close:"Close",
  appLogo:"App picture", appLogoSub:"Shown on the login screen and at the top of the app, for everyone", resetLogo:"Back to default",
  signIn:"Log in", signUp:"Sign up", createAccount:"Create account", password:"Password", password2:"Repeat password", pwMin:"At least 6 characters",
  pwMismatch:"The passwords don't match", forgotPw:"Forgot password?", sendReset:"Send me a reset link", resetSent:"We sent you an email with a link to set a new password. Check spam too.",
  badLogin:"Wrong email or password", mailConfirm:"First open the email we sent you and confirm the address", pwSame:"The new password must be different from the old one", loadErr:"The site did not load", loadErrSub:"You are still logged in. Try again in a moment.", userExists:"This email is already registered — log in instead", badEmail:"Please enter a valid email", tryLater:"Too many attempts — try again in a few minutes",
  confirmNeeded:"Account created. Check your email to confirm, then log in.", setPw:"Login password", setPwSub:"So you can log in from any phone with your email and this password", pwSaved:"Password saved", setNewPw:"Type a new password below and tap Save",
  pushTitle:"Turn on notifications", pushSub:"Get a notification on your phone for every new message, even when the app is closed", pushOn:"Notifications are on", pushDenied:"Notifications are blocked — allow them in the browser/phone settings", pushUnsupported:"This browser doesn't support notifications. On iPhone: add the app to the home screen first.", pushError:"Couldn't turn on notifications", pushTest:"Refresh",
  changePic:"Change picture", removePic:"Remove picture",
  online:"Online", lastSeenAt:"Last seen {t}", groupsTab:"Groups", noGroups:"No groups yet",
  today:"Today", yesterday:"Yesterday", fileFromFolders:"File from folders", file:"File", tooBig:"File is too big (max 50MB)", reply:"Reply", forward:"Forward", share:"Share",
  msgGone:"Message not available", groupInfo:"Group info", contactInfo:"Chat info", pinChat:"Pin chat to top", unpinChat:"Unpin chat", chatSettingsSub:"Contact name, chat topic, fixed words",
  disappearing:"Disappearing messages", disappearingSub:"Messages are deleted after the time you choose", off:"Off", h24:"24 hours", d7:"7 days", d90:"90 days",
  media:"Media", docsTab:"Files", links:"Links", nothingYet:"Nothing here yet", membersTitle:"Members", clearChat:"Clear chat", clearSub:"All messages in this chat will be removed from your screen. The other side keeps them.",
  markRead:"Mark as read", profilePic:"Tap to change profile picture",
  trFailed:"Translation failed", retry:"Try again", contactName:"Contact name", contactNamePh:"How do you want to save them?", saveAndChat:"Save & start chat",
  notJoined:"not on ChatTranslate yet", inviteSms:"Invite by SMS", langSub:"Everything — the app and all your chats — will switch to this language",
  cancel:"Cancel", micError:"Can't use the microphone. Allow microphone access in the browser.", tooShort:"Too short — tap the mic, speak, then tap send",
  transcribing:"Transcribing and translating…", txFailed:"Couldn't transcribe", camHint:"Point at text and press 📸 or ▶", snap:"Translate", camError:"Can't open the camera. Allow camera access in the browser.",
  reading:"Reading the text…", tabChats:"Chats", tabTools:"Tools", hello:"Hi {name} 👋", searchChats:"Search chats and messages", newMsgs:"new",
  noMsgs:"No messages yet", emptyTitle:"Talk to the whole world", liveCamSub:"Point at a sign or menu", myQrSub:"Let others add you fast", helpSub:"How everything works",
  adminSub:"Users, activity, statistics", toolsSub:"Everything you can do with ChatTranslate",
  admin:"Admin dashboard", blocked:"Blocked", block:"Block", unblock:"Unblock", blockedMsg:"Your account is blocked. Contact the administrator.",
  joined:"Joined", lastSeen:"Last seen", msgsWord:"messages", aUsers:"Users", aNewToday:"New today", aActiveToday:"Active today", aActiveWeek:"Active this week",
  aChats:"Chats", aGroups:"Groups", aMessages:"Messages", aMsgsToday:"Messages today", aVoice:"Voice messages", aImages:"Images",
  aPerDay:"Messages per day (last 14 days)", aCountries:"Countries", aLangs:"Languages", aUsersList:"Users",
  app:"ChatTranslate", demo:"Demo mode — no server connected, translations are simulated",
  loginTitle:"Welcome", loginSub:"Chat with anyone — each of you writes and reads in your own language",
  email:"Email", sendCode:"Send me a code", code:"Code from the email", verify:"Log in", back:"Back",
  codeSent:"We sent a code to {email}", linkSent:"We sent an email to {email}. Open it and tap the link to log in. (If the email has a code, you can type it here instead.)", profileTitle:"Your details", name:"Your name", phone:"Phone number",
  myLang:"My language", save:"Save", continue:"Continue",
  chats:"Chats", search:"Search", selfChat:"My translator", selfSub:"Write and get it translated",
  newChat:"New chat", byPhone:"Phone number or email", find:"Find", myQr:"My QR code", scanQr:"Scan QR code",
  newGroup:"New group", groupName:"Group name", pickPeople:"Choose people", create:"Create",
  notFound:"{q} is not on ChatTranslate yet. Invite them:", inviteWa:"Invite via WhatsApp", inviteMail:"Invite by email",
  inviteText:"Let's chat — I write in my language and you read it in yours: {link}",
  ctxTitle:"What is this chat about?", ctxSub:"One sentence helps the translation be more accurate. Not required.",
  ctxPh:"e.g. Coordinating work at the building site", skip:"Skip",
  ctxEx:["Talking with a customer about an order","Coordinating work","Talking with a neighbor","Business with a supplier"],
  typeMsg:"Message", typing:"typing…", online:"", translating:"Translating…",
  original:"Original", showOriginal:"Show original", hideOriginal:"Hide original",
  notUnderstood:"Didn't understand", simpler:"In simple words", listen:"Listen", copy:"Copy", copied:"Copied",
  star:"Save phrase", starred:"Saved", pin:"Pin", unpin:"Unpin", pinned:"Pinned",
  backTr:"How they'll understand it", warnTitle:"Wait a moment", sendAnyway:"Send anyway", edit:"Edit",
  photo:"Photo", photoTr:"Translate a photo", location:"Location", task:"Task", taskPh:"What needs to be done?",
  done:"Done", notDone:"Not done yet", doneBy:"Done by {name}", openMap:"Open map", trImage:"Translate text in image",
  noText:"No text found", record:"Hold to record", recording:"Recording…", voice:"Voice message",
  summary:"Summary", summaryTitle:"Chat summary", chatSettings:"Chat settings", glossary:"Fixed words",
  glossarySub:"Words that should always be translated the same way (or names that shouldn't be translated)",
  term:"Word", always:"Always as", add:"Add", faceToFace:"Face to face", f2fSub:"Put the phone between you. Each side presses and speaks.",
  tapSpeak:"Press and speak", searchIn:"Search in chat", targetLang:"Translate to",
  liveCam:"Live camera", liveOn:"Translating live", liveOff:"Start", freeze:"Freeze",
  docs:"Translate a document", docsSub:"PDF, Word, image or text file", pickFile:"Choose file", download:"Download",
  broadcast:"Message to many", broadcastSub:"Each person gets it in their own language", send:"Send", sentTo:"Sent to {n}",
  phrases:"Saved phrases", phrasesSub:"Available even without internet", noPhrases:"No saved phrases yet",
  settings:"Settings", backCheck:"Show how they'll understand my message (back translation)",
  culture:"Warn me if something may sound rude in the other culture", notify:"Notifications", enable:"Enable",
  logout:"Log out", help:"Instructions", sharedTitle:"Translation", sendToSelf:"Save in My translator",
  members:"{n} members", you:"You", error:"Something went wrong. Try again.", noChats:"No chats yet — press + to start",
  addContact:"Add contact", invite:"Invite", contacts:"Contacts", install:"Install the app",
  installSub:"Add to home screen for an icon like a regular app", loading:"Loading…",
  helpHtml:`<h3>New in update 30</h3><ul><li><b>Live translated voice (trial)</b> — in a call between two people who speak different languages, tick "Live translated voice". The other side gets a message in their language, and it starts only if they tap "I agree". Then you hear the other side translated while they are still speaking, with the original voice low in the background. Each side turns it on for themselves, and whoever agreed can stop at any moment. There is a daily limit of minutes, and when it runs out the call continues with regular translation.</li></ul><h3>New in update 28</h3><ul><li>The site updates itself: when there is a new version, it reloads on its own while you are on the main screen and not writing or in a call.</li><li>If the site does not load, you stay logged in and see a "Try again" button.</li><li>Error messages appear in your language.</li></ul><h3>New in update 27</h3><ul>
<li><b>Read aloud by a man or a woman</b> — Settings, then "Who reads messages aloud". It applies to the Listen button in every chat. The first time, the man's voice takes a few seconds.</li></ul>
<h3>New in update 26</h3><ul>
<li><b>Report a user</b> — tap the chat name, then "Report this user". In a group, tap 🚩 next to the name. Only the site operator sees the report.</li>
<li><b>Phone numbers are hidden</b> — group members do not see each other's numbers. In a private chat the number appears only after the other person has written to you.</li>
<li><b>Delete your account</b> — Settings, then "Delete my account". This is final.</li></ul>
<h3>New in update 25</h3><ul>
<li><b>Polls, stickers and live location</b> — in the 📎 menu.</li>
<li><b>Second language and preview before sending</b> — ⋮ in a chat, then "Second language".</li>
<li><b>Call transcript</b> — opens after a call and is saved only on your device.</li>
<li><b>Lock with a code</b> — in Settings. It locks the screen; it does not encrypt the data.</li></ul>
<h3>New in update 24</h3><ul>
<li><b>Playback speed</b> — tap ×1 next to a voice message to switch between 1, 1.5, 2 and 0.75. Your choice is remembered.</li>
<li><b>Older messages</b> — in a long chat, scroll to the top and tap "Older messages".</li>
<li><b>Translated lecture</b> — each sentence is translated once per language and reaches all the listeners of that language together.</li>
<li><b>Your language from the first screen</b> — the welcome and login screens open in 10 languages, before signing up.</li></ul>
<h3>New in update 23</h3><ul>
<li><b>No silent buttons</b> — when something is missing (text, people, a code), the app says what is missing and moves to that field.</li>
<li><b>Glossary</b> — a word you typed in the chat settings is kept when you press Save, even without pressing Add.</li>
<li><b>Going to a message</b> — tapping a quoted or pinned message always shows clearly which message it is.</li>
<li><b>Face to face</b> — the translation on the upper half is dark and clear to read, and all the controls fit on small screens.</li></ul>
<h3>New in update 22</h3><ul>
<li><b>Safer sending</b> — a photo, file or location always goes to the chat it was sent from, even if you move to another chat while it uploads.</li>
<li><b>Translation check</b> — a translation that came back in the wrong language is translated again before it is sent or shown.</li>
<li><b>No connection</b> — when something fails, the app says so. Logging out on one device no longer logs out the others.</li></ul>
<h3>New in update 21</h3><ul>
<li><b>🎓 Translated lecture fixed</b> — the lecturer is heard only in the language he chose in the app, shown next to 🎤. Long speech is cut at a pause and not in the middle of a word. The same lock applies to face to face and voice messages.</li>
<li><b>📷 Translating camera fixed</b> — every line is checked. If it was not really translated into the language you chose, it is translated again before it is shown. The big text is the translation, and the small text under it is the original. The same goes for photos in a chat.</li></ul>
<h3>New in update 20</h3><ul>
<li><b>📝 Dictation fixed</b> — words are written once, without repeats, and a pause no longer erases what you already said. If the phone's own recognition hears nothing, dictation switches by itself to recording: speak, tap again to stop, and the text appears.</li></ul>
<h3>New in update 19</h3><ul>
<li><b>Cleaner calls</b> — background noise, knocks and movement are no longer treated as speech, so "wait, … is speaking" appears only for a real voice. Each side's subtitles stay in the language he chose. For the best sound use earphones, and do not put two phones that are in the same call side by side.</li></ul>
<h3>New in update 18</h3><ul>
<li><b>⏳ "Wait, … is speaking"</b> — in a call, from the moment one side starts to talk until the translation arrives, everyone else sees his name and a request to wait, each in his own language.</li>
<li><b>👥 Conference call</b> — in a group tap 📞. Everyone's phone rings, and each one hears the voices and gets subtitles in his own language, with the speaker's name. Whoever missed the ring can open the group and tap 📞 to join. Voice only, best for small groups.</li></ul>
<h3>New in update 17</h3><ul>
<li><b>⚡ Faster call subtitles</b> — on a computer your words are written as you speak. On a phone, shorter pieces are sent, and one stuck sentence no longer delays the next. Next to each sentence, ⏱ shows how many seconds the translation took.</li>
<li><b>🎤 Quiet speech is heard</b> — voice messages, dictation, face to face, calls and lectures raise a weak voice automatically. While you record a voice message, a moving bar shows that you are being heard. If it does not move, check the microphone. Older recordings stay as they were.</li></ul>
<h3>New in update 16</h3><ul>
<li><b>📞 Calls connect on blocked networks too</b> — if the network blocks a direct connection, the call switches by itself to voice through the server within about 12 seconds, with a slight delay and with subtitles. Video needs a direct connection; without it the call continues as voice.</li>
<li><b>Clearer calls</b> — the other side's voice is at full volume, and is lowered only while the translation is read aloud. Translations are read one after another, and the first word of a sentence is no longer cut off.</li>
<li><b>Messages</b> — messages that arrived while the phone was asleep appear when you return. Text you started to write is kept when you move between chats.</li></ul>
<h3>New in update 15</h3><ul>
<li><b>✏️ Edit and 🗑️ delete for everyone</b> — tap a message you sent → "⋯ More": "Edit message" fixes it and the other side gets the corrected translation, marked "edited". "Delete for everyone" removes it for the other side too.</li>
<li><b>📦 Archive</b> — long-press a chat in the list → "Move to archive". The chat leaves the list without being deleted. "Archive" at the top of the list shows them and lets you bring them back. The archive is kept on each device separately.</li>
<li><b>📝 Dictation</b> — a new button next to the record button. Tap and speak: your words appear in the box as you talk, and another tap stops. It listens only to your language (the one you chose in the app), so it does not mix up languages. You can fix them and only then send. Unlike a voice message, this sends text, not a recording.</li></ul>
<h3>New in update 14</h3><ul>
<li><b>🎥 Video calls with subtitles</b> — in a private chat tap 🎥. You see each other, and the translated subtitles run on the screen. 📷 turns the camera off, 🔄 switches to the back camera.</li>
<li><b>💡 Suggested replies</b> — under the last message you received, 3 short answers in your language. Tap one and it is sent, translated. You can turn this off in Settings.</li>
<li><b>Share from any app</b> — select text in WhatsApp, email or a website → Share → ChatTranslate. The translation appears at once; you can pick another language, copy or listen.</li>
<li><b>Shortcuts</b> — a long press on the app icon opens: Quick translate, Translating camera, Face to face.</li></ul>
<h3>New in update 13</h3><ul>
<li><b>🕐 World clock</b> — Tools → "World clock": the local time of every contact, and whether it's a good time to call. In a private chat the top bar also shows "🕐 22:10 there".</li>
<li><b>📛 My name in the world</b> — Tools: type a name and see it written in 20 alphabets, with 🔊.</li>
<li>These instructions and all the app texts are now translated automatically into every language the app supports.</li>
<li><b>🌐 The app's page</b> — a page that explains ChatTranslate, to send to friends and clients (the button at the top of this help).</li></ul>
<h3>New in update 12 — new look</h3><ul>
<li>A cleaner chat: white top bar, a subtle letters wallpaper, and a small "🌐 from Thai" tag on translated messages — tap it to see the original.</li>
<li>Tapping a message shows 4 main actions (reply, copy, listen, original); everything else is under "⋯ More".</li>
<li>Your language badge on each contact's picture, a letters animation while translating, settings arranged in cards, a real dark mode, and welcome screens for new users.</li></ul>
<h3>New in update 10</h3><ul>
<li><b>🎓 Translated lecture</b> — Tools → "Translated lecture" → "I'm the speaker". A QR and a code appear; listeners scan it (or type the code) and see your words live in their own language, with optional read-aloud. ⏸️ pauses, ■ ends.</li>
<li><b>⏰ Scheduled message</b> — 📎 → "Scheduled message": write, pick a time, and it is translated and sent automatically (even if your phone is off). The list in the same window lets you cancel.</li>
<li><b>🧠 Mind map</b> — ⋮ in a chat → "Mind map of the chat": the main topics and what was said in each, as a map.</li>
<li><b>Several reactions</b> — you can now put a few different emojis on the same message.</li>
<li><b>🤖 Auto-detect speaker</b> in face-to-face mode — tick it and press any 🎤; the app recognises the language and translates to the other side.</li>
<li><b>Suggested languages</b> — the language window offers ⭐ languages based on your phone and region.</li>
<li><b>📞 Translated voice calls</b> — in a private chat tap 📞 at the top. You talk in your language, the other side hears you, and also sees (and can hear read aloud) the translation in his language. You see what he said translated into yours. 🎙️ mutes the mic, the red button hangs up. Works best on Wi‑Fi; some mobile networks block direct calls.</li>
<li><b>🎬 Video with subtitles</b> — Tools → "Video with subtitles": pick a video, choose a language and tap "Create subtitles". Subtitles appear on the video (also in full screen), you can show the original too, change the size, jump to any line and download an SRT file. A video sent in a chat has a "Subtitles in my language" button under it.</li></ul>
<h3>New in update 9</h3><ul>
<li><b>✨ Improve / tone</b> next to the text box: fix mistakes or make the message formal / friendly / respectful before sending.</li>
<li><b>🌐 Translation display</b> (chat ⋮ menu): translation only, translation + original, or no translation; plus read-aloud speed and voice per chat.</li>
<li><b>Tap a received message</b>: 🛠️ Wrong translation, 📝 Correct / note (red/green correction both sides see), 🗣️ How to pronounce, 🔍 Word meaning (save to My words), 🔗 Summarize link.</li>
<li><b>📚 My words</b> (Tools) with flashcard practice and a Word of the day.</li>
<li><b>📖 Phrasebook</b> by situation in any language.</li>
<li><b>📥 Requests</b>: messages from people not in your contacts.</li>
<li><b>📬 Summary button</b> when you missed 15+ messages.</li>
<li><b>💱 Currency and unit conversion</b> shown under messages.</li>
<li>Several photos at once, 🎙️ dictation, 📤 export chat, field buttons for the chat context, object mode in the live camera, text size and auto-read in face-to-face, never-translate languages, colors and dark mode.</li></ul><h3>What is ChatTranslate?</h3><p>A chat where everyone writes and reads in their own language. You write in your language — the other side sees it in theirs, and the other way around.</p>
<h3>Getting started</h3><p>First time: "Sign up" with email and password (at least 6 characters), then enter your name, phone number and language. Later or on another phone: "Log in" with the same email and password. Forgot it? "Forgot password" emails you a link. You can change the password in Settings.</p>
<h3>Starting a chat</h3><p>Press <b>+</b>, type a name for the contact (how you want to remember them) and a phone number, or scan the other person's QR code. If they are not registered yet, you can send them an invite by WhatsApp or email. When opening a chat you may write in one sentence what it is about — it makes the translation more accurate.</p>
<h3>Chats and groups</h3><p>Two buttons on the main screen: "Chats" (one on one) and "Groups". A green dot = online now. Inside a chat you see "Online" or "Last seen" at the top.</p>
<h3>In a chat</h3><p>Tap a message to: see the original, hear it read aloud, press <b>Didn't understand</b> for simpler words, save the phrase, pin it, or copy it. ✓ = sent, ✓✓ blue = read.</p>
<h3>Emojis</h3><p>The 😊 button in the message box opens all emojis.</p>
<h3>Reactions, reply, forward, share</h3><p>Tap a message for reactions (👍 ❤️ 😂 and more) and buttons: reply, forward to another chat, and share to WhatsApp or any app. You can also swipe a message sideways to reply.</p>
<h3>Chat info</h3><p>Tap the name or picture at the top of a chat: pin the chat to the top, disappearing messages, all media, files and links, and clear chat. Long-press a chat in the list for a quick menu.</p>
<h3>Profile picture</h3><p>In Settings — tap the circle at the top.</p>
<h3>Files</h3><p>📎 → "File from folders" sends any file (up to 50MB).</p>
<h3>Photos</h3><p>Tap a photo to open it full screen. Zoom with two fingers or a double tap, and download it.</p>
<h3>Changing language</h3><p>The 🌐 button at the top. After switching, the whole app and all chats — including history and recordings — show in the new language.</p>
<h3>Attach button (📎)</h3><p>Photo, translate a photo (text in the picture gets translated), location, and task — the other side can mark it as done.</p>
<h3>Voice messages</h3><p>Tap the microphone, speak, then tap send (or ✕ to cancel). The recording becomes text, is translated, and the other side can listen to it in their language.</p>
<h3>Chat menu (⋮)</h3><p>Summary of the chat, search in the chat, chat settings (topic and fixed words), and Face to face mode — one phone between two people, each side presses and speaks.</p>
<h3>My translator</h3><p>A chat with yourself. Choose the language at the top, write or speak, and get the translation. Photos are translated too.</p>
<h3>Main menu</h3><p>Live camera — point at a sign or menu and see the translation. Translate a document. Message to many — one message, everyone gets it in their language. Saved phrases — work even without internet.</p>
<h3>Share from other apps</h3><p>In WhatsApp or any app, choose Share → ChatTranslate, and the text opens translated.</p>
<h3>Admin dashboard (admin only)</h3><p>In the main menu: number of users, activity, messages per day, countries and languages, and a list of all users with email, phone and device. Under every message there is a 📋 Copy button that copies the translation: for your own messages — what the other side received; for received messages — the translation into your language. At the top of the admin panel: change the app picture (shown to everyone on the login screen and at the top of the app). You can block a user, change or remove any user's profile picture (tap their picture in the list), and download the list as a CSV file.</p>
<h3>Notifications</h3><p>On the main screen tap "Turn on notifications" and allow. You then get a phone notification for every new message, even when the app is closed, in your language. Also available in Settings. On iPhone, add the app to the home screen first.</p>
<h3>Settings</h3><p>Back translation — see how the other side will understand you. Culture warning — a warning before sending something that may sound rude. Notifications.</p>`,
};

S.he = {
  correctedBy:"תוקן ע\"י {name}", wrongTr:"התרגום לא נכון", correct:"תיקון / הערה", pronounce:"איך מבטאים", wordLookup:"פירוש מילה", linkSum:"סיכום הקישור",
  improve:"שיפור / טון", improveSub:"שכתוב ההודעה לפני שליחה — בשפה שלך. התרגום יוצא לפי הנוסח החדש.", toneFix:"תיקון שגיאות והבהרה", toneFormal:"רשמי", toneFriendly:"ידידותי", toneRespect:"מכבד מאוד", useIt:"להשתמש בזה", writeFirst:"קודם כתוב הודעה",
  trDisplay:"תצוגת תרגום", modeTr:"תרגום בלבד", modeBoth:"תרגום + מקור", modeOff:"בלי תרגום (רק מקור)", ttsTitle:"קול ההקראה", ttsRate:"מהירות", ttsVoice:"קול", auto:"אוטומטי", test:"בדיקה",
  olderMsgs:"הודעות ישנות יותר", editMsg:"עריכת ההודעה", saveEdit:"שמירה ותרגום מחדש", editSaved:"ההודעה עודכנה", edited:"נערך", deleteAll:"מחיקה אצל כולם", deleteAllQ:"למחוק את ההודעה אצל כולם?", deleteAllSub:"ההודעה תיעלם אצלך ואצל כל מי שבשיחה. אי אפשר לבטל את זה.", msgDeleted:"ההודעה נמחקה", youDeleted:"מחקת את ההודעה הזאת", archive:"ארכיון", archiveSub:"שיחות שהעברת לארכיון. לחיצה כדי לחזור", toArchive:"העברה לארכיון", unarchive:"הוצאה מהארכיון", archived:"הועבר לארכיון", unarchived:"הוצא מהארכיון",
  exportChat:"ייצוא השיחה לקובץ", dictate:"הכתבה לתיבת הטקסט", noDictation:"הכתבה לא נתמכת במכשיר הזה", speakNow:"דבר עכשיו…",
  domainTitle:"תחום השיחה:", domainPrefix:"תחום:", domains:["רפואה","עסקים","בנייה","משפטים","טכנולוגיה","משפחה","לימודים","קניות","נסיעות"],
  requests:"בקשות", requestsSub:"הודעות מאנשים שלא באנשי הקשר שלך. ענה או שמור אותם — והם יעברו לצ'אטים.", notContact:"לא באנשי הקשר שלך", saveContact:"שמור איש קשר", missedN:"פספסת {n} הודעות",
  myWords:"המילים שלי", myWordsSub:"מילים ששמרת מהשיחות — להקשיב ולתרגל", noWords:"עוד אין מילים שמורות. לחץ על הודעה ← פירוש מילה ← שמור.", saveWord:"שמור מילה", alternatives:"דרכים אחרות להגיד", example:"דוגמה", wordPick:"לחץ על מילה:",
  practice:"תרגול", practiceDone:"כל הכבוד!", tapReveal:"לחץ כדי לראות פירוש", notYet:"עוד לא", knewIt:"ידעתי", wordOfDay:"מילת היום",
  phrasebook:"ספר ביטויים לפי מצבים", pb_restaurant:"מסעדה", pb_doctor:"רופא", pb_travel:"נסיעות ותחבורה", pb_shopping:"קניות", pb_work:"עבודה", pb_emergency:"חירום",
  neverTr:"שפות שלא לתרגם אף פעם", neverTrSub:"הודעות בשפות האלה יוצגו כמו שהן", theme:"צבעי האפליקציה", darkMode:"מצב כהה", autoRead:"הקראה אוטומטית",
  camText:"טקסט", camObject:"חפצים", wrongTrSub:"כתוב את התרגום הנכון. הוא נשמר אצלך, ואפשר להוסיף מונח למילון של השיחה כדי שיתורגם נכון תמיד.", addGlossary:"הוספה למילון (לא חובה):",
  correctSub:"תקן את המשפט של הצד השני ו/או הוסף הערה. שניכם תראו אותה.", correctText:"הנוסח המתוקן", noteLabel:"הערה (לא חובה)", removeCorr:"הסר תיקון",
  voiceCall:"שיחה קולית", callOut:"שיחה יוצאת", callIn:"שיחה נכנסת", callDeclined:"השיחה נדחתה", callNoAnswer:"אין מענה", callMissed:"שיחה שלא נענתה",
  callBusy:"אתה כבר בשיחה", callPeerBusy:"הצד השני נמצא בשיחה אחרת", callFailed:"השיחה לא הצליחה להתחבר (הרשת חוסמת). נסה דרך Wi‑Fi.",
  dictNone:"לא נקלט דיבור ברור. התקרב לטלפון ונסה שוב",
  netErr:"אין חיבור כרגע. בדוק את האינטרנט ונסה שוב", attach:"צירוף", emoji:"סמלים", mute:"השתקה", camera:"מצלמה", flipCam:"החלפת מצלמה", textSize:"גודל הטקסט", remove:"הסרה",
  callWait:"חכה, {name} מדבר…", groupCall:"שיחת ועידה", groupCallOpen:"מתקיימת עכשיו - לחץ 📞 למעלה כדי להצטרף", incomingGroup:"שיחת ועידה נכנסת…",
  callRelay:"קול דרך השרת - עיכוב קל", callNoVideo:"הרשת חוסמת וידאו - ממשיכים בקול", callLost:"השיחה התנתקה", callReconnect:"מתחבר מחדש…", callAnswerBtn:"ענה", callDeclineBtn:"דחה", callHang:"נתק",
  incomingCall:"שיחה נכנסת…", calling:"מתקשר…", connecting:"מתחבר…", callReadTr:"הקרא את התרגום בקול", youSaid:"אמרת",
  callCtx:"Live phone call - short spoken sentence",
  vsub:"סרטון עם כתוביות", vsubSub2:"כתוביות בשפה שלך לכל סרטון", vsubSub:"בחר סרטון מהטלפון (או פתח סרטון שנשלח בשיחה). האפליקציה מקשיבה לדיבור וכותבת כתוביות בשפה שתבחר. לחיצה על שורה קופצת אליה בסרטון.",
  vsubPick:"בחר סרטון", vsubMake:"צור כתוביות", vsubOrig:"הצג גם את המקור", vsubSrt:"הורד כתוביות (SRT)", vsubBig:"הסרטון גדול מדי (עד 400MB)",
  vsubAudio:"מחלץ את הקול מהסרטון…", vsubWork:"כותב כתוביות", vsubDone:"הכתוביות מוכנות", vsubErr:"לא הצלחתי לקרוא את הסרטון. נסה קובץ MP4.", vsubBtn:"כתוביות בשפה שלי",
  schedule:"הודעה מתוזמנת", scheduleSub:"כותבים עכשיו — ההודעה תתורגם ותישלח לבד בזמן שתבחר, גם אם הטלפון כבוי.", sendAt:"מתי לשלוח", scheduleBtn:"תזמן", scheduled:"ממתינות לשליחה", noScheduled:"אין הודעות מתוזמנות", schedPast:"בחר זמן עתידי", schedOk:"תישלח ב-",
  mindmap:"מפת חשיבה של השיחה", mindmapWait:"בונה את המפה…", autoDetect:"זיהוי דובר אוטומטי", autoDetectSub:"לוחצים על איזה 🎤 שרוצים — האפליקציה מזהה באיזו שפה דיברו ומתרגמת לצד השני.", suggested:"מומלץ",
  lecture:"הרצאה מתורגמת", lectureSub2:"מדברים לקהל — כל אחד שומע בשפה שלו", lectureSub:"אתה מדבר, וכל מי שסורק את הקוד שלך רואה כתוביות חיות בשפה שלו (ויכול לשמוע אותן בהקראה). מתאים לשיעור, סיור, אסיפה או אירוע.",
  lectureStart:"אני המרצה — התחל", lectureJoin:"הצטרפות להרצאה", join:"הצטרף", lectureCode:"קוד החדר", listeners:"מאזינים", lectureSpeak:"התחל לדבר — המשפטים שלך יופיעו כאן ויישלחו למאזינים.", lectureWait:"ממתין למרצה…",
  lectureEnded:"המרצה סיים את ההרצאה", lectureCtx:"Live lecture / talk to an audience", lectureInvite:"הצטרף להרצאה המתורגמת שלי ב-ChatTranslate (קוד {code}): {link}",
  more:"עוד", fromLang:"מ{lang}", noActive:"אין עדיין שיחות פעילות", noActiveReq:"יש לך הודעות חדשות שממתינות בלשונית \"בקשות\".",
  chatEmptyTitle:"תגיד שלום!", chatEmptySub:"כותבים בשפה שלך — הצד השני יקרא בשפה שלו. לחץ על משפט כדי להתחיל:", chatExamples:"שלום! מה שלומך?|נעים להכיר|באיזו שעה נפגשים?|תודה רבה",
  selfEmptyTitle:"המתרגם האישי שלך", selfEmptySub:"כתוב או אמור כל דבר ותקבל תרגום מיד. נסה למשל:", selfExamples:"איפה התחנה המרכזית?|כמה זה עולה?|אני צריך רופא|תודה רבה",
  welcomeTitle:"ברוך הבא!", welcomeSub:"עוד צעד קטן ואפשר להתחיל לדבר עם כל אחד בעולם.", onbStep1:"אתה כותב בשפה שלך", onbStep2:"אנחנו מתרגמים", onbStep3:"הוא קורא בשלו",
  namePh:"השם שלך, כמו שאחרים יראו אותו", secProfile:"הפרופיל שלי", secAccount:"חשבון", secTranslate:"תרגום", secLook:"מראה", secApp:"אפליקציה",
  intro1t:"כותבים בשפה שלך", intro1s:"מקלידים, מקליטים או מדברים — בדיוק כמו שאתה רגיל. לא צריך לדעת אף שפה אחרת.", intro2t:"כל אחד קורא בשפה שלו", intro2s:"תאילנדית, רוסית, ערבית או ספרדית — כל צד מקבל את ההודעה מתורגמת, טבעית ומיד.",
  intro3t:"מדברים, מתקשרים ומבינים", intro3s:"הודעות קוליות, שיחות עם כתוביות חיות, צילום של שלטים ומסמכים — הכל מתורגם.", next:"הבא", start:"בוא נתחיל",
  theirTime:"אצלו {t}", tzUnknown:"אזור הזמן עוד לא ידוע", goodToCall:"זמן טוב", notNow:"אולי ישן עכשיו", worldClock:"שעון עולמי", worldClockSub2:"מה השעה אצל כל איש קשר", worldClockSub:"השעה המקומית אצל כל איש קשר, כדי לדעת מתי מתאים להתקשר או לכתוב. לחיצה על איש קשר פותחת את השיחה.", me:"אני",
  myNameWorld:"השם שלי בעולם", myNameWorldSub2:"השם שלך ב-20 כתבים", myNameWorldSub:"כותבים שם ורואים איך כותבים אותו ב-20 שפות ואלפביתים. לחיצה על 🔊 משמיעה אותו.", show:"הצג", landingLink:"דף האפליקציה — לשיתוף עם אחרים", translateTo:"לתרגם ל", videoCall:"שיחת וידאו", incomingVideo:"שיחת וידאו נכנסת…", smartReplies:"תשובות מוכנות", smartRepliesSub:"תשובות קצרות מתחת להודעה האחרונה — לחיצה שולחת", close:"סגור",
  appLogo:"תמונת האפליקציה", appLogoSub:"מופיעה במסך הכניסה ולמעלה באפליקציה — אצל כולם", resetLogo:"חזרה לברירת מחדל",
  signIn:"כניסה", signUp:"הרשמה", createAccount:"יצירת חשבון", password:"סיסמה", password2:"הסיסמה שוב", pwMin:"לפחות 6 תווים",
  pwMismatch:"הסיסמאות לא זהות", forgotPw:"שכחתי סיסמה", sendReset:"שלחו לי קישור לאיפוס", resetSent:"שלחנו לך מייל עם קישור לבחירת סיסמה חדשה. כדאי לבדוק גם בספאם.",
  badLogin:"המייל או הסיסמה לא נכונים", mailConfirm:"קודם צריך לפתוח את המייל ששלחנו ולאשר את הכתובת", pwSame:"הסיסמה החדשה צריכה להיות שונה מהקודמת", loadErr:"האתר לא נטען", loadErrSub:"אתה עדיין מחובר. נסה שוב בעוד רגע.", userExists:"המייל הזה כבר רשום — לחץ על \"כניסה\"", badEmail:"צריך להקליד מייל תקין", tryLater:"יותר מדי ניסיונות — נסה שוב בעוד כמה דקות",
  confirmNeeded:"החשבון נוצר. צריך לאשר במייל ואז להיכנס.", setPw:"סיסמה לכניסה", setPwSub:"כדי שתוכל להיכנס מכל טלפון עם המייל והסיסמה הזאת", pwSaved:"הסיסמה נשמרה", setNewPw:"הקלד סיסמה חדשה למטה ולחץ שמירה",
  pushTitle:"הפעלת התראות", pushSub:"התראה בטלפון על כל הודעה חדשה — גם כשהאפליקציה סגורה", pushOn:"ההתראות פעילות", pushDenied:"ההתראות חסומות — צריך לאשר אותן בהגדרות הדפדפן/הטלפון", pushUnsupported:"הדפדפן הזה לא תומך בהתראות. באייפון: קודם מוסיפים את האפליקציה למסך הבית.", pushError:"לא הצלחתי להפעיל התראות", pushTest:"רענון",
  changePic:"שינוי תמונה", removePic:"הסר תמונה",
  online:"מחובר", lastSeenAt:"נראה לאחרונה {t}", groupsTab:"קבוצות", noGroups:"עדיין אין קבוצות",
  today:"היום", yesterday:"אתמול", fileFromFolders:"קובץ מהתיקיות", file:"קובץ", tooBig:"הקובץ גדול מדי (עד 50MB)", reply:"השב", forward:"העבר", share:"שתף",
  msgGone:"ההודעה לא זמינה", groupInfo:"פרטי הקבוצה", contactInfo:"פרטי השיחה", pinChat:"הצמד שיחה למעלה", unpinChat:"בטל הצמדה", chatSettingsSub:"שם איש הקשר, נושא השיחה, מילים קבועות",
  disappearing:"הודעות נעלמות", disappearingSub:"ההודעות נמחקות אחרי הזמן שתבחר", off:"כבוי", h24:"24 שעות", d7:"7 ימים", d90:"90 ימים",
  media:"מדיה", docsTab:"קבצים", links:"קישורים", nothingYet:"עדיין אין כאן כלום", membersTitle:"משתתפים", clearChat:"ניקוי הצ'אט", clearSub:"כל ההודעות בשיחה יימחקו מהמסך שלך. אצל הצד השני הן נשארות.",
  markRead:"סמן כנקרא", profilePic:"לחיצה לשינוי תמונת פרופיל",
  trFailed:"התרגום נכשל", retry:"נסה שוב", contactName:"שם איש הקשר", contactNamePh:"איך לשמור אותו אצלך?", saveAndChat:"שמור והתחל שיחה",
  notJoined:"עוד לא ב-ChatTranslate", inviteSms:"הזמנה ב-SMS", langSub:"הכול — האפליקציה וכל השיחות שלך — יעבור לשפה הזאת",
  cancel:"ביטול", micError:"אין גישה למיקרופון. צריך לאשר גישה למיקרופון בדפדפן.", tooShort:"קצר מדי — לחץ על המיקרופון, דבר, ואז לחץ שליחה",
  transcribing:"מתמלל ומתרגם…", txFailed:"התמלול נכשל", camHint:"כוון על טקסט ולחץ 📸 או ▶", snap:"תרגם", camError:"אין גישה למצלמה. צריך לאשר גישה למצלמה בדפדפן.",
  reading:"קורא את הטקסט…", tabChats:"שיחות", tabTools:"כלים", hello:"שלום {name} 👋", searchChats:"חיפוש בשיחות ובהודעות", newMsgs:"חדשות",
  noMsgs:"עדיין אין הודעות", emptyTitle:"מדברים עם כל העולם", liveCamSub:"מכוונים על שלט או תפריט", myQrSub:"כדי שיוסיפו אותך מהר", helpSub:"איך הכול עובד",
  adminSub:"משתמשים, פעילות, נתונים", toolsSub:"כל מה שאפשר לעשות עם ChatTranslate",
  admin:"לוח מנהל", blocked:"חסום", block:"חסימה", unblock:"ביטול חסימה", blockedMsg:"החשבון שלך חסום. פנה למנהל.",
  joined:"הצטרף", lastSeen:"נראה לאחרונה", msgsWord:"הודעות", aUsers:"משתמשים", aNewToday:"חדשים היום", aActiveToday:"פעילים היום", aActiveWeek:"פעילים השבוע",
  aChats:"שיחות", aGroups:"קבוצות", aMessages:"הודעות", aMsgsToday:"הודעות היום", aVoice:"הודעות קוליות", aImages:"תמונות",
  aPerDay:"הודעות ביום (14 הימים האחרונים)", aCountries:"מדינות", aLangs:"שפות", aUsersList:"רשימת משתמשים",
  app:"ChatTranslate", demo:"מצב הדגמה — אין חיבור לשרת, התרגומים מדומים",
  loginTitle:"ברוך הבא", loginSub:"מדברים עם כל אחד — כל צד כותב וקורא בשפה שלו",
  email:"מייל", sendCode:"שלחו לי קוד", code:"הקוד שהגיע למייל", verify:"כניסה", back:"חזרה",
  codeSent:"שלחנו קוד אל {email}", linkSent:"שלחנו מייל אל {email}. תפתח אותו ותלחץ על הקישור כדי להיכנס. (אם יש במייל קוד — אפשר להקליד אותו כאן.)", profileTitle:"הפרטים שלך", name:"השם שלך", phone:"מספר טלפון",
  myLang:"השפה שלי", save:"שמירה", continue:"המשך",
  chats:"שיחות", search:"חיפוש", selfChat:"המתרגם שלי", selfSub:"כותבים ומקבלים תרגום",
  newChat:"שיחה חדשה", byPhone:"מספר טלפון או מייל", find:"חיפוש", myQr:"הקוד שלי (QR)", scanQr:"סריקת קוד QR",
  newGroup:"קבוצה חדשה", groupName:"שם הקבוצה", pickPeople:"בחירת אנשים", create:"יצירה",
  notFound:"{q} עדיין לא רשום ל-ChatTranslate. אפשר להזמין:", inviteWa:"הזמנה בוואטסאפ", inviteMail:"הזמנה במייל",
  inviteText:"בוא נדבר — אני כותב בשפה שלי ואתה קורא בשפה שלך: {link}",
  ctxTitle:"על מה השיחה הזאת?", ctxSub:"משפט אחד עוזר לתרגום להיות מדויק יותר. לא חובה.",
  ctxPh:"לדוגמה: תיאום עבודה באתר הבנייה", skip:"דלג",
  ctxEx:["שיחה עם לקוח על הזמנה","תיאום עבודה","שיחה עם שכן","עסקים עם ספק"],
  typeMsg:"הודעה", typing:"מקליד…", online:"", translating:"מתרגם…",
  original:"מקור", showOriginal:"הצג מקור", hideOriginal:"הסתר מקור",
  notUnderstood:"לא הבנתי", simpler:"במילים פשוטות", listen:"השמע", copy:"העתק", copied:"הועתק",
  star:"שמור ביטוי", starred:"נשמר", pin:"הצמד", unpin:"בטל הצמדה", pinned:"הודעה מוצמדת",
  backTr:"ככה הצד השני יבין", warnTitle:"רגע לפני ששולחים", sendAnyway:"שלח בכל זאת", edit:"עריכה",
  photo:"תמונה", photoTr:"תרגום מתמונה", location:"מיקום", task:"משימה", taskPh:"מה צריך לעשות?",
  done:"בוצע", notDone:"עוד לא בוצע", doneBy:"בוצע ע\"י {name}", openMap:"פתח מפה", trImage:"תרגם את הטקסט שבתמונה",
  noText:"לא נמצא טקסט", record:"החזק כדי להקליט", recording:"מקליט…", voice:"הודעה קולית",
  summary:"סיכום", summaryTitle:"סיכום השיחה", chatSettings:"הגדרות שיחה", glossary:"מילים קבועות",
  glossarySub:"מילים שיתורגמו תמיד אותו דבר (או שמות שלא יתורגמו)",
  term:"מילה", always:"תמיד כ־", add:"הוסף", faceToFace:"פנים מול פנים", f2fSub:"שים את הטלפון ביניכם. כל צד לוחץ ומדבר.",
  tapSpeak:"לחץ ודבר", searchIn:"חיפוש בשיחה", targetLang:"תרגם ל־",
  liveCam:"מצלמה חיה", liveOn:"מתרגם בזמן אמת", liveOff:"התחל", freeze:"עצור",
  docs:"תרגום מסמך", docsSub:"PDF, וורד, תמונה או קובץ טקסט", pickFile:"בחירת קובץ", download:"הורדה",
  broadcast:"הודעה להרבה אנשים", broadcastSub:"כל אחד מקבל בשפה שלו", send:"שליחה", sentTo:"נשלח ל־{n}",
  phrases:"ביטויים שמורים", phrasesSub:"זמינים גם בלי אינטרנט", noPhrases:"עדיין אין ביטויים שמורים",
  settings:"הגדרות", backCheck:"להראות לי איך הצד השני יבין את ההודעה (בדיקה הפוכה)",
  culture:"להזהיר אותי אם משהו עלול להישמע לא מנומס בתרבות של הצד השני", notify:"התראות", enable:"הפעלה",
  logout:"יציאה", help:"הוראות", sharedTitle:"תרגום", sendToSelf:"שמור במתרגם שלי",
  members:"{n} משתתפים", you:"אתה", error:"משהו השתבש. נסה שוב.", noChats:"עדיין אין שיחות — לחץ + כדי להתחיל",
  addContact:"הוספת איש קשר", invite:"הזמנה", contacts:"אנשי קשר", install:"התקנת האפליקציה",
  installSub:"הוספה למסך הבית — אייקון כמו אפליקציה רגילה", loading:"טוען…",
  helpHtml:`<h3>חדש בעדכון 30</h3><ul><li><b>תרגום חי בקול (ניסיון)</b> — בשיחה בין שני אנשים בשפות שונות, מסמנים "תרגום חי בקול". הצד השני מקבל הודעה בשפה שלו, ורק אם הוא לוחץ "מסכים" זה מתחיל. אז שומעים את הצד השני מתורגם כבר בזמן שהוא מדבר, והקול המקורי נשמע חלש ברקע. כל אחד מפעיל אצלו, ומי שהסכים יכול להפסיק בכל רגע. יש מכסת דקות ליום, וכשהיא נגמרת השיחה ממשיכה בתרגום הרגיל.</li></ul><h3>חדש בעדכון 28</h3><ul><li>האתר מתעדכן לבד: כשיש גרסה חדשה הוא נטען מחדש מעצמו, כשאתה במסך הראשי ולא כותב או באמצע שיחה.</li><li>אם האתר לא נטען, אתה נשאר מחובר ומופיע כפתור "נסה שוב".</li><li>הודעות שגיאה מופיעות בשפה שלך.</li></ul><h3>חדש בעדכון 27</h3><ul>
<li><b>קול גבר או אישה בהקראה</b> — הגדרות ← "מי מקריא את ההודעות". חל על כפתור ההשמעה בכל השיחות. בפעם הראשונה קול הגבר לוקח כמה שניות.</li></ul>
<h3>חדש בעדכון 26</h3><ul>
<li><b>דיווח על משתמש</b> — לוחצים על שם השיחה ← "דיווח על המשתמש". בקבוצה, 🚩 ליד השם. הדיווח מגיע רק למפעיל האתר.</li>
<li><b>מספרי טלפון מוסתרים</b> — בקבוצה לא רואים את המספרים של האחרים. בשיחה פרטית המספר מופיע רק אחרי שהצד השני כתב לך.</li>
<li><b>מחיקת חשבון</b> — הגדרות ← "מחיקת החשבון שלי". המחיקה סופית.</li></ul>
<h3>חדש בעדכון 25</h3><ul>
<li><b>סקר</b> — 📎 ← "סקר": כותבים שאלה ואפשרויות, וכל אחד רואה ומצביע בשפה שלו. לחיצה נוספת מבטלת את ההצבעה.</li>
<li><b>מדבקות</b> — 📎 ← "מדבקות". הכיתוב מתורגם לצד השני.</li>
<li><b>מיקום חי</b> — 📎 ← "מיקום חי", ל-15 או 60 דקות. עובד כל עוד האפליקציה פתוחה על המסך.</li>
<li><b>שפה שנייה ותצוגה לפני שליחה</b> — ⋮ בשיחה ← "שפה שנייה".</li>
<li><b>תמלול אחרי שיחה</b> — נפתח לבד בסוף שיחה, עם סיכום. אפשר לפתוח שוב ב-⋮. הוא נשמר רק במכשיר שלך.</li>
<li><b>נעילה בקוד</b> — הגדרות ← "נעילה בקוד". הקוד נועל את המסך, ולא מצפין את הנתונים.</li></ul>
<h3>חדש בעדכון 24</h3><ul>
<li><b>מהירות השמעה</b> — לוחצים על ×1 ליד הודעה קולית ועוברים בין 1, ‏1.5, ‏2 ו־0.75. הבחירה נשמרת.</li>
<li><b>הודעות ישנות</b> — בשיחה ארוכה גוללים למעלה ולוחצים "הודעות ישנות יותר".</li>
<li><b>הרצאה מתורגמת</b> — כל משפט מתורגם פעם אחת לכל שפה, ומגיע יחד לכל המאזינים בשפה הזאת.</li>
<li><b>השפה שלך כבר מהמסך הראשון</b> — מסכי הפתיחה והכניסה מוצגים ב־10 שפות, עוד לפני ההרשמה.</li></ul>
<h3>חדש בעדכון 23</h3><ul>
<li><b>אין כפתורים שותקים</b> — כשחסר משהו (טקסט, אנשים, קוד), האפליקציה אומרת מה חסר ועוברת לשדה הזה.</li>
<li><b>מילון</b> — מילה שכתבת בהגדרות השיחה נשמרת כשלוחצים שמירה, גם בלי ללחוץ על הוספה.</li>
<li><b>מעבר להודעה</b> — לחיצה על הודעה מצוטטת או נעוצה תמיד מראה בבירור איזו הודעה זו.</li>
<li><b>פנים מול פנים</b> — התרגום בחצי העליון כהה וקריא, וכל הכפתורים נכנסים גם במסך קטן.</li></ul>
<h3>חדש בעדכון 22</h3><ul>
<li><b>שליחה בטוחה יותר</b> — תמונה, קובץ או מיקום מגיעים תמיד לשיחה שממנה נשלחו, גם אם עברת לשיחה אחרת בזמן ההעלאה.</li>
<li><b>בדיקת התרגום</b> — תרגום שחזר בשפה לא נכונה מתורגם שוב לפני שהוא נשלח או מוצג.</li>
<li><b>בלי חיבור</b> — כשמשהו לא מצליח, האפליקציה אומרת את זה. יציאה ממכשיר אחד כבר לא מנתקת את האחרים.</li></ul>
<h3>חדש בעדכון 21</h3><ul>
<li><b>🎓 תיקון ההרצאה המתורגמת</b> — המרצה נקלט רק בשפה שהוא בחר באפליקציה, והיא כתובה ליד 🎤. דיבור ארוך נחתך בהפסקה, ולא באמצע מילה. אותה נעילה פועלת גם בפנים מול פנים ובהודעות קוליות.</li>
<li><b>📷 תיקון המצלמה המתרגמת</b> — כל שורה נבדקת. אם היא לא באמת תורגמה לשפה שבחרת, היא מתורגמת שוב לפני שהיא מוצגת. הטקסט הגדול הוא התרגום, והקטן מתחתיו הוא המקור. כך גם בתמונות בתוך שיחה.</li></ul>
<h3>חדש בעדכון 20</h3><ul>
<li><b>📝 תיקון המתמלל</b> — כל מילה נכתבת פעם אחת, בלי חזרות, והפסקה בדיבור כבר לא מוחקת את מה שאמרת. אם זיהוי הדיבור של הטלפון לא קולט, המתמלל עובר לבד להקלטה: מדברים, לוחצים שוב כדי לעצור, והטקסט מופיע.</li></ul>
<h3>חדש בעדכון 19</h3><ul>
<li><b>שיחה נקייה יותר</b> — רעש רקע, חבטה או תזוזה כבר לא נחשבים דיבור, ולכן "חכה, … מדבר" מופיע רק כשיש קול אמיתי. הכתוביות של כל צד נשארות בשפה שהוא בחר. הכי טוב לדבר עם אוזניות, ולא לשים שני טלפונים שנמצאים באותה שיחה אחד ליד השני.</li></ul>
<h3>חדש בעדכון 18</h3><ul>
<li><b>⏳ "חכה, … מדבר"</b> — בשיחה, מהרגע שצד אחד מתחיל לדבר ועד שהתרגום מגיע, כל השאר רואים את השם שלו ובקשה לחכות, כל אחד בשפה שלו.</li>
<li><b>👥 שיחת ועידה</b> — בקבוצה לוחצים על 📞. הטלפון מצלצל אצל כולם, וכל אחד שומע את הקולות ומקבל כתוביות בשפה שלו, עם שם הדובר. מי שפספס את הצלצול נכנס לקבוצה ולוחץ 📞 כדי להצטרף. קול בלבד, מתאים לקבוצות קטנות.</li></ul>
<h3>חדש בעדכון 17</h3><ul>
<li><b>⚡ כתוביות מהירות יותר בשיחה</b> — במחשב המילים נכתבות תוך כדי דיבור. בטלפון נשלחים קטעים קצרים יותר, ומשפט שנתקע לא מעכב את הבא. ליד כל משפט, ⏱ מראה כמה שניות לקח התרגום.</li>
<li><b>🎤 שומעים גם דיבור חלש</b> — בהודעות קוליות, בהכתבה, בפנים מול פנים, בשיחות ובהרצאות, קול חלש מוגבר לבד. בזמן הקלטת הודעה קולית יש פס שזז ומראה ששומעים אותך. אם הוא לא זז, בדוק את המיקרופון. הקלטות ישנות נשארות כמו שהיו.</li></ul>
<h3>חדש בעדכון 16</h3><ul>
<li><b>📞 שיחות גם ברשת חסומה</b> — אם הרשת חוסמת חיבור ישיר, השיחה עוברת לבד תוך כ-12 שניות לקול דרך השרת, עם עיכוב קל ועם כתוביות. וידאו צריך חיבור ישיר; בלעדיו השיחה ממשיכה בקול.</li>
<li><b>שיחה ברורה יותר</b> — שומעים את הצד השני בעוצמה מלאה, והקול שלו יורד רק בזמן שהתרגום מוקרא. התרגומים מוקראים אחד אחרי השני, והמילה הראשונה במשפט כבר לא נחתכת.</li>
<li><b>הודעות</b> — הודעות שהגיעו כשהאפליקציה הייתה ברקע מופיעות כשחוזרים. טקסט שהתחלת לכתוב נשמר כשעוברים בין שיחות.</li></ul>
<h3>חדש בעדכון 15</h3><ul>
<li><b>✏️ עריכה ו-🗑️ מחיקה אצל כולם</b> — לוחצים על הודעה ששלחת ← "⋯ עוד": "עריכת ההודעה" מתקנת אותה, והצד השני מקבל את התרגום המתוקן עם סימון "נערך". "מחיקה אצל כולם" מוחקת אותה גם אצל הצד השני.</li>
<li><b>📦 ארכיון</b> — לחיצה ארוכה על שיחה ברשימה ← "העברה לארכיון". השיחה נעלמת מהרשימה בלי להימחק. למעלה ברשימה מופיע "ארכיון" כדי לראות אותן ולהחזיר. הארכיון נשמר בכל מכשיר בנפרד.</li>
<li><b>📝 מתמלל</b> — ליד כפתור ההקלטה יש כפתור חדש. לוחצים ומדברים: המילים נכתבות בתיבה תוך כדי דיבור, ולחיצה נוספת עוצרת. המתמלל מקשיב רק לשפה שלך (השפה שבחרת באפליקציה), כדי שלא יתבלבל עם שפה אחרת. אפשר לתקן אותו ורק אז לשלוח. שונה מהודעה קולית: כאן נשלח טקסט ולא הקלטה.</li></ul>
<h3>חדש בעדכון 14</h3><ul>
<li><b>🎥 שיחות וידאו עם כתוביות</b> — בשיחה פרטית לוחצים על 🎥. רואים אחד את השני, והכתוביות המתורגמות רצות על המסך. 📷 מכבה את המצלמה, 🔄 מחליף למצלמה האחורית.</li>
<li><b>💡 תשובות מוכנות</b> — מתחת להודעה האחרונה שקיבלת מופיעות 3 תשובות קצרות בשפה שלך. לוחצים, והתשובה נשלחת מתורגמת. אפשר לכבות בהגדרות.</li>
<li><b>שיתוף מכל אפליקציה</b> — מסמנים טקסט בוואטסאפ, במייל או באתר ← שתף ← ChatTranslate. התרגום מופיע מיד; אפשר לבחור שפה אחרת, להעתיק או להשמיע.</li>
<li><b>קיצורי דרך</b> — לחיצה ארוכה על סמל האפליקציה פותחת: תרגום מהיר, מצלמה מתרגמת, פנים מול פנים.</li></ul>
<h3>חדש בעדכון 13</h3><ul>
<li><b>🕐 שעון עולמי</b> — כלים ← "שעון עולמי": השעה המקומית אצל כל איש קשר, והאם זה זמן טוב להתקשר. גם בשיחה פרטית מופיע למעלה "🕐 אצלו 22:10".</li>
<li><b>📛 השם שלי בעולם</b> — בכלים: כותבים שם ורואים איך כותבים אותו ב-20 אלפביתים, עם 🔊.</li>
<li>ההוראות האלה וכל הטקסטים של האפליקציה מתורגמים עכשיו אוטומטית לכל השפות שהאפליקציה תומכת בהן.</li>
<li><b>🌐 דף האפליקציה</b> — דף שמסביר את ChatTranslate, לשליחה לחברים וללקוחות (הכפתור בראש ההוראות).</li></ul>
<h3>חדש בעדכון 12 — מראה חדש</h3><ul>
<li>שיחה נקייה יותר: פס עליון לבן, רקע עדין של אותיות, ותווית קטנה "🌐 מתאילנדית" על הודעות מתורגמות — לחיצה עליה מציגה את המקור.</li>
<li>לחיצה על הודעה מציגה 4 פעולות עיקריות (השב, העתק, השמע, מקור); כל השאר תחת "⋯ עוד".</li>
<li>תווית שפה על התמונה של כל איש קשר, אנימציית אותיות בזמן תרגום, הגדרות מסודרות בכרטיסים, מצב כהה אמיתי ומסכי היכרות למשתמשים חדשים.</li></ul>
<h3>חדש בעדכון 10</h3><ul>
<li><b>🎓 הרצאה מתורגמת</b> — כלים ← "הרצאה מתורגמת" ← "אני המרצה". מופיעים QR וקוד; המאזינים סורקים (או מקלידים את הקוד) ורואים את הדברים שלך בזמן אמת בשפה שלהם, עם אפשרות הקראה. ⏸️ עוצר, ■ מסיים.</li>
<li><b>⏰ הודעה מתוזמנת</b> — 📎 ← "הודעה מתוזמנת": כותבים, בוחרים שעה, וההודעה מתורגמת ונשלחת לבד (גם אם הטלפון כבוי). באותו חלון יש רשימה עם אפשרות ביטול.</li>
<li><b>🧠 מפת חשיבה</b> — ⋮ בשיחה ← "מפת חשיבה של השיחה": הנושאים העיקריים ומה נאמר בכל אחד, בצורת מפה.</li>
<li><b>כמה תגובות</b> — אפשר עכשיו לשים כמה סמלים שונים על אותה הודעה.</li>
<li><b>🤖 זיהוי דובר אוטומטי</b> במצב פנים מול פנים — מסמנים ולוחצים על איזה 🎤 שרוצים; האפליקציה מזהה את השפה ומתרגמת לצד השני.</li>
<li><b>שפות מומלצות</b> — בחלון בחירת השפה מוצעות ⭐ שפות לפי הטלפון והאזור שלך.</li>
<li><b>📞 שיחות קול מתורגמות</b> — בשיחה פרטית לוחצים על 📞 למעלה. אתה מדבר בשפה שלך, הצד השני שומע אותך, ובנוסף רואה (ויכול לשמוע בהקראה) את התרגום בשפה שלו. אתה רואה את מה שהוא אמר מתורגם לשפה שלך. 🎙️ משתיק את המיקרופון, הכפתור האדום מנתק. עובד הכי טוב ב‑Wi‑Fi; יש רשתות סלולריות שחוסמות שיחה ישירה.</li>
<li><b>🎬 סרטון עם כתוביות</b> — כלים ← "סרטון עם כתוביות": בוחרים סרטון, בוחרים שפה ולוחצים "צור כתוביות". הכתוביות מופיעות על הסרטון (גם במסך מלא), אפשר להציג גם את המקור, לשנות גודל, לקפוץ לכל שורה ולהוריד קובץ SRT. מתחת לסרטון שנשלח בשיחה יש כפתור "כתוביות בשפה שלי".</li></ul>
<h3>חדש בעדכון 9</h3><ul>
<li><b>✨ שיפור / טון</b> — כפתור ליד שדה הכתיבה: מתקן שגיאות, או הופך את ההודעה לרשמית / ידידותית / מכבדת, לפני השליחה.</li>
<li><b>🌐 תצוגת תרגום</b> (בתפריט ⋮ של השיחה): תרגום בלבד, תרגום + מקור (עם קו מפריד), או בלי תרגום. שם גם בוחרים מהירות וקול הקראה לשיחה.</li>
<li><b>לחיצה על הודעה של הצד השני</b>: 🛠️ "התרגום לא נכון" — כותבים תרגום נכון ואפשר להוסיף מונח למילון השיחה; 📝 "תיקון / הערה" — תיקון בקו אדום וירוק שגם הצד השני רואה; 🗣️ "איך מבטאים"; 🔍 "פירוש מילה" — פירוש, דרכים אחרות להגיד, הגייה, ושמירה ל"המילים שלי"; 🔗 "סיכום הקישור".</li>
<li><b>📚 המילים שלי</b> (בכלים): כל המילים ששמרת, הקראה ותרגול בכרטיסיות. "מילת היום" מופיעה למעלה במסך הצ'אטים.</li>
<li><b>📖 ספר ביטויים</b> (בכלים ← ביטויים שמורים): ביטויים מוכנים למסעדה, רופא, נסיעות, קניות, עבודה וחירום — בכל שפה.</li>
<li><b>📥 בקשות</b>: הודעות מאנשים שלא באנשי הקשר מופיעות בלשונית נפרדת. אפשר לשמור אותם כאיש קשר.</li>
<li><b>📬 פספסת הרבה הודעות?</b> כשנכנסים לשיחה עם 15 הודעות חדשות ומעלה מופיע כפתור סיכום.</li>
<li><b>💱 המרה</b>: סכום כסף או יחידות (מייל, פאונד, °F…) בהודעה — מוצגת המרה למטבע וליחידות שלך.</li>
<li><b>📎 צירוף</b>: אפשר לבחור כמה תמונות בבת אחת; 🎙️ "הכתבה" (או הכפתור 📝 ליד ההקלטה) — מדברים והטקסט נכתב בתיבה לפני השליחה.</li>
<li><b>📤 ייצוא שיחה</b> לקובץ טקסט עם המקור והתרגום (בתפריט ⋮).</li>
<li><b>תחום השיחה</b>: בחלון ההקשר יש כפתורי תחום (רפואה, עסקים, בנייה…) שמשפרים את דיוק התרגום.</li>
<li><b>מצלמה חיה</b>: מצב "חפצים" — מצלמים חפץ ומקבלים את שמו בשפה שבחרת + איך מבטאים.</li>
<li><b>פנים מול פנים</b>: גודל טקסט והקראה אוטומטית — למעלה במסך.</li>
<li><b>הגדרות</b>: "שפות שלא לתרגם", צבעי האפליקציה ומצב כהה.</li></ul><h3>מה זה ChatTranslate?</h3><p>צ'אט שבו כל אחד כותב וקורא בשפה שלו. אתה כותב בשפה שלך — הצד השני רואה בשפה שלו, וגם להפך.</p>
<h3>התחלה</h3><p>בפעם הראשונה: "הרשמה" — מייל וסיסמה (לפחות 6 תווים), ואז ממלאים שם, מספר טלפון ושפה. בפעמים הבאות ובטלפון אחר: "כניסה" עם אותו מייל וסיסמה. שכחת סיסמה? "שכחתי סיסמה" שולח קישור למייל. אפשר לשנות סיסמה בהגדרות.</p>
<h3>פתיחת שיחה</h3><p>לוחצים <b>+</b>, כותבים שם לאיש הקשר (איך שאתה רוצה לזכור אותו) ומספר טלפון, או סורקים את קוד ה-QR של הצד השני. אם הוא עוד לא רשום — אפשר לשלוח לו הזמנה בוואטסאפ או במייל. בפתיחת שיחה אפשר לכתוב במשפט על מה היא — זה משפר את התרגום.</p>
<h3>שיחות וקבוצות</h3><p>במסך הראשי שני כפתורים: "שיחות" (אחד על אחד) ו"קבוצות". נקודה ירוקה ליד תמונה = מחובר עכשיו. בתוך שיחה רואים למעלה "מחובר" או "נראה לאחרונה".</p>
<h3>בתוך שיחה</h3><p>לחיצה על הודעה: הצגת המקור, השמעה בקול, <b>לא הבנתי</b> — הסבר במילים פשוטות, שמירת ביטוי, הצמדה והעתקה. ✓ = נשלח, ✓✓ כחול = נקרא.</p>
<h3>סמיילים</h3><p>בשורת הכתיבה יש כפתור 😊 שפותח את כל הסמיילים.</p>
<h3>תגובות, תשובה, העברה ושיתוף</h3><p>לחיצה על הודעה פותחת שורת תגובות (👍 ❤️ 😂 ועוד) וכפתורים: השב, העבר לשיחה אחרת, ושתף לוואטסאפ או לכל אפליקציה. אפשר גם להחליק הודעה הצידה כדי לענות עליה.</p>
<h3>פרטי שיחה</h3><p>לחיצה על השם או התמונה למעלה בשיחה: הצמדת השיחה לראש הרשימה, הודעות נעלמות, כל המדיה, הקבצים והקישורים, וניקוי הצ'אט. לחיצה ארוכה על שיחה ברשימה פותחת תפריט מהיר.</p>
<h3>תמונת פרופיל</h3><p>בהגדרות — לחיצה על העיגול למעלה.</p>
<h3>קבצים</h3><p>בכפתור 📎 ← "קובץ מהתיקיות" אפשר לשלוח כל קובץ (עד 50MB).</p>
<h3>תמונות</h3><p>לחיצה על תמונה פותחת אותה על כל המסך. אפשר להגדיל עם שתי אצבעות או לחיצה כפולה, ולהוריד.</p>
<h3>החלפת שפה</h3><p>כפתור 🌐 למעלה. אחרי ההחלפה כל האפליקציה וכל השיחות — כולל ההיסטוריה וההקלטות — מוצגות בשפה החדשה.</p>
<h3>כפתור הצירוף (📎)</h3><p>תמונה, תרגום מתמונה (הטקסט שבתמונה מתורגם), מיקום, ומשימה — הצד השני יכול לסמן שבוצעה.</p>
<h3>הודעות קוליות</h3><p>לוחצים על המיקרופון, מדברים, ולוחצים שליחה (או ✕ לביטול). ההקלטה הופכת לטקסט, מתורגמת, והצד השני יכול לשמוע אותה בשפה שלו.</p>
<h3>תפריט השיחה (⋮)</h3><p>סיכום השיחה, חיפוש בשיחה, הגדרות שיחה (על מה השיחה ומילים קבועות), ומצב פנים מול פנים — טלפון אחד בין שני אנשים, כל צד לוחץ ומדבר.</p>
<h3>המתרגם שלי</h3><p>צ'אט עם עצמך. בוחרים למעלה שפה, כותבים או מדברים, ומקבלים את התרגום. גם תמונות מתורגמות.</p>
<h3>התפריט הראשי</h3><p>מצלמה חיה — מכוונים על שלט או תפריט ורואים תרגום. תרגום מסמך. הודעה להרבה אנשים — הודעה אחת, כל אחד מקבל בשפה שלו. ביטויים שמורים — עובדים גם בלי אינטרנט.</p>
<h3>שיתוף מאפליקציות אחרות</h3><p>בוואטסאפ או בכל אפליקציה: שיתוף ← ChatTranslate, והטקסט נפתח מתורגם.</p>
<h3>לוח מנהל (רק למנהל)</h3><p>בתפריט הראשי: מספר משתמשים, פעילות, הודעות ביום, מדינות ושפות, ורשימת כל המשתמשים עם מייל, טלפון ומכשיר. מתחת לכל הודעה יש כפתור 📋 העתקה — בהודעה שאתה שלחת — מעתיק את התרגום (מה שהצד השני קיבל); בהודעה שקיבלת — את התרגום לשפה שלך. למעלה בלוח המנהל: החלפת תמונת האפליקציה (מופיעה אצל כולם במסך הכניסה ולמעלה באפליקציה). אפשר לחסום משתמש, להחליף או להסיר תמונת פרופיל של כל משתמש (לחיצה על התמונה שלו ברשימה), ולהוריד את הרשימה כקובץ CSV.</p>
<h3>התראות</h3><p>במסך הראשי מופיע כרטיס "הפעלת התראות" — לוחצים "הפעלה" ומאשרים. מאז מגיעה התראה לטלפון על כל הודעה חדשה, גם כשהאפליקציה סגורה, בשפה שלך. אפשר גם מההגדרות. באייפון צריך קודם להוסיף את האפליקציה למסך הבית.</p>
<h3>הגדרות</h3><p>בדיקה הפוכה — רואים איך הצד השני יבין אותך. אזהרת תרבות — אזהרה לפני שליחת משהו שעלול להישמע לא מנומס. התראות.</p>`,
};
