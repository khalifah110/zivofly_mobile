# Zivofly mobile app

The Zivofly app for Android and iPhone, built with React Native and Expo.
It looks and works like the website (zivofly.app) and uses the same Supabase backend.

## How it is made (less code)

- **Same data code as the website.** `src/shared/` is copied from the website repo
  (`types.ts`, `lib/*`, `data/*`, `hooks/*`) by `npm run sync-shared -- ../zivofly`.
  Only `src/shared/lib/supabaseClient.ts` is the app's own (phone storage).
  `src/lib/browserShim.ts` gives that code the few browser things it uses.
- **Same design as the website.** The screens use the website's Tailwind class names
  through [Uniwind](https://uniwind.dev). `src/global.css` has the website's colors.
  `src/components/web.tsx` has small parts that act like HTML: `Div`, `T` (text),
  `Btn`, `Input`, `Icon`.
- **Screens were copied from the website** with `scripts/port-web-page.mjs`, which turns
  `<div>`, `<span>`, `<button>`, `<input>` and lucide icons into those parts.
  To bring a website change over: run the script on the changed page, then check the diff.

## Pages

| Website | App |
| --- | --- |
| Channels, Agents, Inbox, Profile | Bottom tabs |
| Agent page, Channel settings, Support | Open from those tabs |
| Login / sign-up | First screen |
| Connect a channel, Privacy, Terms, Reset password | Open the website in the phone's secure browser tab (Facebook and Google logins only work in a browser) |

## Run it

```bash
npm install
npx expo start          # scan the QR code with a phone that has a development build
npx tsc --noEmit        # type check
```

## Build for phones

Builds run on Expo's cloud from GitHub Actions: see `.github/workflows/build.yml`.

## Not live yet

- Phone notifications need `supabase/push_tokens.sql` applied (owner's yes) and an Expo project id (`eas init`).
- Google sign-in needs `zivofly://**` added to Supabase > Authentication > URL configuration > Redirect URLs.

**Website only (owner's choice):** connecting channels or Google, and Billing. The app shows "Connect on the zivofly.app website" in those places.
