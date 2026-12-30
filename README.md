# Cricket Live

Needs Node.js 20 or newer and Chrome or Edge.

    npm install
    npm run build
    npm start

| Page | Use |
|---|---|
| http://localhost:3001 | Match setup, scoring, layout switching |
| http://localhost:3001/overlay | Score bar, logos, FOUR / SIX / WICKET effects |
| http://localhost:3001/umpire | Cameras, slow motion, LBW line, OUT / NOT OUT |

## Stream to YouTube with OBS Studio
1. Set OBS video size to 1920x1080.
2. Add your camera (Video Capture Device).
3. Above it add a Browser Source: `http://localhost:3001/overlay`, 1920 x 1080.
4. For reviews, make a second scene with a Window Capture of the umpire page, and put the same overlay on top. Keep that window open and not minimised.
5. Settings > Stream > YouTube, connect your account or paste the stream key, then Start Streaming.

For several angles on stream, make one OBS scene with multiple camera sources.

## Third umpire
Cameras must be connected to this computer (USB, capture card or a phone webcam app). Some cameras cannot be opened by OBS and the browser together; if so, test another driver or a separate review camera.
A review holds the last 10 to 20 seconds (less just after opening the page). Frame step assumes 30 fps.
The umpire decision is only displayed. Record the wicket on the scorer page.

## Limits
No automatic ball tracking, penalty runs, retirements, byes off a no-ball, or overthrow boundaries. 4 and 6 off the bat always count as boundaries.
There is no login, so the server listens on this computer only. `HOST=0.0.0.0` opens it to your network, where anyone can change the score.
The match is saved in `match.json`.
