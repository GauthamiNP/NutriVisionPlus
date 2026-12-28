# NutriVision+

**Try it in your browser: [gauthaminp.github.io/NutriVisionPlus](https://gauthaminp.github.io/NutriVisionPlus/)**

Snap a photo of your plate and get its calories. NutriVision+ is an iPhone app that recognises the dish
(one of 101 common dishes from the Food-101 dataset) and shows its calories, carbs, protein and fat.
You pick the right dish from its top 3 guesses, set the servings, and add it to your daily calorie ring.

- **Today**: calorie ring, macros, and your meals grouped by breakfast, lunch, dinner and snack
- **Scan**: camera or photo library, top 3 guesses, servings, and meal picker
- **History**: 7-day chart, daily average, and streak
- **Profile**: goal (lose, maintain or gain), daily calories, units, and your photo-recognition key

Your meals are saved only on your own phone. There's no account and no server.

## Demo

<p align="center">
  <a href="demo/nutrivision-demo.mp4">
    <img src="demo/nutrivision-demo.gif" width="280" alt="Demo: setting a goal, scanning a pizza, adding a salad by search, and checking the 7-day history" />
  </a>
</p>
<p align="center">
  <a href="demo/nutrivision-demo.mp4">Watch the full-quality video</a><br />
  <sub>The scan result and past meals shown are sample data.</sub>
</p>

## Screenshots

<p align="center">
  <img src="screenshots/today.png" width="200" alt="Today screen with the calorie ring and meals" />
  <img src="screenshots/scan-result.png" width="200" alt="Scan result with the top 3 guesses" />
  <img src="screenshots/history.png" width="200" alt="History screen with the 7-day chart" />
</p>
<p align="center">
  <img src="screenshots/welcome.png" width="200" alt="Welcome screen" />
  <img src="screenshots/goal.png" width="200" alt="Choosing a daily calorie goal" />
  <img src="screenshots/profile.png" width="200" alt="Profile and settings" />
</p>

---

## How to run it on your iPhone

It takes about 15 minutes the first time. You need an iPhone and a Mac (Windows works too), both on the **same Wi-Fi**.

### 1. Install Expo Go on your iPhone
Open the App Store, search for **Expo Go** and install it. It's free.

### 2. Install Node.js on your computer
Go to [nodejs.org](https://nodejs.org), click the big **LTS** download button, open the file and click through the installer.

### 3. Get the app's code
On this GitHub page, click the green **Code** button, then **Download ZIP**. Double-click the zip to unzip it.
(If you know git, you can run `git clone` instead.)

### 4. Make a free Expo account
Sign up at [expo.dev/signup](https://expo.dev/signup). It's free.
Then open **Expo Go** on your iPhone and log in with the same account.

### 5. Start the app
On a Mac, open **Terminal**. On Windows, open **Command Prompt**.

1. Type `cd ` (with a space after it), drag the unzipped folder into the window, and press **Enter**.
2. Type the lines below one at a time, pressing **Enter** after each and waiting for it to finish:
   ```
   npm install
   npx expo login
   npx expo start
   ```
   When `npx expo login` asks, enter the Expo account from step 4.
3. A QR code appears. Point your **iPhone Camera** at it and tap the banner. The app opens in Expo Go.

Keep the Terminal window open while you use the app. To stop it, press **Control + C**.

### 6. Turn on photo scanning with your own free key
Photo recognition uses Google's Gemini AI. Everyone uses **their own** key, and it's free.

1. Go to [aistudio.google.com/apikey](https://aistudio.google.com/apikey) and sign in with a Google account.
2. Click **Create API key** and copy it.
3. In the app, open **Profile → Photo recognition**, paste the key, and tap **Save key**.

The free tier needs no credit card and gives a few hundred scans a day. On the free tier, Google may use
the photos you send to improve its AI, so only scan food. Without a key you can still log meals by searching dish names.

### Something not working?
- **QR code won't open**: make sure the phone and computer are on the same Wi-Fi. Or stop the app and run `npx expo start --tunnel`.
- **"command not found: npm"**: Node.js isn't installed. Repeat step 2, then close and reopen Terminal.
- **"Your AI key was not accepted"**: copy the key again from AI Studio and paste it into Profile.

---

## For developers

Built with Expo (SDK 58) and React Native, written in TypeScript.

| File | What it does |
|---|---|
| `App.tsx` | Welcome → onboarding → tabs, floating tab bar |
| `src/theme.tsx` | Colours, cards, buttons, macro bars, backdrop |
| `src/store.tsx` | Profile, meals and streak, saved on the phone (AsyncStorage) |
| `src/recognizer.ts` | Photo → top 3 dishes. Swap in a trained EfficientNetB0 endpoint here |
| `src/foods.ts` | The 101 dishes with nutrition per standard serving |
| `src/screens/` | Welcome, Onboarding, Today, Scan, FoodSearch, History, Profile |
| `web-version/` | The browser version, a separate copy. The iPhone app doesn't use it |

No API keys are stored in this code. Each user's key is saved only on their own phone.

Calorie numbers are estimates for standard servings, not medical advice.
