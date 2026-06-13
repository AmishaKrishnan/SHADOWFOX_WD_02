# RCB Fan Site

Lightweight static fan site for Royal Challengers Bangalore (RCB).

Getting started

- Serve locally with Node (no install required):

```
npm run start
```

- Or with Python 3:

```
python -m http.server 8080
```

Open http://localhost:8080 in your browser.

Files

- `index.html`: main page
- `styles.css`: styling
- `script.js`: client logic (loads `players.json`, `gallery.json`, renders schedule and poll)
- `players.json`: sample players data
- `gallery.json`: image gallery manifest for the `ASSETS` folder
Added features
- Player search and role filter
- Single-image slider showcase
- Countdown to next match
- Player detail modal and statistics
- Schedule with completed matches and result highlighting
- Statistics dashboard (Chart.js)
- Legends section, quiz, comments and chant button
- Dark/Light theme toggle and back-to-top
