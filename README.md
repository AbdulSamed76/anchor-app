# Anchor

A faith-based recovery app for Muslims, built with **React Native + Expo (SDK 58)** and TypeScript. The screens follow the Anchor Figma design: Outfit font, white pages, forest and sage greens.

## What works in this build

- **Welcome, Log in, Sign up.** Email + password, or Google, through Supabase. Until Supabase is connected (see below) the app runs in **demo mode**: one account per phone, password stored only as a salted hash, Google turned off.
- **About you.** Brother or sister, age, the private content-type question, reasons and the consequence for a 3rd slip. These answers and all progress stay on the phone.
- **Home.** Check-in, 30-bead streak ring with the flame, totals, I need help now, Qur'an and stories tiles, fasting days, ayah and hadith of the day, private support card, mood check with the helpline.
- **I need help now.** Breathe, bubble game, Why I'm stopping (mercy and warning verses), dhikr counter, talk to a counsellor, log the urge.
- **I slipped.** What happened, ghusl guide, repair deeds with evidence and how-to, 100 × astaghfirullah counter, well done.
- **Qur'an.** All 114 surahs (Uthmani Arabic + Pickthall 1930), search, continue reading, larger text. **Stories** with illustrations, part by part.
- **Friends, Messages, Chat, Counsellors.** Working screens on sample people; brothers only see brothers and sisters only see sisters. They need a server before real people can connect.
- **Me and Settings.** Progress, milestones, 8-week calendar, urge patterns; account, plan, reminders, theme, larger text, log out, delete data.

**Not yet:** real friends and messaging (needs Supabase tables), reminders and the content blocker (need a development build).

## Connect Supabase (email, password and Google sign-in)

1. Create a free project at https://supabase.com.
2. In **Project Settings > API**, copy the **Project URL** and the **anon public key**.
3. In the project folder, copy `.env.example` to `.env` and paste them in:
   ```
   EXPO_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=eyJ...
   ```
4. **Google:** in Supabase go to **Authentication > Sign In / Providers > Google**, turn it on and paste a Google OAuth client ID and secret (made in Google Cloud Console, as Supabase explains on that page). Then in **Authentication > URL Configuration**, add `anchor://auth-callback` and `exp://**` to the redirect URLs.
5. Restart `npx expo start`. The "Demo mode" line on the login screen disappears.

The `.env` file is not uploaded to GitHub.

## Switch on Sabr's AI (Claude)

Sabr the camel's replies come from Claude through a small server function, `supabase/functions/sabr`, so the AI key never ships inside the app. Supabase must be connected first (above).

1. Get an Anthropic API key at https://console.anthropic.com (Settings > API keys). It is paid per use; one short reply costs a fraction of a cent.
2. Install the Supabase CLI (`npm install -g supabase`), then in the project folder run:
   ```
   supabase login
   supabase link --project-ref <your project ref>
   supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
   supabase functions deploy sabr
   ```
3. Open Sabr in the app and send a message. Until these steps are done, Sabr says his "thinking brain isn't connected yet".

Talking to Sabr out loud ("Tap and talk") uses `expo-speech-recognition`, which turns speech into text on the phone. It works in the development build (see Protection below) and in Chrome or Edge on a computer, but not in Expo Go. Typing works everywhere.

Only signed-in users can use it. The app sends the recent chat and the age group, never the name, email or the private content-type answer. The first time, the app asks the person to agree.

## Switch on "Ask AI" (ChatGPT)

The Ask AI chat (on Home and Help) gets its replies from ChatGPT through a second server function, `supabase/functions/chat`, so the OpenAI key never ships inside the app. Supabase must be connected first (above).

1. Get an OpenAI API key at https://platform.openai.com/api-keys. It is paid per use.
2. In the project folder run:
   ```
   supabase secrets set OPENAI_API_KEY=sk-...
   supabase secrets set OPENAI_MODEL=gpt-6.1-terra   # optional: any chat model your key can use
   supabase functions deploy chat
   ```
3. Open Ask AI in the app and send a message. Until these steps are done, it says the AI chat "isn’t connected yet".

The same privacy rules as Sabr apply: only signed-in users, only the recent chat and the age group are sent, the person agrees first (`aiConsent`), and the chat is not saved.

## Protection (the blocker) needs a development build

The blocker is Android code in `modules/anchor-blocker`, so it **does not run in Expo Go** or on the web (those show phone-settings tips instead). Build the full app with EAS:

```
npx eas-cli@latest login
npx eas-cli@latest build --profile development --platform android
```

Install the APK it gives you on the phone, then run `npx expo start` and open the project from the new Anchor app (not Expo Go). For a build without the dev menu, use `--profile preview`.

