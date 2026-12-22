# Online multiplayer

One Node server serves the game AND runs the matches, so there is nothing to configure and no port forwarding.

## Play locally
1. Install Node.js 18 or newer (nodejs.org).
2. In a terminal: `cd server`, then `npm install`, then `npm start`.
3. Open http://localhost:8080 in two browser windows (use two windows side by side, as hidden tabs pause).
4. Press Play now, then Online multiplayer. Create a lobby in one, join with the code in the other.
5. Automated tests: `npm test` (inside `server`).

Do not open index.html as a file or from the old claude.ai link for online play.

## Put it on the internet (Render, free)
1. Make a GitHub repository and upload the contents of this folder (render.yaml at the top level).
2. Sign up at render.com. Choose New > Blueprint, pick the repository, and deploy.
3. Your game is at the https://….onrender.com address Render shows.

The free server sleeps after 15 idle minutes and takes about a minute to wake. Restarts end running matches.
Run only one server instance, because rooms are kept in its memory.

## Host and invite friends
1. Open your address, Play now, Online multiplayer, Create private (or public) lobby.
2. Send friends the address and the 5-letter room code.
3. When everyone is listed, pick course, holes, mode and collisions, then Start match.
4. While spectating, press Tab or tap the scoreboard to change player.

## Rules online
120 s per hole; unfinished players score 8. A dropped connection reconnects automatically and the place is held 60 s.
Refreshing the same tab rejoins; closing it loses your place. New players cannot join a match in progress.
