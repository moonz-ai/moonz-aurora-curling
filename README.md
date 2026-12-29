# 🥌 Aurora Curling

Original browser curling game built for the make.fun bounty **"Make the best curling game"**.

Three ends under animated northern lights against an AI skip. Drag back from the stone like a slingshot (dotted trajectory preview included), set the **curl** to bend around guards, then **hold Space to sweep** — sweeping cuts friction, straightens the line and adds distance. Real stone-on-stone collisions let you play draws, guards and takeouts. Authentic scoring: only the team closest to the button scores, one point per stone nearer than the opponent's best.

## Features

- 🎯 Slingshot aiming with live trajectory + power readout
- ↷ Adjustable curl (spin) that bends the stone late in its slide
- 🧹 Sweeping mechanic (Space / hold button) affecting friction and curl
- 🤖 AI opponent that draws to the house and attempts takeouts
- 🏆 3 ends, 4 stones each per end, cumulative score, win/tie detection
- 🌌 Animated aurora, starfield, ice sheet with hog/tee lines and house rings
- 🔊 WebAudio collision and throw sounds (mutable), screen shake on hits
- 📱 Touch + mouse, responsive canvas, zero dependencies, zero assets

## Run

```sh
deno run --allow-net main.ts
# open http://localhost:8000
```

`main.ts` is fully self-contained: it exports the complete game HTML and serves it when run with Deno.

## How to play

1. Set curl with the slider.
2. Drag back from your teal stone and release to throw.
3. Hold **Space** (or the Sweep button) while it slides to sweep.
4. Alternate stones with the rose AI; closest to the button scores each end.

## License

MIT — see [LICENSE](LICENSE). All code and artwork are original; no third-party assets.
