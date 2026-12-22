# MoveWell 🌿

A friendly physical therapy companion app, built for real PT patients, especially older adults who are not tech savvy.

Try it by opening `index.html` through any static web server, or host it on GitHub Pages.

## Why this exists

PT patients rarely get good tools. The apps that exist are outdated, missing exercise variations, or set up so poorly they get abandoned. MoveWell is built the way a physical therapist would actually assign home exercises: pick a problem, get a routine, do it with guidance, and track how the body responds.

## What it does

1. **Personal onboarding.** The app greets you by name and asks whether you are here for pain, fitness, or both. It then adds two starter routines and suggests a few more you can add later from Routines, then New routine. The last step offers a short first session, a few minutes long. People who open the link in an iPhone browser are first shown how to add MoveWell to their Home Screen. A guided tour is in Settings.
2. **Exercise library.** 314 exercises across 13 body areas (neck, shoulder, upper back and posture, chest, arms, elbow, wrist and hand, lower back, hip, knee, ankle and foot, core, balance and whole body). Types include stretching, strengthening, mobility, nerve glides, balance, gym lifts, cardio, yoga, qi gong, and recovery. Every exercise has plain-English steps, coaching tips, safety cautions, easier and harder variations, a suggested dose, a 3D body showing the muscles worked, and a one-tap video link. You can also make your own exercises.
3. **Filtering.** Filter by body area, exercise type, equipment (21 kinds, from bodyweight and bands to barbells and machines), difficulty level, and free text search.
4. **Routines.** Start from 42 ready-made plans in 12 groups (neck and posture, back and core, hips and knees, balance, gym strength, cardio, yoga, qi gong, relaxation, and more) or build your own. Adjust sets, reps, hold times, and per-side settings, add warmups, and link exercises into supersets. Replacing an exercise opens on similar moves, closest matches first.
5. **Guided sessions.** One exercise at a time with big buttons, set logging (reps and weight), hold timers with chimes, automatic rest timers that remember your preferred length (or set it in Settings), and a "last time you did..." memory. Finishing triggers a confetti celebration.
6. **Feel tracking.** After each session: five labeled faces (Great to Sore), a 0 to 10 pain rating for each side you have logged recently, and notes. High pain scores show clear guidance on when to stop and get help.
7. **Find by body area.** Inside the Exercises tab, pick an area from a simple list or switch on the 3D body map, which you can turn with a finger. Tap an area to move in close, then pick the exact muscle, including deep ones like the QL. Left and right are tracked separately, so you can log how each side feels and what the feeling is like, read about common causes, and make a routine for that exact spot.
8. **Plan your week.** Put routines on days of the week from Home.
9. **Progress.** Streaks, weekly session charts, feeling and pain trends over time, per-exercise progress charts, body weight history, and full session history.
10. **Comfort settings.** Seven text sizes (or match the iPhone's own text size), two color themes, dark mode, chimes, and a light buzz when you tap buttons.
11. **Backups.** Save and restore a backup file, with a gentle reminder now and then.

## Tech

1. Plain HTML, CSS, and JavaScript. No build step, no framework.
2. Chart.js (CDN) for progress charts.
3. All data stays in the browser (localStorage), with JSON export and import for backups.
4. Works as an installed phone app: safe areas keep content clear of the iPhone notch and home indicator.

## Project layout

```
index.html          app shell
css/styles.css      base styling (rem-based so text-size scaling works)
css/calm.css        the Calm Glass design layer, loaded after styles.css
models/             the 3D body
js/data/            exercise database, conditions, routine templates
js/core.js          state, storage, navigation, onboarding, home, settings
js/library.js       exercise browsing and filtering
js/routines.js      routine creation and editing
js/session.js       guided session mode, timers, celebration
js/bodymap.js       body map, pain logging, relaxation guide
js/body3d.js        3D body: muscles on each exercise, and the body map
js/tour.js          guided tour, started from Settings
js/icons.js         line icons
js/progress.js      charts and history
```

## Credits

3D body: [BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html). Changed for this app: simplified, recolored, and the lats, front belly and QL muscles were shaped by hand. If a phone cannot show 3D, the flat body map is used instead.

## Important

MoveWell supports a therapy plan. It is not medical advice and cannot diagnose anything. Users should always follow their physical therapist's or doctor's guidance.
