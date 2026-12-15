# MathDash

<img src="assets/dash.svg" width="140" alt="Dash, the MathDash mascot">

A math racing game with five worlds, collectible pets, friends, safe chat and an owner panel.
Plain HTML, CSS and JavaScript with Firebase. There is no build step.

## Folders

    index.html              the one web page
    css/styles.css          colors and layout (red, blue, green)
    js/firebase-config.js   YOUR Firebase keys go here
    js/firebase.js          connects to Firebase
    js/data.js              worlds, pets, badges, chat lines
    js/art.js               Dash and pet drawings
    js/game.js              the 60-second Dash Race
    js/fx.js                sounds and confetti
    js/pages.js             player screens
    js/world.js             the walkable world
    js/scenery.js           world maps
    js/presence.js          who is online in each world
    js/admin.js             owner and admin panel
    js/db.js                saving and loading
    js/app.js               login and menu
    js/ui.js                small helpers
    assets/dash.svg         the mascot
    firestore.rules         security rules for saved data
    database.rules.json     security rules for live players

## Step 1: Put the code on GitHub

1. Unzip the download.
2. On github.com press **+ > New repository**, name it `MathDash`, press **Create repository**.
3. Click **uploading an existing file**, open the unzipped `MathDash` folder, select everything
   inside it and drag it onto the page. Keep the folders as they are.
4. Press **Commit changes**.

## Step 2: Set up Firebase (free Spark plan)

1. At console.firebase.google.com create a project called `mathdash`.
2. **Authentication > Sign-in method**: turn on **Email/Password**.
3. **Firestore Database > Create database**: choose production mode.
4. **Firestore Database > Rules**: delete what is there, paste all of `firestore.rules`, press **Publish**.
5. **Realtime Database > Create database** (start in locked mode). This is what shows other players
   in the worlds. Open its **Rules** tab, paste all of `database.rules.json`, press **Publish**.
6. **Project settings > Your apps > Web (`</>`)**: register an app and copy the values it shows.
7. On GitHub open `js/firebase-config.js`, press the pencil, replace the `PASTE_...` values, commit.
   `databaseURL` is the address at the top of the **Realtime Database > Data** page.

## Step 3: Go online with Vercel

1. At vercel.com sign in with GitHub and press **Add New > Project**.
2. Import `MathDash`. Framework preset: **Other**. Leave the build settings empty. Press **Deploy**.
3. Copy your site address (like `mathdash-abc.vercel.app`). In Firebase go to
   **Authentication > Settings > Authorized domains** and add it.

## Step 4: Make your owner account

1. Open your site, sign up, and choose a username.
2. In Firebase: **Firestore Database > Data > users**. Open the record showing your username.
3. Change the field `role` from `player` to `owner`.
4. Go back to the game. An **Admin** tab appears, and you get the Founder badge and Founder Dash pet.
5. Want the username `Owner`? In the Admin tab press **Me**, then **Change username**.

Do this before you share the link. Keep your password private: anyone who has it is the owner.

## What you can do as owner

Give or remove XP, coins, pets and badges (to yourself or anyone), gift all your friends at once,
change usernames, ban, mute, make or remove admins, delete a player's game data, run events,
post announcements, read reports and delete chat messages.

Admins you appoint can do most of this to normal players, but cannot change roles,
touch the owner, or hand out the Founder items.

## Walking around

Tap or click the ground to walk (or use arrow keys / WASD). Tap another player to add them as a
friend or report them. **Say** shows a preset line above your head. Walk to the race gate, pet shop or
trophy, or press **Race** from anywhere. The free Firebase plan allows 100 people connected at once.

## Worlds

| World | Opens at level | XP per answer |
|---|---|---|
| Green Meadows | 1 | 10 |
| Blue Lagoon | 3 | 12 |
| Red Volcano | 5 | 15 |
| Sky Kingdom | 8 | 20 |
| Dash Galaxy | 12 | 25 |

## Test checklist

Sign up, log out, log in, play a race, buy and equip a pet, add a friend from a second account,
accept the request, send a chat line, check the leaderboards, and give a reward from the Admin tab.

## Good to know

- Scores are counted in the player's browser. The rules limit how much can be earned per minute,
  but a skilled cheater could still fake a perfect race. Watch the leaderboard and ban cheaters.
  Fully stopping this needs server code (Firebase Cloud Functions, which needs a paid plan).
- Players give an email address. If children under 13 will play, look into your local
  children's privacy law (in the US this is COPPA) and get a parent's permission first.
- If you change a price, world or chat line in `js/data.js`, change `firestore.rules` too and publish again.
