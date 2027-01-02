# What to Wear

An iPhone widget that turns the forecast into an outfit. It is made for Canadian weather and answers one question at a glance: what do I put on before I go out?

![Home Screen widget in three sizes](screenshots/home.png)

## The problem

A weather app says −4°. It doesn't say that the wind makes it feel like −11, that the sidewalks are icy, or that the evening will be colder than the morning. You still have to work out the coat, the boots and the gloves yourself.

## What it does

- **Shows the outfit as photos.** Parka, trench coat, rain shell, aviator, hoodie, sweater, base layer, toque, light beanie, gloves, scarf, umbrella, four kinds of shoes and more.
- **Uses the "feels like" value.** Wind chill and humidex are worked out with Environment Canada's formulas.
- **Adjusts with a tap.** "Too cold" or "Too warm" changes one piece at a time. In severe cold it never drops the toque, gloves, scarf or boots.
- **Three screens, one level.** Wear, Week and Drive sit behind tabs that never move. There is no back button and nothing to close. A tap on the content shows the name of each piece.
- **Or a stack.** The Screen setting turns a copy into Wear, Today, Week or Drive alone. Copies dragged on top of each other can be swiped like any iPhone stack.
- **Says when to change.** Today shows five points of the day with the weather and the "feels like" value. A soft rail sits under the hours that need an umbrella, a toque or a coat. On a steady day it says so.
- **Knows when to layer.** At a wind chill of −20 (−15 on foot) a thermal base layer joins the outfit by itself.
- **Shows the week.** Weather, chance of rain or snow, high, low and the main piece for each day. Medium shows 5 days and large shows 7.
- **Looks ahead.** It shows the coldest and warmest points of the day, and tomorrow's outfit in the evening.
- **Follows the sky.** The background is a sky: blue by day, warm at sunrise and sunset, stars on a clear night, soft grey cloud for rain and snow.
- **Knows when you drive.** The car comes forward by itself on snowy or icy mornings and at the hours you usually open it. It names the outfit too, and stays away for the day once tapped away.
- **Works on the Lock Screen** in three sizes, with icons cut from the same clothes.

![Wear, Week and Drive behind fixed tabs](screenshots/flow.png)

![Four screens as separate copies for a stack](screenshots/stack.png)

![A bitter cold day with every piece named](screenshots/expanded.png)

![When the outfit changes during the day](screenshots/today.png)

![Morning, afternoon, evening, night, rain and snow](screenshots/skies.png)

![The week ahead in the large size](screenshots/week.png)

![Rain shell, hoodie, trench coat and leather boots, each in its own weather](screenshots/new-clothes.png)

![The extra large size](screenshots/sizes.png)

| Lock Screen | Car view |
| --- | --- |
| ![Lock Screen widget](screenshots/lock.png) | ![Car view](screenshots/car.png) |

*The pictures are previews with sample weather.*

## Design decisions