What it does:
- **Website filter:** a VPN that carries only DNS lookups. Adult sites don't open in any browser or app; other lookups go to Cloudflare's family DNS (1.1.1.3). In Android's VPN settings, switch on "Always-on VPN" and "Block connections without VPN" for Anchor.
- **App watcher:** an accessibility service that reads words on screen in X, Telegram, browsers, Reddit, Instagram and TikTok, and closes pages with explicit words, accounts or channel names. It cannot see inside images or videos. The word lists are in `Blocklist.kt`.
- **Turn-off wait:** asking to turn protection off starts a wait that can't be skipped (1 hour, then 30 minutes longer each time, up to 3 hours). While the wait runs, Anchor's own pages in Android settings (its accessibility page, VPN page, App info and uninstall screens) send the person back to Anchor.

Google Play: an app using an accessibility service and a VPN must declare both in the Play Console and show a clear in-app explanation before switching them on.

## Get the code from GitHub

```
git clone https://github.com/AbdulSamed76/anchor-app.git
cd anchor-app
npm install
npx expo start
```
Or on GitHub click **Code > Download ZIP**, unzip it, and double-click `start-anchor.bat`.

## Quickest way: double-click `start-anchor.bat`

1. Install **Expo Go** on your Samsung from the Play Store.
2. Unzip this project, open the `anchor-app` folder, and double-click **start-anchor.bat**.
3. The first time, it installs Node.js. Close the window when it says so, then double-click the file again.
4. It installs the app's packages, then shows a QR code. Scan it with Expo Go.

If Windows shows "Windows protected your PC", click **More info**, then **Run anyway**. That message appears for any script downloaded from the internet. You can open the file in Notepad first to see exactly what it does.

## Run it on your Samsung (Windows 11), step by step

### 1. Install the tools on your laptop (one time)
1. Install **Node.js LTS** from https://nodejs.org (choose "LTS", then click Next through the installer).
2. Install **Git** from https://git-scm.com/download/win (optional, but recommended).
3. Install **Visual Studio Code** from https://code.visualstudio.com (to read and edit the code).

### 2. Install Expo Go on your phone
On your Samsung, open the **Play Store**, search for **Expo Go**, and install it.

> Expo Go must support **SDK 58**. If Expo Go says the project's SDK is not supported, update Expo Go from the Play Store.

### 3. Open the project
1. Unzip `anchor-app.zip`, for example to `C:\Projects\anchor-app`.
2. Open **PowerShell** in that folder: open the folder in File Explorer, then type `powershell` in the address bar and press Enter.
3. Install the packages (one time, takes a few minutes):
   ```
   npm install
   ```

### 4. Start it
```
npx expo start
```
A **QR code** appears. Your laptop and phone must be on the **same Wi-Fi**. Open **Expo Go** on the Samsung and tap **Scan QR code**. The app opens on your phone. When you save a file in VS Code, the phone updates by itself.

If the phone cannot connect (for example on school or hotel Wi-Fi), run:
```
npx expo start --tunnel
```

### Useful commands
| Command | What it does |
| --- | --- |
| `npx expo start` | Start the app for Expo Go |
| `npx expo start --clear` | Start with the cache cleared (use if something looks stale) |
| `npx tsc --noEmit` | Check for type errors |
| `npx expo lint` | Check code style |
| `npx expo start --web` | Open it in a browser on the laptop |

---

## Project structure

```
src/
  app/                 Screens. Every file here is a route (Expo Router).
    _layout.tsx        Fonts, data store, screen stack
    (tabs)/            Home, Messages, Friends, Me (bottom tabs, behind login)
    login.tsx  register.tsx  help.tsx  slip.tsx  settings.tsx
    quran/index.tsx    Surah list    quran/[surah].tsx   Reader
  components/          Shared UI: buttons, cards, ayahs, hadith card, streak ring, dhikr
  lib/                 store (state + login), theme, streak logic, storage, Qur'an access
  data/                content.ts (hadith, deeds, lessons), stories.ts, quran.json
```

## Content rules (keep these when editing)
- **Hadith:** only sahih or hasan, always with book, number, narrator and grading. Each one in `src/data/content.ts` was checked on sunnah.com.
- **Qur'an:** never type ayahs by hand. Reference them as `"surah:ayah"` and the app reads them from `quran.json`. Check the full verse fits its context.
- **Scholar review:** lessons, stories, deed guides and quotes are summaries and must be reviewed by a qualified scholar before release.
- **Privacy:** what a user struggles with never leaves the phone and is never shown to friends.

## Sources and licences
- Qur'an Arabic: Uthmani text from the `quran-json` package (CC BY 4.0).
- English: Mohammed Marmaduke Pickthall, *The Meaning of the Glorious Koran* (1930), public domain.
- Fonts: Figtree and Amiri Quran (SIL Open Font License) via `@expo-google-fonts`.
