# Orb Pet

A 3D hologram orb that lives on the Windows desktop and shows nine emotions based on what is happening on the PC. No AI, no internet use.

![Orb Pet acting out its nine emotions](docs/orb-pet.webp)

[Watch with sound](https://github.com/ndipto/orb-pet/releases/latest/download/orb-pet.mp4)

## Get it

1. [Download for Windows](https://github.com/ndipto/orb-pet/releases/latest/download/Orb-Pet-1.0.0-Windows.zip) (about 146 MB)
2. Unzip it
3. Open the folder and double-click `Orb Pet.exe`

Windows may say "Windows protected your PC", because the app is not signed. If you would rather not trust a ready-made app, run it from the source below.

To close the pet, right-click it and choose Close. "Start with Windows" is in the same menu and is off until you turn it on.

## Run it from the source

You need 64-bit Windows 10 or 11 and [Node.js](https://nodejs.org).

```
git clone https://github.com/ndipto/orb-pet.git
cd orb-pet
npm install
npm start
```

The first start builds a small helper, `watcher.exe`, from `watcher.cs`, using the C# compiler that comes with Windows. Without it the pet still runs, but does not react to the PC.

## Files

- `main.js`: behaviour, dragging, menu
- `orb.js`: shapes, colours, animation
- `sound.js`: the live sound engine (no sound files)
- `watcher.cs`: measures how busy the PC is, notices new windows and full screen
- `build.js`: builds the helper
- `vendor/`: three.js, the 3D library, with its licence
- `data/`: made on the first start, holds your size, position and choices (not in git)

## What it does

Its emotions follow what happens on the PC. You do not need to touch it. The first line of the right-click menu says what it feels and why.

If several are true, the highest one in this list wins:

| On the PC | It feels |
|---|---|
| A program you are using freezes (3 s), or the internet drops | Scared (purple box) |
| Processor above 85% for 15 s | Angry (red spikes), 2 minutes at most |
| 90 minutes without a 3 minute break | Sad (dark blue teardrop) for 2 minutes, again every 20 minutes |
| Typing fast (about 2 keys a second or more) | Excited (rainbow star) |
| Music or video playing for 8 s | Love (pink heart) |
| Normal work, or nothing special | Calm (blue ball) |

Also:

- A new window opens: Curious (green) for 5 s, looks at it, at most every 10 minutes
- No mouse or keyboard for 3 minutes and no sound playing: Sleepy (silver moon), then Happy (gold flower) for 4 s when you come back. It never sleeps while you are using the PC, at any hour. This and a click are the only things that make it happy
- It waits at least 2 minutes between changes, except for Scared and Angry

Touching it still works: click (Happy), 4 quick clicks (Angry), 6 clicks in a minute (Excited), rub with the mouse (Love), throw (Scared).

Picking an emotion in the menu locks it. "By itself" unlocks it.

It also watches the mouse, bounces off screen edges when thrown, and hides when something is full screen on its monitor.

It never moves by itself. It stays where you put it, and comes back to the same place after the PC restarts. If thrown, it stays where it lands.

### Privacy

It measures amounts only: how many key presses (never which keys), mouse use, processor load, whether sound is playing, whether the program in front is frozen, whether Windows says it is online. It does not read window titles, files, websites or text. These measurements are not saved and nothing is sent anywhere.

The whole pet always stays inside one monitor, so it is never cut. To change monitor it breaks apart on one and forms again on the other.

Sizes: Tiny 121, Small 165, Medium 220 (normal), Large 308 pixels, rings included.

Every size is the same drawing scaled evenly, like a vector: line thickness keeps the same ratio.

## Sounds

A live sci-fi sound engine, played by the pet's own movement. On every frame the body's motion sets the pitch, brightness and power, so sound and movement stay together.

| Emotion | What you hear follows |
|---|---|
| Calm | low energy hum, follows the floating |
| Happy | power rises with each hop, thud on landing |
| Love | deep reactor pulse on each heartbeat |
| Excited | sweeping energy and data chatter, follows the zooming around |
| Angry | growl charges up, blast when it lunges |
| Sad | sinking hum that sways with it, drips with the tears |
| Scared | jolt when it jumps back, trembling, chatter when it peeks out |
| Curious | servo sound on each turn, scan rises as the lens reaches out |
| Sleepy | slow breathing engine |

Changing shape, dragging, throwing, clicking and jumping between monitors also make sound.

It is silent when it reacts to the PC. It only makes sound when you click, rub, drag or throw it, or pick an emotion in the menu. Silent while something is full screen on its monitor.

Right-click, Sound: style (Hologram, Droid, Spaceship; normal is Droid) and volume (Off, Low, Medium, High; normal is Low). Right-click, Emotion, Show all: acts out all nine.

Right-click menu: Emotion, Size, Sound, Come to the corner, Start with Windows, Close.

## How to edit

Close the pet, edit, start it again.

- When it feels what: the numbers at the top of `main.js`, and the list in `want()`
- Timings and sizes: the "Things you can change" block at the top of `main.js`
- Colours: the `const M={Calm:...` list in `orb.js` (`mid` is the main colour, `hot` the highlight, red/green/blue from 0 to 1)
- Shapes: the `vec3 F(...)` function in `orb.js`
- Movement: the `frame` function in `orb.js`
- Line thickness: `LINE` near the top of `orb.js` (1 is normal, lower is thinner)
- Glow: `bl.strength` (outer glow) and the `hc*pw*(...)` line (bright centre) in `orb.js`
- Sounds: in `sound.js`, `STYLES` is the character, `FEEL` is what each movement does to the sound, `LOUD` the volume steps, `TRIM` the balance between emotions
- PC activity: `watcher.cs`. Delete `watcher.exe` after a change and it is built again on the next start

## Good to know

- Some antivirus programs may ask about `watcher.exe` because it counts input. See Privacy above, and the source in `watcher.cs`.
- Some games may draw over the pet or not be detected as full screen.

## Built with

[Electron](https://www.electronjs.org) and [three.js](https://threejs.org) r128 (MIT licence, in `vendor/LICENSE`).

## Licence

MIT, see [LICENSE](LICENSE). three.js has its own MIT licence in `vendor/LICENSE`.