- **One hero.** The coat is the largest thing in every size, because it is the biggest decision.
- **No calendar, no setup.** The first idea was to read a calendar to know when to show the car. It needed an account, a daily task and more settings. Instead, the car is the last piece of the outfit, and the widget remembers on the phone when it gets opened.
- **Real buttons, not invisible ones.** The first version laid clear tap areas around the artwork, so a tap had no visible answer. Now the clothes and labels sit inside the buttons, and iOS dims them at once. "Too cold" and "Too warm" are two separate buttons, big enough for gloves. On a real iPhone the press highlight then showed as a square, so every button is now cut to a round shape that follows the widget's own corners.
- **One material for every button.** Flat dark glass with no outline, and full colour while an adjustment is on.
- **From a glow to a sky.** The first look was near-black with a coloured light behind the clothes. Dark coats sank into it, and the light read as decoration. Each background is now a soft mesh of six colours, close to what is outside the window. White text stays readable on all of them, and the dark pieces finally show.
- **Hours with a reason.** A plain hourly strip would repeat the Weather app. Today only marks the hours when the outfit changes. A piece goes on at its own "feels like" value and comes off 3 degrees above it, so one mild hour changes nothing.
- **Spacing is tested, not guessed.** Words crowded the buttons in the small size. `tests/spacing.cjs` now measures the gaps between words, photos and buttons in 23,040 views.
- **One set of icons.** iOS shows Lock Screen widgets in one colour, so `tools/glyphs.py` turns each clothing photo into a clean silhouette with its seams, zips and pockets.
- **One soft motion.** Early versions bounced, popped and slid. A later one still ran three speeds at once, rolled the letters of the outfit's name, and moved and resized the clothes to make room for a new piece. On a real iPhone that read as jitter. Now everything moves together, the coat never changes its place, and a new piece fades in where it belongs. Nothing follows a tap seconds later. Tests check all of this.
- **Motion is left to iOS.** I built three liquid versions of the tab light that changed scale, sheets or timings. All passed every check and looked right in simulations, and none read as liquid on a real iPhone. So iOS now animates each change by itself, and only the light in the tabs has an easing of its own.
- **A sandbox that lives like a phone.** `tests/sandbox.cjs` starts a fresh process for each tap with nothing but the saved state, lets several copies share that state, fails the weather service, presses buttons in random order and lets months go by, over 10 million checks a run. It found what the other tests had missed: after a tap the widget could stay on Week or Drive for hours if iOS did not refresh it, and a tap on one stacked copy could switch the tabs of another.
- **A tab light that flows in one motion.** Earlier versions built the stretch from timed steps. A screen recording from a real iPhone, traced frame by frame at 60 fps, showed why that failed: iOS draws the widget again about 0.65 seconds after every tap, so the stretch played a second time, backwards. Steps set 0.24 seconds apart arrived 0.2 to 1 second apart, and every custom curve was replaced by one spring of about 0.52 seconds. So now there are no steps. The light is a line with round ends whose frame width and visible part change in opposite directions. Halfway through the one spring their product is long, and at the end it is round again.
- **A glow under the finger.** Too cold and Too warm light up softly when touched. It is the same idea: a white layer that is clear at one rest and has no opacity at the next, so it only shows on the way.
- **Lighter pictures.** iOS gets each photo as a set of fine strips. Strips that look alike are now one, and the live blur and shadow on the clothes in the small and medium sizes are gone.
- **Flat, not nested.** The old flow had a main view, a full outfit behind a tap, a week behind a button and a back button that changed place. It felt like a small app. Apple's guidance is to keep widgets glanceable, so every screen is now one tap or one swipe away, and the whole outfit shows from the start.
- **Shoes follow the ground, not the thermometer.** On a real 1 °C day it suggested snow boots, because a dry, cold evening was enough to trigger them. Boots now need about 1 cm of new snow, 5 cm lying, freezing rain or a wind chill of −10. That same day is now one of the tests, and gets leather boots.
- **Room for more, without more room.** Five new pieces and the week had to fit in the last 272 bytes. Tighter packing, a tidier build and one photo that paints both aviator colours made the space.
- **Speed before effects.** On a real iPhone the first smooth version felt slow. Each tap was drawing future hours nobody would see, and every small piece had its own blur and shadow. Cutting that made a tap about 2 to 7 times lighter, and the motion itself now takes about a fifth of a second.
- **Measure the cold start.** The first speed test kept the photos unpacked between taps, which a phone may not do. Measured from a fresh start, opening the full outfit cost 106 ms. A faster unpacker, half-size photos for small pieces and lighter painting brought it to 41 ms. The week went from 37 ms to 11 ms, mostly by no longer asking the system for the names of the days. Showing every piece from the start costs some of that back: a tap on Too cold in the medium size went from 33 ms to 44 ms, and the extra tap to see the full outfit is gone. The test now starts cold every time.

![After a tap on Too cold](screenshots/tapped.png)

- **Each size is its own layout.** Larger sizes add information instead of scaling up the small one.
- **It never waits for a picture.** The photos are packed inside the widget, so the clothes show without a download. If there is no forecast yet, it says so.

## How it works

`widget.js` is the finished widget. The readable source is in `src/`. It runs inside the Claude app's widget host on iOS, so it is not a standalone Xcode project.

| Part | Source |
| --- | --- |
| Forecast and city search | [Open-Meteo](https://open-meteo.com) (no key needed) |
| Clothing and car photos | Packed inside `widget.js` |
| Location | iOS, only with permission |

### Fitting the photos into 64 KB

A widget may be 64 KB at most, code included. The first version downloaded its photos, and on a real iPhone they didn't show. So the photos now travel inside the code:

1. `tools/pack.py` cuts each piece out as an outline and shrinks the photo inside it.
2. The photo is compressed much like a JPEG, with a small range coder on top. All the pieces together take about 20 KB, or 25 KB as text.
3. `src/photos.js` unpacks them on the phone and paints them as rows of fine gradients behind the crisp outline.

To rebuild: `python3 tools/pack.py`, `python3 tools/glyphs.py`, then `sh tools/build.sh`.

## Testing

```
node tests/qa.cjs              # everything it shows and does
node tests/spacing.cjs         # how close words, photos and buttons stand
node tests/speed.cjs           # what one tap costs from a cold start
```

The test draws the widget across temperatures from −38° to 34°, 12 weather types, 8 times of day, every size and every setting, with repeated taps. It also plays through the drive: snow, ice, habits, and tapping it away. It also checks each piece in its own weather, plays through the week, every tab and every single-screen copy, and covers a failed forecast, an unknown city and refused location.

## Credits

Concept, art direction and design by Nayan Raj. Code written with Claude. Clothing and car images made with ChatGPT.

This is a personal project. It is not affiliated with Apple, Hyundai or any clothing brand.
