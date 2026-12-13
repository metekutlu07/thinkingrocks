# Thinking Rocks

A public archive at `/` and a password-protected studio at `/studio/`. The studio streams Qwen replies through a Netlify Function and stores drafts and published snapshots in Netlify Blobs. Public reads access published snapshots only.

## Deploy on Netlify

1. Import the GitHub repository as a new Netlify project. Netlify reads the function and publish paths from `netlify.toml`.
2. Activate Alibaba Cloud Model Studio in the Singapore region. Enable **Free Quota Only** in Model Studio before using the endpoint if you want inference to stop at the free limit.
3. Add these environment variables to the Netlify site with Functions access. Redeploy after adding them.

| Name | Value |
|---|---|
| `STUDIO_PASSWORD` | A random secret of at least 32 characters. Generate one with a password manager or `openssl rand -hex 32`. |
| `QWEN_API_KEY` | The key for your Singapore Model Studio workspace. |
| `QWEN_BASE_URL` | The OpenAI-compatible base URL from Model Studio, ending in `/compatible-mode/v1`. Copy the workspace-specific URL from the console. |
| `QWEN_MODEL` | Optional. Defaults to `qwen3-vl-plus`. Use a model that supports thinking mode in your region. |

4. Open the Netlify URL and sign in at `/studio/`. Ask a question and check that thinking text and the answer both appear. Save the exchange as a draft. Open the public archive in a signed-out window, then publish the entry and check it there. Select **Include thinking text in public entry** only if you want that text to be public.
5. Connect `thinkingrocks.com` in Netlify domain management once the preview works.

Keep the password and key in Netlify's environment settings. The chat, draft and publishing endpoints require the studio session. Sessions last eight hours. Rotating the studio password invalidates existing sessions.

## Entry 000 and imported transcripts

To archive Entry 000 or another local exchange, open **Import a transcript** and paste the question, thinking text, and answer separately. Saving creates a private draft.

## Use the studio

Create an entry for field notes, up to three study images, and a Qwen conversation. The studio compresses JPEG, PNG and WebP files to JPEG study copies before saving. Keep your high-resolution originals elsewhere.

Select **Send current notes and images with this question** to attach the current material to a Qwen call. This setting is off when you open an entry or start a new one. It sends up to 12,000 characters of notes, plus the active captions and images. Each entry holds up to eight turns. Save the draft before refreshing or leaving.

Publishing copies the saved entry into the public archive. Changes to a saved draft do not change its public copy until you update that copy. The thinking text is optional. Public reads make no model calls.

The studio sets temperature to 0.6 and requests a 512-token thinking budget and a 1,200-token generation cap.

## Collection and Qwen sources

The public site displays only published snapshots plus three licensed reference photographs. The private Collection view gathers your saved study images across entries. Source and license links appear with the reference photographs.

Pin an entry or reference photograph to use it in a request. Find related entries searches saved titles, captions and notes by words from the question and the attached notes. If needed, it fills remaining places with recent entries. The API includes up to three sources, with a limited excerpt and at most one photograph per archive source. It records the titles consulted in the private transcript. The current entry’s images are a separate opt-in. The model’s answers do not change the archive.

The Space Grotesk font is distributed under the SIL Open Font License included alongside the font.

## Voice in the private studio

Choose a voice language, click **Dictate**, then review the transcription in the question field before sending it. **Speak replies** plays the completed answer through browser speech synthesis. **Stop audio** interrupts playback, and **Read reply aloud** replays a saved reply. Thinking text is excluded from playback.

The studio saves transcript text with the entry. It does not record or store audio. Speech recognition depends on the browser and may use a browser-provided online service. Typing remains available when the microphone or recognition is unavailable. No new environment variables are required.

## Optional hosted voice audition

In the Singapore Model Studio Free Quota tab, locate **qwen3-tts-flash** and enable **Stop-on-Exhaust** if you want to limit speech generation to its separate free quota. This is separate from the quota for qwen3-vl-plus. To expose **Voice audition · Alibaba** in the private studio, add `QWEN_TTS_ENABLED=true` to the Netlify Functions environment and redeploy. The audition reuses the configured Singapore `QWEN_API_KEY` and `QWEN_BASE_URL`.

Use the test passage, load the latest answer in full, or prepare a shorter spoken version. Compare the same passage with any of the listed voices. Full answers can require several TTS requests, which the studio combines into one audio clip. Enable With Speak replies enabled, a question entered with Speak generates a full answer in the selected voice. Beijing-Xiaodong (Dylan) is the default. The language follows the microphone setting when supported. Select Use the selected voice for typed questions too to extend hosted playback to typed turns. Hosted auditions send only the spoken passage to the speech model. Shortening sends the latest written answer to the chat model. Speech clips stay in the current page and are not written to the collection. The built-in voice and the original written transcript remain available. Hosted auditions offer English, French and Mandarin. Use the built-in voice for Turkish.
