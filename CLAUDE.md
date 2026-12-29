@AGENTS.md

# Anchor: project brief for Claude Code

Anchor is a private, faith-based (Islamic-first) recovery app. It helps people stop watching explicit content and resist unwanted desires, including same-sex feelings that the person themselves wants to resist. It is for Muslims, open to all ages, and is built in Ghana for an Android phone (Samsung) first.

The design is finished in Figma and the app has been built to match it. Keep new work consistent with the Figma screens and the components in `src/components/ui.tsx`.

## Where the design lives

Figma file: https://www.figma.com/design/ZDW6gXsIAOwiMve4TAbqyA/Untitled

Use the Figma MCP server (see `.mcp.json`) and call `get_design_context` / `get_screenshot` on each screen's node before building it. Treat Figma output as a reference to adapt into this project's React Native components, never as web code to paste in.

Open a single screen with: `https://www.figma.com/design/ZDW6gXsIAOwiMve4TAbqyA/Untitled?node-id=<id with - instead of :>`

### Screens and their Figma node IDs

| Area | Screen | Node | Route in this project |
|---|---|---|---|
| Start | Splash | 23:51 | splash screen (expo-splash-screen) |
| Start | Welcome | 1:3 | `src/app/welcome.tsx` |
| Start | Log in | 1:8 | `src/app/login.tsx` |
| Start | Sign up | 10:2 | `src/app/register.tsx` |
| Start | Welcome → login animation (3 frames) | 62:6, 62:51, 62:96 | transition between welcome and login |
| Daily | Home | 77:3 | `src/app/(app)/(tabs)/index.tsx` |
| Urge help | Help now (choices) | 78:26 | `src/app/(app)/help.tsx` |
| Urge help | Breathe with me | 78:107 | step inside help |
| Urge help | Why I'm stopping | 78:126 | step inside help |
| Urge help | Dhikr counter | 78:161 | step inside help |
| Urge help | Calming game (bubbles) | 83:387 | step inside help |
| Slip | I slipped | 79:30 | `src/app/(app)/slip.tsx` |
| Slip | Ghusl guide | 79:86 | step inside slip |
| Slip | Repair deeds | 79:135 | step inside slip |
| Slip | Tawbah prayer guide | 79:189 | deed detail |
| Slip | Well done (after) | 79:233 | step inside slip |
| Qur'an | Surah list | 80:36 | `src/app/(app)/quran/index.tsx` |
| Qur'an | Reader | 80:110 | `src/app/(app)/quran/[surah].tsx` |
| Qur'an | Stories list | 80:151 | `src/app/(app)/stories/index.tsx` |
| Qur'an | Story page (Yusuf) | 80:250 | `src/app/(app)/stories/[id].tsx` |
| Community | Friends (now the Friends tab inside Messages) | 82:62 | `src/app/(app)/(tabs)/messages.tsx` |
| Community | Find friends | 82:156 | `src/app/(app)/find-friends.tsx` |
| Community | Messages | 82:216 | `src/app/(app)/(tabs)/messages.tsx` |
| Daily | Good deeds (no Figma; replaces the Friends tab) | none | `src/app/(app)/(tabs)/deeds.tsx` |
| Community | Chat | 82:288 | `src/app/(app)/chat/[id].tsx` |
| Community | Counsellors | 82:333 | `src/app/(app)/counsellors.tsx` |
| You | Me and progress | 83:118 | `src/app/(app)/(tabs)/me.tsx` |
| You | Settings | 83:286 | `src/app/(app)/settings.tsx` |

Reusable Figma components: Tab bar `76:103` (variants Active=Home/Messages/Friends/Me), Button `76:110` (Primary/Secondary/Soft), Toggle `83:117`. The logo is node `35:99` ("anchor-logo-green": an upright anchor with a ring on top, its arms forming a crescent). It is `LOGO_SVG` in `src/assets/art.ts` and is used for the header, app icon, Android icons, favicon and splash.

## Design tokens (from the Figma file)

Replace the old Figtree font and the old colours in `src/lib/theme.ts` with these.

- Font: **Outfit** (Regular, Medium, SemiBold, Bold) via `@expo-google-fonts/outfit`. Arabic Qur'an text: **Amiri Quran** (already installed).
- Colours:
  - `white #FFFFFF`: main background of every in-app screen (white is the dominant colour)
  - `forest #022F09`: primary buttons, headings, active tab, welcome/login background
  - `sage #EDF4DF`: soft cards, chips, the login panel
  - `sage2 #D7E6C2`: borders, empty streak beads, secondary fills
  - `muted #445240`: secondary text
  - `line #D7E6C2`: hairline borders
  - `mid #235133`: small section labels, icon accents
  - `leaf #A8C48D`: chart bars, small highlights
  - `amber #E9A23B`: the streak flame and slip days only
