# What to Wear

An iPhone widget that turns the forecast into an outfit. It is made for Canadian weather and answers one question at a glance: what do I put on before I go out?

![Home Screen widget in three sizes](screenshots/home.png)

## The problem

A weather app says −4°. It doesn't say that the wind makes it feel like −11, that the sidewalks are icy, or that the evening will be colder than the morning. You still have to work out the coat, the boots and the gloves yourself.

## What it does

- **Shows the outfit as photos.** Parka, trench coat, aviator, sweater, toque, gloves, scarf, boots and more.
- **Uses the "feels like" value.** Wind chill and humidex are worked out with Environment Canada's formulas.
- **Adjusts with a tap.** "Too cold" or "Too warm" changes one piece at a time. In severe cold it never drops the toque, gloves, scarf or boots.
- **Looks ahead.** It shows the coldest and warmest points of the day, and tomorrow's outfit in the evening.
- **Follows the sky.** The background light changes with the time of day and with rain, snow or fog.
- **Checks the drive.** A car view warns about ice, snow and wet roads.
- **Works on the Lock Screen** in one colour.

| Lock Screen | Car view |
| --- | --- |
| ![Lock Screen widget](screenshots/lock.png) | ![Car view](screenshots/car.png) |

*The pictures are previews with sample weather.*

## Design decisions

- **One hero.** The coat is the largest thing in every size, because it is the biggest decision.
- **Large tap areas.** Each half of the control takes the tap, so it works with cold hands and gloves.
- **Each size is its own layout.** Larger sizes add information instead of scaling up the small one.
- **It never goes blank.** If the photos can't load, the clothes are drawn as shapes. If there is no forecast yet, it says so.

## How it works

`widget.js` holds the whole widget: weather, outfit rules, layout and drawing. It runs inside the Claude app's widget host on iOS, so it is not a standalone Xcode project.

| Part | Source |
| --- | --- |
| Forecast and city search | [Open-Meteo](https://open-meteo.com) (no key needed) |
| Clothing and car photos | The PNG files in this repository |
| Location | iOS, only with permission |

## Testing

```
node tests/qa.cjs
```

The test draws the widget across temperatures from −38° to 34°, 12 weather types, 8 times of day, every size and every setting, with repeated taps. It also covers lost photos, a failed forecast, an unknown city and refused location.

## Credits

Concept, art direction and design by Nayan Raj. Code written with Claude. Clothing and car images made with ChatGPT.

This is a personal project. It is not affiliated with Apple, Hyundai or any clothing brand.
