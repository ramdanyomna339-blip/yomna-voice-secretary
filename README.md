# سوكا — سكرتيرة يمنى الصوتية

Static site for **سوكا** (Soka), Yomna Ramdan's Egyptian Arabic voice secretary. The page is a public ElevenLabs Conversational AI widget with a dark holographic portrait, a short skills row, and share / direct-call actions. No API keys or secrets are used.

## Agent

- Name: سوكا
- Agent ID: `agent_9201m9m8ht0rexx9cw3m07m7f7mc`
- Auth: public (`enable_auth: false`)
- Voice: Yasmine (`ar-egyptian`, Egyptian Arabic, `eleven_flash_v2_5`)
- Direct link: https://elevenlabs.io/app/talk-to?agent_id=agent_9201m9m8ht0rexx9cw3m07m7f7mc

سوكا answers in Egyptian Arabic, takes the caller's name, reason, and contact number, and passes the message to Yomna.

## Cloudflare Pages

Deploy from the repository root. There is no build step.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Build command | *(none)* |
| Build output directory | `.` |

`_headers` allows the microphone for this site and ElevenLabs. It does not block `unpkg.com` or `elevenlabs.io`.

If the agent allowlist is enabled later, add the Pages domain there. The widget only works while the agent stays public.

## Test

1. Open the site on HTTPS (`localhost` is fine). Microphone access needs a secure context.
2. Confirm the page is RTL Arabic, the title is سوكا, the holographic portrait moves, and the status says متاحة للرد باللهجة المصرية.
3. Check the four skill pills and the three steps: allow the mic, tap the call button, speak Egyptian Arabic.
4. Tap مشاركة الرابط and confirm the share sheet, or that the link is copied.
5. Tap فتح المحادثة مباشرة and confirm the ElevenLabs talk-to page for this agent.
6. Tap the widget call button, allow the microphone, and talk to سوكا in Egyptian Arabic.
