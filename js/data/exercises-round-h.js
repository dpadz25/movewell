// MoveWell exercise database, Part 16: wrist, serratus and self-massage moves
// Instructions are written for MoveWell. Loads after exercises-round-g.js.

window.EXERCISES = window.EXERCISES || [];
(function () {
  const BALL = "Pressure should feel firm, not painful. Skip bones, joints, bruises, and injured areas. Stop if you feel tingling, numbness, or pain that spreads. If you take blood thinners or have circulation problems, check with your doctor first.";
  const ex = o => Object.assign({ equipment: ["none"], level: 2, variations: [] }, o);
  window.EXERCISES.push(
  ex({
    id: "beast-hold", name: "Beast Hold", alias: "bear plank hover", region: "core", type: "strengthen",
    position: "On hands and knees", level: 2,
    muscles: "Serratus anterior, deep abdominals, shoulders, front of thighs",
    helps: ["posture", "upper-cross", "low-back-pain", "strength-training"],
    dose: { sets: 3, reps: 1, timeSec: 15 },
    howTo: [
      "Get on your hands and knees with your hands under your shoulders and knees under your hips. Tuck your toes.",
      "Make fists, or hold dumbbell handles, so your wrists stay straight.",
      "Push the floor away so your shoulder blades spread apart, and gently tighten your belly.",
      "Lift your knees about an inch off the floor and hold. Keep your back flat and keep breathing.",
      "Set your knees down to finish."
    ],
    tips: ["Think of pushing the floor away the whole time. That is what works the serratus.", "Your back should stay flat enough to balance a cup on it."],
    caution: "Flat palms bend the wrist back under your weight, so use fists or handles if your wrists are sore. Skip it if your shoulder is currently injured. Keep breathing and do not hold your breath.",
    variations: [
      { name: "Knees Down Push-Away", note: "Keep your knees on the floor and just push the floor away. Easier." },
      { name: "Shoulder Taps", note: "From the hover, tap one hand to the opposite shoulder without rocking. Harder." }
    ]
  }),
  ex({
    id: "ecu-wrist-hold", name: "Pinky-Side Wrist Hold", alias: "ECU isometric ulnar deviation wrist hold", region: "wrist", type: "strengthen",
    equipment: ["table"], position: "Sitting at a table", level: 1,
    muscles: "Pinky-side wrist muscles (ECU and FCU)",
    helps: ["wrist-pain", "strength-training"],
    dose: { sets: 4, reps: 1, hold: 30 },
    howTo: [
      "Sit with your forearm resting on a table, palm facing down, and your hand just past the edge.",
      "Keep your wrist straight, in line with your forearm.",
      "Place your other hand against the pinky side of your hand.",
      "Gently push your hand toward the pinky side into your other hand. Nothing moves.",
      "Hold at a medium effort while breathing normally, then relax fully."
    ],
    tips: ["A medium push is plenty. Think half effort.", "Holds that do not move are usually the easiest way to start loading a sore wrist tendon."],
    caution: "Keep the palm facing down. Turning the palm up can strain the tendon on the pinky side of the wrist. A little discomfort is fine, sharp pain or clicking is not.",
    variations: [
      { name: "Band Version", note: "Loop a light band around the hand and hold it still against the pull toward the thumb side." },
      { name: "Longer Holds", note: "Work up to 45 seconds once 30 seconds feels easy. Harder." }
    ]
  }),
  ex({
    id: "upper-back-ball-release", name: "Ball Release: Upper Back", alias: "rhomboid trigger point wall ball", region: "upper-back", type: "recovery",
    equipment: ["ball", "wall"], position: "Standing, back to a wall", level: 1,
    muscles: "Rhomboids, middle and upper trapezius",
    helps: ["upper-back", "neck-pain", "posture", "upper-cross"],
    dose: { sets: 1, timeSec: 60, perSide: true },
    howTo: [
      "Stand with your back to a wall and place a tennis ball or massage ball between your shoulder blade and your spine.",
      "Lean into the wall so the ball presses into the muscle, not the spine.",
      "Bend and straighten your knees a little to roll the ball up and down.",
      "When you find a tender spot, stay on it and breathe slowly for 20 to 30 seconds.",
      "Reach that arm across your chest to open up the space under the ball, then switch sides."
    ],
    tips: ["Move the ball up to the top of the shoulder blade to reach the upper traps too.", "A wall is gentler than lying on the floor, because you control the pressure."],
    caution: "Keep the ball on muscle, never on the spine or the bony edge of the shoulder blade. " + BALL,
    variations: [
      { name: "Lying on the Floor", note: "Lie on your back with the ball under the same spot. Firmer pressure." }
    ]
  }),
  ex({
    id: "forearm-ball-release", name: "Ball Release: Forearm", alias: "forearm massage self massage", region: "elbow", type: "recovery",
    equipment: ["ball", "table"], position: "Sitting at a table", level: 1,
    muscles: "Wrist and finger muscles of the forearm",
    helps: ["wrist-pain", "tennis-elbow", "golfers-elbow"],
    dose: { sets: 1, timeSec: 60, perSide: true },
    howTo: [
      "Sit at a table and rest one forearm on it, palm facing down.",
      "With your other hand, roll a ball slowly along the top of the forearm, from just below the elbow toward the wrist.",
      "Stop about a hand-width before the wrist.",
      "Turn your forearm so the pinky side faces up and roll along that edge too.",
      "Pause on tender spots for 20 to 30 seconds, then switch arms."
    ],
    tips: ["A massage gun on a low setting works too, using the same path.", "The tight spots are usually in the thick part of the forearm near the elbow."],
    caution: "Do not press directly on a sore tendon at the wrist or on the bony point of the elbow. " + BALL,
    variations: [
      { name: "Underside of the Forearm", note: "Turn the palm up and roll the inner forearm the same way." }
    ]
  }),
  ex({
    id: "ql-ball-release", name: "Ball Release: Side of Low Back", alias: "QL quadratus lumborum release", region: "lower-back", type: "recovery",
    equipment: ["ball"], position: "Lying on your back, knees bent", level: 2,
    muscles: "Quadratus lumborum (QL), the muscle beside the low back",
    helps: ["low-back-pain", "hip-pain"],
    dose: { sets: 1, timeSec: 60, perSide: true },
    howTo: [
      "Lie on your back with your knees bent and feet flat.",
      "Place a ball about a hand-width to one side of your spine, between your lowest rib and the top of your hip bone.",
      "Let your weight sink onto it, then tip your knees slightly toward that side.",
      "Breathe slowly for 20 to 30 seconds on a tender spot, then move the ball a little higher or lower.",
      "Switch sides."
    ],
    tips: ["Start with a soft ball. A firm one can be a lot here.", "Standing against a wall is gentler if lying on it feels too strong."],
    caution: "Keep the ball on muscle, never on the spine, ribs, or hip bone. Stop if you feel pain spreading into your leg. " + BALL,
    variations: [
      { name: "Standing Against a Wall", note: "Lean the same spot into a ball on the wall. Easier and gentler." }
    ]
  })
  );
})();
