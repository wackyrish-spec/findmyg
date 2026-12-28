// "Which Dubai driver are you?" (Omar + Rania, 28 Dec 2026). The five types are the ones in the approved Instagram reel.
// Tone rules: tease habits, never groups of people. No prices, garage names, nationalities, police, accidents, speeding or phone use at the wheel.
export const QUIZ_URL = "/which-dubai-driver/";
export const TYPES = [
  { key: "L", slug: "lane-philosopher", name: "The Lane Philosopher", line: "Believes indicators give away your plans.",
    about: "Every lane is a possibility and every exit is a surprise, mostly to you. You always get there, just not always by the road you meant.",
    car: "The indicators do still work. You could check.", bridge: "A garage that already knows your car is one less decision to make.", link: "/dubai/", linkText: "See all Dubai garages" },
  { key: "S", slug: "shade-hunter", name: "The Shade Hunter", line: "Parks a kilometre away. Under a tree.",
    about: "You know every tree, every awning and the exact hour the shadow moves. The walk back is longer than the drive, and it was worth it.",
    car: "Thank you for the tree. The birds say thank you too.", bridge: "Shade only does so much. If the AC is losing the fight, start here.", link: "/dubai/problem/ac-not-cold/", linkText: "AC not cold? See who fixes it" },
  { key: "W", slug: "friday-washer", name: "The Friday Washer", line: "Car wash today. Sandstorm tomorrow.",
    about: "You have never once checked the forecast and it has never once been on your side. For about eleven minutes a week, nobody's car looks better.",
    car: "I was clean. I remember it well.", bridge: "The outside is covered. For everything under the bonnet, start here.", link: "/dubai/problem/service-due/", linkText: "Service due? See where owners go" },
  { key: "K", slug: "karak-commuter", name: "The Karak Commuter", line: "Two horns means “the usual”.",
    about: "Your car knows the way to the cafeteria by itself. There are three empty cups in the door and you can defend every one of them.",
    car: "Please. Not on the gear lever again.", bridge: "If the gears feel sticky and it isn't the karak, start here.", link: "/dubai/problem/gearbox-jerks/", linkText: "Gearbox jerking? See who knows it" },
  { key: "O", slug: "warning-light-optimist", name: "The Warning Light Optimist", line: "“It's been on for months. It's fine.”",
    about: "Others see a warning. You see ambient lighting. The noise has a nickname, and you'd honestly miss it if it stopped.",
    car: "I have been trying to tell you something.", bridge: "It might really be fine. It's still worth asking someone who knows your car.", link: "/dubai/problem/warning-light/", linkText: "Warning light on? Start here" },
];
export const QUESTIONS = [
  { q: "It's Friday morning. Where's your car?", a: [
    ["S", "Under the only tree in the car park"], ["W", "At the car wash. Again"], ["K", "Outside the cafeteria. They know my order"], ["O", "Still warming up. It needs a minute. Or ten"]] },
  { q: "You're changing lanes. Your indicator is…", a: [
    ["L", "A personal matter"], ["O", "On. It's been on since Tuesday"], ["W", "Spotless"], ["S", "Pointing at the shady side"]] },
  { q: "There's a noise from the front left.", a: [
    ["O", "That's not new. We've named it"], ["K", "I'll think about it over a karak"], ["L", "It has its opinions. I have mine"], ["W", "Probably dust. I'll wash it"]] },
  { q: "You reach the mall car park. You…", a: [
    ["S", "Drive past six free spots in the sun"], ["L", "Consider every level before choosing one"], ["K", "Don't park. I'm only here for the karak"], ["W", "Park far from everyone. Doors leave marks"]] },
  { q: "What's in your cup holder?", a: [
    ["K", "A karak, and yesterday's karak"], ["S", "A sunshade, folded very badly"], ["O", "A bolt. I'm sure it's from something else"], ["L", "Three parking tickets from three malls"]] },
];
