# Light Slice

A browser-based first-person rooftop sniper sandbox. This is a separate web project inspired by the core shooting concept of the original Light Slice.

## Current prototype

- Fixed rooftop vantage point overlooking a stylized city street.
- First-person mouse-look with pointer lock.
- Hold right-click to scope; left-click to fire.
- Five-round magazine with reload on R.
- Procedurally modelled first-person sniper rifle, recoil and generated firing audio.
- Moving NPC targets with simple walking animations.
- Raycast hit detection, hit feedback and score counter.
- Local NPC behaviour; no AI API key required.

## Controls

| Input | Action |
| --- | --- |
| Mouse | Look around |
| Hold right-click | Scope |
| Left-click | Fire |
| R | Reload |
| Esc | Pause / release mouse |

## Tech

- Three.js (loaded from jsDelivr)
- JavaScript modules
- HTML and CSS

## Run locally

Run a static server from the repository root, for example:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Status

Early playable prototype. Visuals, animations, environment layout and gameplay feedback are still being developed.
