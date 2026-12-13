# سوكا — سكرتيرة يمنى الصوتية

Static PWA for **سوكا** (Soka), Yomna Ramdan's Egyptian Arabic voice secretary. The page embeds a public ElevenLabs Conversational AI widget, a holographic portrait, work shortcuts, and share / direct-call actions. No API keys or secrets are in the repo.

## Agent

- Name: سوكا
- Agent ID: `agent_9201m9m8ht0rexx9cw3m07m7f7mc`
- Auth: public (`enable_auth: false`)
- Voice: Yasmine (`ar-egyptian`, Egyptian Arabic, `eleven_flash_v2_5`)
- Direct link: https://elevenlabs.io/app/talk-to?agent_id=agent_9201m9m8ht0rexx9cw3m07m7f7mc

سوكا answers in Egyptian Arabic, takes the caller's name, reason, and contact number, and passes the message to Yomna. Work chips copy a suggested opening line and start the real call. They do not pretend to run a separate tool.

## Cloudflare Pages

Deploy from the repository root. There is no build step.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Build command | *(none)* |
| Build output directory | `.` |

`_headers` allows the microphone for this site and ElevenLabs, and sets `Service-Worker-Allowed: /` on `sw.js`. It does not block `unpkg.com` or `elevenlabs.io`.

The service worker caches only the app shell (HTML, CSS, JS, manifest, icons). ElevenLabs, unpkg, and Google Fonts are never cached.

If the agent allowlist is enabled later, add the Pages domain there. The widget only works while the agent stays public.

## Install on iPhone

1. Open the deployed HTTPS site in Safari.
2. Tap مشاركة (Share).
3. Tap إضافة إلى الشاشة الرئيسية (Add to Home Screen).
4. Open سوكا from the home screen. It launches standalone with a dark status bar.

The page shows the same hint until it is dismissed or already installed. Desktop Chrome and Edge can install it from the address bar.

## Test

1. Open the site on HTTPS (`localhost` is fine). Microphone access needs a secure context.
2. Confirm RTL Arabic, the سوكا portrait, the status متاحة للرد باللهجة المصرية, and the four skill pills.
3. Tap a work chip. The opening line is copied, a toast appears, and the call button starts.
4. Allow the microphone and speak Egyptian Arabic. The orb glow speeds up while the call is active.
5. Tap مشاركة الرابط and confirm the share sheet, or that the link is copied.
6. Tap فتح المحادثة مباشرة and confirm the ElevenLabs talk-to page for this agent.
7. On iPhone, use Share → Add to Home Screen and reopen سوكا from the icon.