- Radii: buttons and inputs 17, cards 18 to 24, chips fully rounded.
- Sizes: buttons and inputs 59 high, screen side padding 30, design frame 440 × 956.
- Icons (user's choice, Dec 2026): **3D icons** for every colourful feature icon (stat tiles, habit rows, game/help tiles, chips, feature cards, the streak flame): Microsoft Fluent 3D PNGs in `src/assets/icons3d/` (MIT, licence file kept there), drawn by `Icon3D` in `src/components/Icon3D.tsx`. `DuoIcon` and `Art` use them automatically (`to3D` maps line-icon names to 3D ones). Small controls (back, close, chevrons, send, settings, tab bar) stay **Lucide** line icons via `Icon` in `src/components/Icon.tsx`. No emoji characters in text. Add new names to these maps instead of drawing icons by hand. Illustrations (scenes, Sabr the camel, celebration drawings, the logo, the Google logo) are not icons and stay custom SVG.

## Existing code (keep and reuse)

Expo SDK 58, Expo Router, TypeScript strict. Already working:
- `src/lib/store.tsx`: signed-in account + local progress (streak, urges, deeds, fasts, moods). `src/lib/auth.ts`: Supabase email/password/Google, with a demo fallback.
- `src/lib/logic.ts`: streak, total clean days, slips in 30 days, minors, same-sex-content flag.
- `src/data/content.ts`: verified hadith, daily ayahs, repair deeds with evidence, ghusl steps, lessons, same-sex-feelings support content, milestones.
- `src/data/quran.json`: full Qur'an, Uthmani Arabic + Pickthall English (public domain).
- `src/data/stories.ts`: stories data.

Keep the logic in these files when changing screens.

## Content rules (must follow)

- Only authentic hadith. Always show the source, number, narrator and grading. If a hadith is weak or disputed, say so on screen. Do not add new hadith that are not already in `content.ts` without checking them on sunnah.com.
- Qur'an text and translation come only from `quran.json`. Never type verses from memory.
- Show both mercy and warning verses, as the design does.
- Same-sex feelings content: frame them as feelings, not sins, with chastity as the goal. Never promise to change orientation.
- The content type a user picks at sign-up stays on the phone, is never shown to others, and is never used to suggest friends.
- Friends are matched by gender (brothers see brothers, sisters see sisters).
- Keep the Quick exit button and the Ghana Mental Health Authority helpline (0800 678 678) where the design shows them.

## Decisions already made

1. **Login:** email + password + Google through Supabase (`src/lib/auth.ts`). Without Supabase keys the app runs in demo mode with a local account. Only the login is online; profile answers and progress stay on the phone (`src/lib/store.tsx`, keyed by email).
2. **Content-type question:** asked on the "About you" step after sign-up (`src/app/about.tsx`).
3. **Friends, messages, counsellors (backend, Dec 2026):** Supabase tables in `supabase/migrations/20261218000000_community.sql` (`profiles`, `friendships`, `messages`, `reports`, `my_chats()`), with row-level security that enforces same-gender only, messages only between accepted friends or with a counsellor, and no self-made counsellors (an admin sets `role = 'counsellor'` and `counsellor_title` in the dashboard). People apply on `src/app/(app)/counsellor-apply.tsx` (from Counsellors and the Counsellors tab in Messages; 18+ only; online only) into `counsellor_applications` (`supabase/migrations/20261229000000_counsellor_applications.sql`: applicant can insert, read, fix while pending and withdraw their own; `status` is admin-only; approve by setting status and the profile role in the dashboard, steps in the migration header). Only friend name, gender, age group, streak, checked-in-today and last-seen go online. Client: `src/lib/cloud.ts` (queries, realtime `listen`), `src/lib/friends.ts` (`useFriends`, which falls back to the sample data in `src/data/community.ts` when there are no Supabase keys), `src/components/CloudSync.tsx`. "Delete all my data" also calls the `delete-account` function. **Online/offline:** everything works offline except messages, friends, counsellors, Ask AI and Sabr's replies, which show `OFFLINE_NOTE` (`src/lib/net.ts`, `expo-network`). A signed-in person stays signed in offline (`rememberAccount` in `auth.ts`). Supabase project ref `uobkoxosaxkfbzrqdhkb` (West EU); its URL and public anon key are in `.env` and in EAS env vars (development, preview, production). Migrations are applied with `supabase.exe db query --remote=uobkoxosaxkfbzrqdhkb --yes --agent no -f <file>`; functions with `functions deploy <name> --project-ref uobkoxosaxkfbzrqdhkb --use-api`. Email confirmation is off (`supabase/config.toml`) until a real email sender is set up. The Supabase CLI is at `C:/Users/HE/tools/supabase/supabase.exe` (`npx supabase` does not run on this PC; pass `--agent no`).

4. **Sabr the camel's AI:** Claude (`claude-opus-5-5`) through the Supabase Edge Function `supabase/functions/sabr`; the key is a Supabase secret, never in the app. Send only the recent chat and the age group, and ask for consent first (`sabrConsent`). The function's system prompt forbids quoting Qur'an or hadith (the app shows verified ones) and giving fatwas.
5. **Blocker ("Protection"):** native Android module `modules/anchor-blocker` (DNS-only VPN + accessibility watcher), so it needs an EAS development build, not Expo Go. Turn-off wait: 1 hour, +30 minutes each later turn-off, max 3 hours (`src/lib/blockerLock.ts`). Extra protection on X (Dec 2026, app 1.0.7, opt-in on Protection, `XOptions` in `src/components/BlockerTips.tsx`): "Block videos on X" refuses `video.twimg.com`/`amp.twimg.com` in the DNS filter; "Block X completely" also refuses x.com/twitter.com/twimg.com/t.co, closes the X app and closes browser tabs whose address bar shows x.com. Turning on is instant; turning off follows the same wait as the rest of protection. `BlockerTips` explains Android 13 "Restricted setting", Battery > Unrestricted and Private DNS.
6. **New look (user mock-up, Dec 2026) replaces the Figma styling in the app:** a dawn hero scene (mint sky, crescent, mosque, green hills) on Home, a mosque logo in the Home header, a deep green `#0F4D2E` for feature cards, mint `#DCEFE3` for soft circles and pills, and white cards with a hairline border and a soft green shadow (`softShadow` in `ui.tsx`). Every page has a pale mint backdrop with a mosque skyline at the bottom (`PageBackdrop`). All drawings are SVG in `src/components/scene/Scene.tsx`. Game tiles, 3D buttons and Sabr the camel stay (`src/components/fun/`, all in greens). The star badge (`StarBadge`, decision 12) is a small white rounded square at the top of Home, Help and Deeds. Protection is set up on `/protect` right after About you and from Settings, never on Home. Quick exit stays on Home as a round button. Welcome and Log in keep the Figma forest look.

7. **Ask AI (ChatGPT):** the user chose OpenAI for a general chat (`/assistant`), opened only from a small "Ask AI" button in the bottom-left corner of the Messages tab. It goes through the Supabase Edge Function `supabase/functions/chat` (secrets `OPENAI_API_KEY`, optional `OPENAI_MODEL`), with the same rules as Sabr: consent first (`aiConsent`), only recent chat + age group, no quoting Qur'an/hadith, no fatwas, helplines 0800 678 678 and 112. Sabr stays on Claude.
8. **Celebrations and dark mode:** `src/components/fun/Celebrate.tsx` shows a full-screen animation for a clean check-in (streak fire), for beating an urge (15 minutes held or "the urge has passed") and for a repair after a slip (deed or fast), with no verse after them (the user asked to remove those). Dark mode uses the `dark` palette in `theme.ts` and the night scenes in `Scene.tsx` (`night` prop).
9. **2D games (Dec 2026, replaces the three.js/expo-gl 3D games, which showed a white screen on the user's Samsung):** Lane runner (pseudo-3D road drawn flat), Sky jumper, Build a minaret and Pop the bubbles draw with `react-native-svg` through `Stage2D` in `src/components/games/stage2d.tsx` (frame loop, redraw ~30 fps, "This game stopped" + Try again on any error via `catchGameErrors` in `src/lib/report.ts`); drawings in `src/components/games/art2d.tsx`. `three` and `expo-gl` are uninstalled: do not bring GL back. Game rules stay in plain functions; scenery made with `Math.random` lives in refs filled on the first tick (React compiler lint). Touch handlers stay gated on the play phase. Sabr the camel stays 2D. **Colour sort** (`src/components/games/Sort.tsx`, user request Dec 2026, an original bottle-sorting puzzle; do not copy names, art or levels from existing sort games): tap a bottle then another to pour; 4 units per bottle, 3 colours at level 1 rising to 9, always 2 empty bottles; levels come from a seeded generator checked by a solver, so a level is the same on restart; no marks on the colours (user asked to remove them); a pour is animated on one clock (`Pouring`, ~0.3 s fly over and tip, ~0.23 s per unit poured with a visible stream and both levels moving, ~0.3 s back), water stays level when a bottle tips; taps wait during a pour; undo, start again, level saved in `anchor.game.sort.level`.

10. **Motion (Dec 2026, replaces the Figma rope/anchor splash):** `src/components/Splash.tsx` is a ~2 s splash (glow, spring logo pop with ripple rings, letter-by-letter name, tagline) that exits with a "zoom through" into the first screen. Shared helpers are in `src/components/motion.tsx` (`Reveal` spring rise-ins, `useSplashDone`, `useReduceMotion`). Welcome, Log in and Sign up use staggered spring entrances; every `Screen` rises in softly; stacks use `ios_from_right`, tabs use `shift`. The calligraphy pattern (`PatternBg`) is laid as mirrored tiles so it covers any screen size.

11. **Friends live inside Messages; Deeds tab (Dec 2026):** the Friends tab was removed. Messages has Chats / Friends / Counsellors; the Friends part has the friend name, requests, friends list, search and people to add. The new Deeds tab (`deeds.tsx`, logic in `src/lib/deeds.ts`) tracks the five prayers, extra prayers, a daily checklist of good deeds and the person's own deeds (`AppState.deedLog`, `myDeeds`), shows a suggested deed for each weekday (fasting on Monday and Thursday), and schedules local reminders with `expo-notifications` (`deedRemind`): each morning at the chosen time, plus 8:30 pm on Sunday and Wednesday to intend the next day's fast. Ticking the fast also adds to `fasts`.

12. **Stars and moons replace XP; prayer times; month map (Dec 2026):** there is no XP anywhere in the app. Logic is in `src/lib/stars.ts`, drawings and the celebration queue in `src/components/fun/Stars.tsx` (`CelebrateProvider`/`useCelebrate`, `StarBadge`, `StarSheet`, `MoonBadge`). A good day = no slip and at least one of: clean check-in, all five prayers, a good deed or extra prayer, a fast, a beaten urge. Each month has one star that fills with its good days and is earned at 80% of the month's days; every 12 stars give a moon, shown like a verified badge next to the name on Home and Me (more moons = higher title). The Deeds tab shows prayer times worked out on the phone with `adhan` (`src/lib/prayerTimes.ts`, Muslim World League, Ghana city picker, default Kumasi, no GPS), the next prayer with a countdown, optional reminders at each prayer time, and the month as a winding map (`src/components/MonthMap.tsx`) with the month's star at the end. A `deed` celebration (the star filling) plays for today's suggested deed, the first good deed of the day and all five prayers; a `star` celebration plays when a month's star or a moon is earned. Notifications carry `data.kind` ('deed' or 'prayer') so each kind is rescheduled without cancelling the other.

13. **Habit-tracker layout (user picture, Dec 2026):** same greens, plus soft two-tone accents (`TONES` in `src/components/soft.tsx`: green, teal, gold, sky, rose, lilac). Shared pieces in `soft.tsx`: `DuoIcon`, `StatTile`, `SegBar`, `HabitRow` (tick-circle list row), `SectionHead`, `Bubble`, `ProgressCard`. The tab bar is a light green frosted-glass bar (deep forest green circle and white icon for the selected tab; reversed in dark mode) floating over the page (no strip behind it; drawn as one SVG shape so the notch is a real cut; tab pages add `useTabSpace()` from `src/components/tabSpace.ts` to their bottom room, `Screen` does it automatically) with a curved notch cut into its top edge (user picture): a deep green circle sits in the notch over the active tab, notch and circle spring across together when the tab changes, the icon lifts into the circle, and hovering an inactive tab lifts it in a soft glow with its name (`(tabs)/_layout.tsx`). Home, Deeds and Me cascade in section by section (`Stagger` in `motion.tsx`, `Screen stagger`; not used on pages that pin content to the bottom). The "I need help now" card is light green (#CDEFD8) and sits right after the stat tiles. Home: greeting bubble, three stat tiles, "Today's progress" card, "Today's good deeds" rows. Deeds: `DeedTracker` (streak card with week track, prayers-this-week bars, today's deed ring, prayers bar) and the checklist as HabitRows (own deeds removed by long press). Ask AI: picture + "how can I help you?", starter chips, rounded input card. `Art` icons are tinted with these tones. The Islamic pictures (scenes, arched window, mosque skyline, logo) are unchanged.

14. **Azan and answer-first deeds (Dec 2026, app 1.0.4):** prayers are not ticked by hand. At each prayer's azan time a notification plays the azan (CC0 recording "The Adhan" by Aaqib Azeez, Wikimedia Commons, `src/assets/sounds/azan.mp3`, Android channel `azan_v1`) with **Complete** (marks the prayer) and **Snooze 5 min** (the azan again). The person sets each prayer's azan time on Deeds (minutes after the start, or their own clock time: `AppState.azanAt`; `azanSound`, `prayerRemind` on unless turned off). Good deeds: a reminder first (the evening before Monday/Thursday fasts: "make sure to fast tomorrow"; mornings for the rest), then a question later that day ("Were you able to fast today?", `DEED_ASK`/`ASK_AT` in `deeds.ts`) with **Yes** / **Not this time**; Yes marks it done and fills the star. Followed deeds: `deedFollow` (bell on each row; today's suggested deed always). In the app, rows open the same question (`AskSheet`); a missed prayer shows "Did you pray?". Logic: `src/lib/notify.ts` (categories, channels, `scheduleAll`, background task `anchor-notification-actions` via expo-task-manager so buttons work with the app closed; answers go to a queue on the phone) and `src/components/NotifyBridge.tsx` (applies the queue, reschedules when anything changes). The sound and task need a native build, not an OTA update.

15. **Game power-ups and sounds (Dec 2026):** the lane runner has power-ups (magnet, glide, spring, ×2, shield; rules in `step` in `Runner.tsx`, drawings `Power2D` and the shield/wings in `Runner.tsx`/`art2d.tsx`). All games have sound effects and the runner a percussion-only beat (no melodic instruments): original WAVs made by `scripts/make-game-sounds.js` into `src/assets/sounds/game/`, played by `games/sfx.ts` (pooled players, remembered mute; `SoundButton` in `kit.tsx`). Do not copy sounds, music, names or art from existing games. Sabr is no longer a tile on Help (still in the games list). The tab bar is frosted glass (see-through gradient, light edge) and its side padding keeps the notch clear of the rounded ends.

16. **Anchor novels (Dec 2026):** the Stories page has an "Anchor novels" row of original short novels written for the app (`src/data/novels.ts`, read in `src/app/(app)/novels/[id].tsx` with chapter list, text size, and progress in `novelPos`/`novelDone`/`novelSize`). They are fiction set in Ghana, never graphic, with no hadith and no Qur'an typed into the prose; each chapter ends with an ayah shown by `VerseCard` from `quran.json`. `adult` novels are hidden for under-13s. Do not add copyrighted novels; a public-domain text must be read in full and checked against the content rules first.
17. **No white screens, loaders and problem reports (Dec 2026, after phone testing of 1.0.5):** start-up never waits on the internet (the Supabase session check is capped at 2.5 s, then the saved account is used: `currentAccount` in `auth.ts`). `src/app/_layout.tsx` exports an `ErrorBoundary` (friendly page, Try again, Go to Home) and calls `watchCrashes()`. `Stage2D` catches every JavaScript error while a game is open and shows "This game stopped" with Try again instead of a white screen; a fatal crash elsewhere is saved synchronously on the phone (`kv.setSync`) and sent on the next start. Problems go to the `problems` table (insert-only, no user id: place, message, detail, app version, Android version; `src/lib/report.ts`); read them in the dashboard. One loading animation everywhere: `Loader`/`LoadingScreen`/`BouncingDots` in `src/components/Loader.tsx` (login buttons, chats, counsellors, chat, friend search, book reader, games, reset link). **Forgot password (online):** free Supabase projects can't change the email text, so the default "Reset your password" email link opens the app at `src/app/reset-password.tsx` (`anchor://reset-password?code=…`, PKCE, so it only works on the phone that asked); `sendResetLink`/`openResetLink`/`setNewPassword` in `auth.ts`; `additional_redirect_urls` allows `anchor://**`. A custom email sender (SMTP) would allow a code-in-email instead.

Every screen that needs a signed-in user lives in the `src/app/(app)` group, whose layout redirects to Welcome or About you.

## Build order

1. Theme: Outfit font + colours above, shared components (Button, Card, Chip, TabBar, Toggle, VerseCard, HadithCard, StreakRing).
2. Logo, app icon, splash screen.
3. Welcome, Log in, Sign up (after decision 1).
4. Home.
5. Help flow (choices, breathe, reasons, dhikr, bubble game).
6. Slip flow (what happened, ghusl, repair deeds, tawbah guide, well done).
7. Qur'an list and reader, then stories.
8. Me and Settings.
9. Friends, Find friends, Messages, Chat, Counsellors with sample data.

After each step: run `npx expo lint` and `npx tsc --noEmit`, then check the screen on the phone with Expo Go and compare it against the Figma screenshot.
