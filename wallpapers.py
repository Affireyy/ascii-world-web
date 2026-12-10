"""The wallpaper catalogue shown on the site (and served at /api/wallpapers).

Kept separate from app.py so adding a wallpaper is a one-place edit. Descriptions
follow the project README.
"""

SKY_NOTE = "Sky follows the time of day."

WALLPAPERS = [
    {
        "id": "garden", "name": "Garden",
        "blurb": "Growing, wilting and regrowing flowers, hills, clouds, wind gusts and a hopping rabbit. "
                 "Bees, birds and butterflies by day and dusk, shooting stars at dusk and night, fireflies at night.",
        "options": ["Auto (follows clock)", "Day", "Dusk", "Night"], "options_label": "Time of day",
        "weather": True, "group": "Scenes",
    },
    {
        "id": "bloom", "name": "Bloom",
        "blurb": "A large flower that opens, turns and closes on a black background.",
        "options": [], "options_label": "Colors", "options_note": "Bloom has its own color palettes in Wallpaper Options.",
        "weather": False, "group": "Scenes",
    },
    {
        "id": "black-hole", "name": "Black Hole",
        "blurb": "A swirling disk, light bending around the dark center, infalling gas and twinkling stars.",
        "options": ["Classic", "Gold", "Ice", "Violet", "Emerald", "Monochrome"], "options_label": "Disk color",
        "weather": False, "group": "Scenes",
    },
    {
        "id": "petal-drift", "name": "Petal Drift",
        "blurb": "Near and far petals tumbling on a wind that swings from side to side.",
        "options": [], "options_label": "Petals", "options_note": "Pick a petal palette in Wallpaper Options.",
        "weather": False, "group": "Scenes",
    },
    {
        "id": "rainstorm", "name": "Rainstorm",
        "blurb": "Rain streams diagonally under a shifting wind, with branching lightning that grows across the black sky.",
        "options": [], "options_label": "Storm", "options_note": "Pick a storm palette in Wallpaper Options.",
        "weather": False, "group": "Scenes",
    },
    {
        "id": "japanese-landscape", "name": "Japanese Landscape",
        "blurb": "A lantern-lit, tiered building framed by two sakura trees and a garden, with drifting petals, "
                 "clouds, fireflies and a sky that follows the time of day.",
        "options": ["Auto (follows clock)", "Day", "Dusk", "Night"], "options_label": "Time of day",
        "weather": True, "group": "Scenes",
    },
    {
        "id": "starry-sky", "name": "Starry Sky",
        "blurb": "A twinkling starfield with a distant Milky Way, shooting stars and occasional meteor showers.",
        "options": ["Classic", "Ice Blue", "Golden", "Aurora", "Rose", "Confetti"], "options_label": "Stars",
        "weather": False, "group": "Scenes",
    },
    {
        "id": "christmas", "name": "Christmas",
        "blurb": "A snowy village where two elves build a snowman on a loop beside a big tree. Light strings hang "
                 "from poles, windows glow, the chimney smokes and fireworks go off over the hills while the snow "
                 "keeps falling. The snow lives on its own layer, apart from the scenery.",
        "options": ["Auto (follows clock)", "Day", "Dusk", "Night"], "options_label": "Time of day",
        "extra_label": "Tree lights",
        "extra": ["Multicolor", "Warm White", "Cool White", "Red", "Green", "Blue", "Gold", "Rainbow Chase"],
        "weather": False, "group": "Scenes",
    },
    {
        "id": "the-canopy", "name": "The Canopy",
        "blurb": "An empty swing under willow leaves beside a lake. Shafts of sunlight slant through gaps in the "
                 "foliage, willow fronds sway, the water sparkles and a few leaves drift down. A soft "
                 "green-to-blue gradient sits behind the text.",
        "options": ["Morning", "Midday", "Golden Hour", "Evening"], "options_label": "Light",
        "weather": False, "group": "Scenes",
    },
]

PLANET_BLURBS = {
    "mercury": "Mercury", "venus": "Venus", "earth": "Earth", "mars": "Mars",
    "jupiter": "Jupiter", "saturn": "Saturn", "uranus": "Uranus", "neptune": "Neptune",
}
for pid, pname in PLANET_BLURBS.items():
    WALLPAPERS.append({
        "id": pid, "name": pname,
        "blurb": f"A slowly spinning, shaded ASCII globe of {pname}" + (", rings included." if pid == "saturn" else "."),
        "options": ["Natural", "Vivid", "Monochrome"] if pid != "saturn" else [],
        "options_label": "Look", "weather": False, "group": "Planets",
        **({"options_note": "Saturn has its own palettes in Wallpaper Options."} if pid == "saturn" else {}),
    })

for w in WALLPAPERS:
    w["gif"] = f"previews/{w['id']}.gif"
