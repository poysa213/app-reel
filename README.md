<h1 align="center">/app-reel</h1>

<p align="center">
  <strong>Paste a link to your app. Get a finished 3D reel.</strong><br/>
  A free skill for Claude Code. No video model, no cost per clip.
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/video_API-none-FFC629?style=flat-square" alt="No video API" />
  <a href="https://agentskills.io"><img src="https://img.shields.io/badge/spec-SKILL.md-111111?style=flat-square" alt="Agent Skills" /></a>
</p>

<p align="center">
  <img src="assets/demo.gif" width="270" alt="Part of a reel: a founder in a yellow shirt stands in front of a shop called Your App, a small robot walks past it to a library and reads books that all name the rival." />
  <br/><sub>Made with this skill. The whole scene is <a href="examples/library/reel.js">one file</a>.</sub>
</p>

## Install

```bash
claude plugin marketplace add poysa213/app-reel
```

```bash
claude plugin install app-reel@app-reel
```

Then, in any project:

```text
/app-reel https://your-app.com
```

An App Store or Google Play link works too.

You need [Claude Code](https://claude.com/claude-code), Node 20 or newer and ffmpeg. The skill checks for them and installs the rest.

## What happens

1. **It reads your app**: your site or store page, prices, screenshots and App Store reviews.
2. **It tells you what it understood**: what the app does, who needs it, and the moment they need it. You correct it.
3. **It picks a story format and says why** (see below).
4. **It writes the script** and shows it to you before anything is built.
5. **It builds the scene** in three.js: places, characters, cameras. It draws a picture of every shot, looks at them and fixes what is wrong.
6. **It renders the video**: 1080 × 1920, with voice, sound effects, music and captions, small enough to upload straight to Instagram.
7. **It gives you a caption and a tracked link**, so you can see which reel brought people.

It never posts for you.

## The three formats

| Format | The idea | Good for |
|---|---|---|
| Hidden world | Something invisible becomes a place you can walk into | data, ranking, security, AI |
| One small thing escalates | A tiny decision grows until it is absurd | bills, files, habits, anything people put off |
| The sneaky fix | An annoying problem, then a clever way around it | apps with one clear action |

They come from short videos that reached millions of people; [formats.md](plugin/skills/app-reel/references/formats.md) names them and explains the structure. Every reel teaches something the viewer can use today, without your app. The app comes in only at the end, as the faster way to do it, because people skip ads but save things that help them.

No format guarantees views. The skill keeps a table of your reels with views, link visits and sign-ups, and uses it to choose the next format.

## What it costs

| Part | Cost |
|---|---|
| 3D, sound effects, music, captions | free, made on your computer |
| Draft voice | free (the Mac voice, or espeak-ng) |
| Your own voice | free: record the script on your phone |
| ElevenLabs voice (optional) | your own account, about 500 to 800 characters per reel. Set `ELEVENLABS_API_KEY`, or make the mp3 on their website and hand it over |
| Claude | your own Claude plan |

A 42-second reel took about 2 minutes to render on a Mac with Apple silicon. Without a graphics chip it is much slower.

## Good to know

- The look is simple, rounded 3D characters. It does not make realistic people or footage.
- The draft voice sounds like a computer. Use a real one for anything you post.
- Tested from start to finish on macOS. On Linux the setup, tests and still pictures work, but a full video has not been rendered there. Windows has not been tried.
- What the skill reads from your pages stays on your computer, apart from what Claude itself needs. Only the script goes to ElevenLabs, and only if you choose it.

## Try the example

```bash
git clone https://github.com/poysa213/app-reel && cd app-reel && npm run setup
```

```bash
S=plugin/skills/app-reel/scripts; R=examples/library; node $S/voice.mjs $R --draft && node $S/render.mjs $R && node $S/sound.mjs $R
```

The video lands in `examples/library/out/reel.mp4`.

## License

MIT licensed. Fonts: Bricolage Grotesque and Geist, SIL Open Font License, installed from npm.
