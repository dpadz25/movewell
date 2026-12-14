// MoveWell conditions, regions, equipment labels, and prebuilt routine templates
// icon fields reference keys in window.ICONS (js/icons.js)

window.REGIONS = [
  { id: "jaw", name: "Jaw & Face", icon: "jaw", color: "pink" },
  { id: "neck", name: "Neck", icon: "neck", color: "teal" },
  { id: "shoulder", name: "Shoulder", icon: "shoulder", color: "blue" },
  { id: "upper-back", name: "Upper Back & Posture", icon: "upper-back", color: "purple" },
  { id: "chest", name: "Chest", icon: "chest", color: "red" },
  { id: "arms", name: "Arms", icon: "arms", color: "orange" },
  { id: "elbow", name: "Elbow", icon: "elbow", color: "yellow" },
  { id: "wrist", name: "Wrist & Hand", icon: "wrist", color: "pink" },
  { id: "lower-back", name: "Lower Back", icon: "lower-back", color: "accent" },
  { id: "hip", name: "Hip", icon: "hip", color: "teal" },
  { id: "knee", name: "Knee", icon: "knee", color: "blue" },
  { id: "ankle-foot", name: "Ankle & Foot", icon: "ankle-foot", color: "orange" },
  { id: "core", name: "Core", icon: "core", color: "purple" },
  { id: "balance", name: "Balance & Whole Body", icon: "balance", color: "accent" }
];

// commonRank: how common/prevalent the condition is in the general population, low = more common.
// Used to sort the condition list shown when a body region is tapped (bodymap.js), most to least common.
// Non-diagnosis catch-all entries (posture, general, strength-training, conditioning, post-surgery) use 999
// so they always sort to the bottom; they aren't real conditions to rank by prevalence.
window.CONDITIONS = [
  { id: "tos", name: "Neck and arm tension", aka: "thoracic outlet syndrome", regions: ["neck", "shoulder", "upper-back"], commonRank: 23, blurb: "Tightness through the neck, chest, and shoulders. These routines use gentle stretches and posture work. Stop if your arm tingles or feels heavy." },
  { id: "upper-cross", name: "Rounded shoulders or forward head", aka: "upper crossed syndrome posture", regions: ["neck", "shoulder", "upper-back"], commonRank: 16, blurb: "Gentle stretches for the chest and neck, with strengthening for the upper back." },
  { id: "upper-back", name: "Upper back aches", aka: "upper back pain thoracic spine mid back between shoulder blades", regions: ["upper-back"], commonRank: 5.5, blurb: "Achiness or tightness around and between the shoulder blades, often after long sitting or desk time. Gentle upper back movement and light shoulder-blade strengthening are commonly used. If pain is severe or follows an injury, see a professional. Chest pain or shortness of breath needs emergency help." },
  { id: "neck-pain", name: "Neck stiffness", aka: "neck pain", regions: ["neck", "upper-back"], commonRank: 2, blurb: "General neck stiffness or ache. Gentle movement, neck strengthening, and upper back mobility may help." },
  { id: "headache", name: "Headaches with a tight neck", aka: "tension headaches", regions: ["neck"], commonRank: 4, blurb: "Headaches that come with a tight neck or shoulders. Gentle neck and posture work may help some people. A sudden severe headache, or one with weakness, confusion, or vision changes, needs emergency help." },
  { id: "shoulder-pain", name: "Shoulder aches", aka: "general shoulder pain", regions: ["shoulder"], commonRank: 3, blurb: "An achy or pinchy shoulder when reaching or lifting. Building shoulder and shoulder-blade strength may help." },
  { id: "rotator-cuff", name: "Sore when reaching or lifting", aka: "rotator cuff injury impingement", regions: ["shoulder"], commonRank: 11, blurb: "Soreness in the shoulder with reaching or lifting. Gradual shoulder and shoulder-blade strengthening is commonly used." },
  { id: "frozen-shoulder", name: "Stiff, limited shoulder movement", aka: "frozen shoulder", regions: ["shoulder"], commonRank: 17, blurb: "A shoulder that feels stiff and hard to move. Frequent, gentle range-of-motion work within a comfortable limit is commonly used." },
  { id: "tennis-elbow", name: "Outer elbow soreness", aka: "tennis elbow", regions: ["elbow", "wrist"], commonRank: 20, blurb: "Soreness on the outside of the elbow with gripping and wrist work. Slow, lowering-only strengthening is commonly used." },
  { id: "golfers-elbow", name: "Inner elbow soreness", aka: "golfer's elbow", regions: ["elbow", "wrist"], commonRank: 21, blurb: "Soreness on the inside of the elbow. It uses the same slow strengthening approach, on the other side." },
  { id: "carpal-tunnel", name: "Hand and wrist strain", aka: "carpal tunnel syndrome", regions: ["wrist"], commonRank: 14, blurb: "Wrist and hand strain from desk or hand work. Gentle tendon glides and stretches are sometimes used. If numbness or tingling is new or getting worse, see a professional." },
  { id: "wrist-pain", name: "Wrist soreness or weakness", aka: "wrist pain", regions: ["wrist"], commonRank: 6, blurb: "General wrist soreness or weakness. Gentle movement first, then gradual strengthening." },
  { id: "arthritis-hand", name: "Stiff, achy fingers and thumbs", aka: "hand arthritis stiffness", regions: ["wrist"], commonRank: 13, blurb: "Stiff or achy fingers and thumbs. Daily gentle movement and light strengthening can help keep hands moving." },
  { id: "low-back-pain", name: "Low back aches", aka: "low back pain", regions: ["lower-back", "core", "hip"], commonRank: 1, blurb: "A very common complaint. Gentle movement, core endurance, hip strength, and walking are often used. Get urgent help for numbness around your groin, trouble peeing, or weakness in both legs." },
  { id: "sciatica", name: "Back and leg discomfort", aka: "sciatica leg nerve pain", regions: ["lower-back", "hip"], commonRank: 15, blurb: "Discomfort that runs from the back or buttock down the leg. Gentle nerve glides, back care, and hip stretches are commonly used. If it is severe or getting worse, see a professional. Get urgent help for numbness around your groin, trouble peeing, or weakness in both legs." },
  // hidden: kept so saved data and old tags still resolve, but no longer offered in onboarding, the body map, or the builder
  { id: "disc", name: "Back discomfort with bending", aka: "disc bulge back pain", regions: ["lower-back"], commonRank: 8, hidden: true, blurb: "Back discomfort that changes with bending or sitting. Some people find gentle back-extension movements comfortable. A professional can tell you which direction suits you." },
  { id: "hip-pain", name: "Hip aches", aka: "hip pain bursitis arthritis", regions: ["hip"], commonRank: 7, blurb: "Aching in the groin, side of the hip, or buttock. Strengthening the hip muscles is commonly used." },
  { id: "knee-pain", name: "Knee aches", aka: "kneecap knee pain", regions: ["knee", "hip"], commonRank: 12, blurb: "Aching around the kneecap with stairs, squatting, or sitting. Quad and hip strengthening are commonly used." },
  { id: "knee-oa", name: "Stiff, achy knees", aka: "knee arthritis osteoarthritis", regions: ["knee"], commonRank: 5, blurb: "Stiff or sore knees. Gentle movement, strengthening, and regular walking are commonly used." },
  { id: "post-surgery", name: "Getting moving after surgery", aka: "post-surgery recovery", regions: ["knee", "ankle-foot", "balance"], commonRank: 999, blurb: "Gentle early movement after a procedure. Always follow your surgeon's or therapist's instructions first." },
  { id: "itb", name: "Outer thigh or knee tightness", aka: "IT band", regions: ["knee", "hip"], commonRank: 19, blurb: "Tightness along the outer thigh or outer knee. Hip strengthening and targeted stretching are commonly used." },
  { id: "ankle-sprain", name: "Rolled or weak ankle", aka: "ankle sprain recovery", regions: ["ankle-foot", "balance"], commonRank: 9, blurb: "After a rolled ankle: restore movement, rebuild strength in every direction, then practice balance." },
  { id: "achilles", name: "Lower calf and heel cord soreness", aka: "achilles tendon pain", regions: ["ankle-foot"], commonRank: 18, blurb: "Soreness in the cord above the heel. Slow, steady calf and heel work is commonly used." },
  { id: "plantar-fasciitis", name: "Heel and arch soreness", aka: "plantar fasciitis heel pain", regions: ["ankle-foot"], commonRank: 10, blurb: "Heel or arch soreness, often worst with the first steps of the day. Calf and arch stretching and foot strengthening are commonly used." },
  { id: "posture", name: "Slouching or posture", aka: "posture improvement", regions: ["upper-back", "neck", "core"], commonRank: 999, blurb: "Standing and sitting taller with less effort. Open the chest, strengthen the back, and move often." },
  { id: "balance-falls", name: "Steadier balance", aka: "balance fall prevention", regions: ["balance", "ankle-foot", "hip"], commonRank: 22, blurb: "Balance can be practiced at any age. Regular, gentle balance work may help you feel steadier." },
  { id: "general", name: "General strength and mobility", aka: "general fitness", regions: ["balance", "core"], commonRank: 999, blurb: "Overall conditioning: getting stronger, moving more easily, and keeping your independence." },
  { id: "strength-training", name: "Strength and muscle building", aka: "strength training gym", regions: ["chest", "arms", "upper-back", "shoulder", "hip", "knee", "core"], commonRank: 999, blurb: "Classic gym training to build muscle and strength. Start lighter than you think and progress gradually." },
  { id: "conditioning", name: "Cardio and conditioning", aka: "cardio conditioning", regions: ["balance", "hip", "knee"], commonRank: 999, blurb: "Heart and lung fitness with the treadmill, bike, rower, stairs, or intervals. Build up gradually." }
];

// Broad categories so long lists (onboarding conditions, routine templates)
// can be browsed as "pick an area first, then the specifics".
window.CONDITION_GROUPS = [
  { id: "grp-neck-shoulder", name: "Neck & Shoulders", icon: "shoulder", color: "blue", blurb: "Neck, shoulders, and posture", conditions: ["neck-pain", "shoulder-pain", "headache", "posture", "rotator-cuff", "upper-cross", "frozen-shoulder", "tos"] },
  { id: "grp-arm", name: "Elbows, Wrists & Hands", icon: "wrist", color: "pink", blurb: "Elbows, wrists, and hands", conditions: ["wrist-pain", "arthritis-hand", "carpal-tunnel", "tennis-elbow", "golfers-elbow"] },
  { id: "grp-back", name: "Back", icon: "lower-back", color: "accent", blurb: "Upper back, low back, and legs", conditions: ["low-back-pain", "upper-back", "sciatica"] },
  { id: "grp-leg", name: "Hips & Knees", icon: "knee", color: "teal", blurb: "Hips and knees", conditions: ["knee-pain", "hip-pain", "knee-oa", "itb"] },
  { id: "grp-foot", name: "Feet & Ankles", icon: "ankle-foot", color: "orange", blurb: "Ankles, heels, and feet", conditions: ["ankle-sprain", "plantar-fasciitis", "achilles"] },
  { id: "grp-balance", name: "Balance & Recovery", icon: "balance", color: "yellow", blurb: "Steadiness and getting moving again", conditions: ["balance-falls", "general", "post-surgery"] },
  { id: "grp-gym", name: "Gym & Fitness", icon: "dumbbell", color: "purple", blurb: "Building muscle, strength, and cardio fitness", conditions: ["strength-training", "conditioning"] }
];

window.TEMPLATE_GROUPS = [
  { id: "tg-neck", name: "Neck, Shoulders & Posture", icon: "shoulder", color: "blue", blurb: "Neck, shoulders, and posture", templates: ["tpl-neck", "tpl-tos", "tpl-upper-cross", "tpl-rotator-cuff", "tpl-frozen-shoulder"] },
  { id: "tg-arm", name: "Elbows, Wrists & Hands", icon: "wrist", color: "pink", blurb: "Elbows, wrists, and grip", templates: ["tpl-tennis-elbow", "tpl-carpal"] },
  { id: "tg-back", name: "Back & Core", icon: "lower-back", color: "accent", blurb: "Upper and lower back care, and core strength", templates: ["tpl-low-back", "tpl-thoracic-mobility", "tpl-upper-back-strength", "tpl-sciatica", "tpl-core-gentle", "tpl-abs"] },
  { id: "tg-leg", name: "Hips & Knees", icon: "knee", color: "teal", blurb: "Hip strength and knee care", templates: ["tpl-hip", "tpl-knee"] },
  { id: "tg-legs", name: "Legs", icon: "step", color: "accent", blurb: "Stretches, warmups, strength, yoga, and recovery for your legs", templates: ["tpl-leg-warmup", "tpl-leg-stretch", "tpl-leg-strength", "tpl-leg-yoga", "tpl-leg-recovery", "tpl-legs"] },
  { id: "tg-foot", name: "Feet, Ankles & Balance", icon: "balance", color: "orange", blurb: "Ankles, heels, and steadiness", templates: ["tpl-ankle", "tpl-foot", "tpl-balance"] },
  { id: "tg-full", name: "Full Body at Home", icon: "arms", color: "teal", blurb: "Whole-body strength and stretching with little or no equipment", templates: ["tpl-home-full-body", "tpl-full-body-stretch"] },
  { id: "tg-gentle", name: "Gentle Full-Body Start", icon: "leaf", color: "yellow", blurb: "A kind first routine after a long break", templates: ["tpl-gentle-full"] },
  { id: "tg-gym", name: "Gym Strength (Weights)", icon: "dumbbell", color: "purple", blurb: "A daily base, evening wind-down, rest-day cardio, plus push / pull / legs and upper / lower plans", templates: ["tpl-daily-base", "tpl-wind-down", "tpl-rest-day-cardio", "tpl-gym-start", "tpl-push", "tpl-pull", "tpl-legs", "tpl-upper", "tpl-upper-b", "tpl-lower", "tpl-lower-b", "tpl-kettlebell", "tpl-abs"] },
  { id: "tg-cardio", name: "Cardio & Conditioning", icon: "run", color: "red", blurb: "Heart and lung fitness, from a first walk to the machines", templates: ["tpl-cardio-start", "tpl-cardio"] },
  { id: "tg-yoga", name: "Yoga", icon: "sun", color: "pink", blurb: "A short flow and the full-length beginner flow", templates: ["tpl-yoga-gentle", "tpl-yoga-beginner-flow"] }
];

// Everyday muscle names -> precise anatomical names, shown in exercise details.
// Terms that already carry a parenthetical or are anatomical stay untouched.
window.MUSCLE_MAP = {
  "chest": "pectoralis major",
  "upper chest": "clavicular pectoralis major",
  "lower chest": "sternal pectoralis major",
  "shoulders": "deltoids",
  "shoulder": "deltoid, rotator cuff",
  "front shoulders": "anterior deltoids",
  "front of shoulder": "anterior deltoid",
  "rear shoulders": "posterior deltoids",
  "rear delts": "posterior deltoids",
  "posterior shoulder": "posterior deltoid, infraspinatus",
  "triceps": "triceps brachii",
  "biceps": "biceps brachii",
  "forearms": "wrist flexors & extensors",
  "grip": "forearm flexors, hand intrinsics",
  "lats": "latissimus dorsi",
  "lat": "latissimus dorsi",
  "back": "latissimus dorsi, trapezius, spinal erectors",
  "entire back": "latissimus dorsi, trapezius, rhomboids, erector spinae",
  "upper back": "trapezius, rhomboids",
  "mid back": "middle trapezius, rhomboids",
  "mid-back": "middle trapezius, rhomboids",
  "especially mid-back": "middle trapezius, rhomboids",
  "mid traps": "middle trapezius",
  "lower traps": "lower trapezius",
  "lower back": "erector spinae, quadratus lumborum",
  "back extensors": "erector spinae",
  "spinal extensors": "erector spinae",
  "serratus": "serratus anterior",
  "rotator cuff": "supraspinatus, infraspinatus, teres minor, subscapularis",
  "core": "rectus abdominis, obliques, transverse abdominis",
  "deep core": "transverse abdominis",
  "deep abdominals": "transverse abdominis",
  "lower abs": "lower rectus abdominis",
  "obliques": "internal & external obliques",
  "side core": "obliques, quadratus lumborum",
  "anti-rotation core": "obliques, transverse abdominis",
  "glutes": "gluteus maximus",
  "side hip": "gluteus medius",
  "side hips": "gluteus medius",
  "hip abductors": "gluteus medius & minimus, TFL",
  "hip flexors": "iliopsoas, rectus femoris",
  "deep hip rotators": "piriformis, obturators, gemelli",
  "hips": "gluteals, hip flexors",
  "groin": "hip adductors",
  "hamstrings": "biceps femoris, semitendinosus, semimembranosus",
  "quads": "quadriceps femoris",
  "front of thigh": "quadriceps femoris",
  "calves": "gastrocnemius, soleus",
  "calf": "gastrocnemius, soleus",
  "shin": "tibialis anterior",
  "legs": "quadriceps, hamstrings, gluteals, calves",
  "whole lower body": "quadriceps, gluteals, hamstrings, calves",
  "deep neck flexors": "longus colli, longus capitis",
  "neck rotators": "SCM, splenius muscles",
  "postural muscles": "deep spinal stabilizers, lower trapezius"
};

window.EQUIPMENT = [
  { id: "none", name: "No Equipment", icon: "bodyweight" },
  { id: "band", name: "Resistance Band", icon: "band" },
  { id: "dumbbell", name: "Dumbbell", icon: "dumbbell" },
  { id: "barbell", name: "Barbell", icon: "barbell" },
  { id: "kettlebell", name: "Kettlebell", icon: "kettlebell" },
  { id: "medicine-ball", name: "Medicine Ball", icon: "medicine-ball" },
  { id: "putty", name: "Therapy Putty", icon: "putty" },
  { id: "suspension", name: "Suspension Straps", icon: "suspension" },
  { id: "door-pulley", name: "Door Pulley", icon: "door-pulley" },
  { id: "cable", name: "Cable Station", icon: "cable" },
  { id: "machine", name: "Gym Machine", icon: "machine" },
  { id: "smith-machine", name: "Smith Machine", icon: "smith-machine" },
  { id: "cardio-machine", name: "Cardio Machine", icon: "run" },
  { id: "jump-rope", name: "Jump Rope", icon: "jump-rope" },
  { id: "bench", name: "Bench", icon: "bench" },
  { id: "pullup-bar", name: "Pull-Up Bar", icon: "pullup-bar" },
  { id: "chair", name: "Chair", icon: "chair" },
  { id: "wall", name: "Wall", icon: "wall" },
  { id: "towel", name: "Towel / Strap", icon: "towel" },
  { id: "doorway", name: "Doorway", icon: "doorway" },
  { id: "table", name: "Table / Counter", icon: "table" },
  { id: "foam-roller", name: "Foam Roller", icon: "foam-roller" },
  { id: "step", name: "Step / Stairs", icon: "step" },
  { id: "ball", name: "Ball / Cushion", icon: "ball" },
  { id: "stick", name: "Stick / Hammer", icon: "stick" }
];

window.EX_TYPES = [
  { id: "yoga", name: "Yoga", color: "pink" },
  { id: "stretch", name: "Stretch", color: "teal" },
  { id: "strengthen", name: "Strengthen", color: "accent" },
  { id: "mobility", name: "Mobility", color: "blue" },
  { id: "nerve-glide", name: "Nerve Glide", color: "orange" },
  { id: "balance", name: "Balance", color: "yellow" },
  { id: "lift", name: "Gym Lift", color: "purple" },
  { id: "cardio", name: "Cardio", color: "red" },
  { id: "recovery", name: "Recovery", color: "teal" }
];

// Routine types for the library filter. Most are auto-detected from a routine's
// exercises; the rest (yoga, warm-up, etc.) can be picked manually in the editor.
window.ROUTINE_TYPES = [
  { id: "rehab", name: "Rehab", icon: "medical" },
  { id: "stretching", name: "Stretching", icon: "leaf" },
  { id: "strengthening", name: "Strengthening", icon: "arms" },
  { id: "mobility", name: "Mobility", icon: "stick" },
  { id: "gym", name: "Gym", icon: "barbell" },
  { id: "cardio", name: "Cardio", icon: "run" },
  { id: "balance", name: "Balance", icon: "balance" },
  { id: "yoga", name: "Yoga", icon: "sun" },
  { id: "posture", name: "Posture", icon: "upper-back" },
  { id: "warmup", name: "Warm-Up", icon: "flame" },
  { id: "recovery", name: "Recovery", icon: "heart" },
  { id: "mixed", name: "Mixed", icon: "sparkle" }
];

// Routine templates. Items may override the exercise's default dose.
window.TEMPLATES = [
  {
    id: "tpl-tos", name: "Neck, Chest and Shoulder Opener", conditions: ["tos"],
    desc: "Opens the chest, relaxes the neck, and builds shoulder-blade support. Go gently, and stop if your arm tingles. New arm numbness, weakness, or swelling means see a professional.",
    items: ["breathing-diaphragm", "upper-trap-stretch", "doorway-pec-stretch", "chin-tuck", "band-row", "serratus-punch", "prone-ytw"]
  },
  {
    id: "tpl-upper-cross", name: "Posture Reset (Upper Body)", conditions: ["upper-cross", "posture"],
    desc: "Stretch the tight chest and neck, and strengthen the upper back.",
    items: ["doorway-pec-stretch", "upper-trap-stretch", "seated-thoracic-extension-chair", "chin-tuck", "wall-angels", "band-pull-apart", "face-pull", "prone-cobra"]
  },
  {
    id: "tpl-neck", name: "Gentle Neck Routine", conditions: ["neck-pain", "headache"],
    desc: "Gentle movement, neck strengthening, and tension release for a stiff neck.",
    items: ["neck-rotation", "upper-trap-stretch", "levator-stretch", "chin-tuck", "deep-neck-flexor-lift", "shoulder-shrug-roll", "suboccipital-release"]
  },
  {
    id: "tpl-rotator-cuff", name: "Shoulder Strength Builder", conditions: ["rotator-cuff", "shoulder-pain"],
    desc: "Gradual shoulder and shoulder-blade strengthening. Start light and build slowly.",
    items: ["pendulum", "cross-body-stretch", "band-external-rotation", "band-internal-rotation", "scaption-raise", "band-row", "prone-ytw", "wall-slides"]
  },
  {
    id: "tpl-frozen-shoulder", name: "Gentle Shoulder Mobility", conditions: ["frozen-shoulder"],
    desc: "Frequent, gentle range-of-motion work. Go at your own pace; change takes patience.",
    items: ["pendulum", "shoulder-flexion-wall-walk", "wall-slides", "behind-back-towel-stretch", "cross-body-stretch", "isometric-shoulder-abduction"]
  },
  {
    id: "tpl-tennis-elbow", name: "Elbow and Forearm Strength", conditions: ["tennis-elbow", "golfers-elbow"],
    desc: "Slow lowering-only strengthening plus stretching. Every other day is plenty to start. Stop if pain increases.",
    items: ["wrist-extensor-stretch", "wrist-flexor-stretch", "eccentric-wrist-extension", "eccentric-wrist-flexion", "forearm-rotation"]
  },
  {
    id: "tpl-carpal", name: "Wrist and Hand Care", conditions: ["carpal-tunnel", "wrist-pain", "arthritis-hand"],
    desc: "Tendon glides and gentle stretches to keep the wrist and hand moving. Fine to do daily.",
    items: ["wrist-circles", "tendon-glides", "wrist-flexor-stretch", "wrist-extensor-stretch", "finger-band-extension", "grip-squeeze"]
  },
  {
    id: "tpl-low-back", name: "Low Back Care", conditions: ["low-back-pain"],
    desc: "Gentle movement plus three well-known core endurance exercises, finished with hip support. Every other day is plenty to start.",
    items: ["pelvic-tilt", "cat-cow", "knee-to-chest", "lower-trunk-rotation", "curl-up", "side-plank-knees", "bird-dog", "glute-bridge", "hip-flexor-stretch"]
  },
  {
    id: "tpl-thoracic-mobility", name: "Upper Back Mobility", conditions: ["upper-back"],
    desc: "Gentle moves for your upper (thoracic) spine, the part of your back between your shoulder blades. Go slowly and stay in a comfortable range.",
    items: ["cat-cow", "seated-thoracic-extension-chair", "open-book", "thread-the-needle", "childs-pose-lat-reach", "breathing-diaphragm"]
  },
  {
    id: "tpl-upper-back-strength", name: "Upper Back Strength and Posture", conditions: ["upper-back"],
    desc: "Light shoulder-blade and upper back strengthening. Start with no weight and build slowly. Every other day is plenty.",
    items: ["doorway-pec-stretch", "band-row", "wall-angels", "prone-cobra", "bird-dog"]
  },
  {
    id: "tpl-sciatica", name: "Back and Leg Mobility", conditions: ["sciatica"],
    desc: "Gentle movement, a nerve slider, a hip stretch, and back-friendly strengthening. Stop if leg pain gets worse.",
    items: ["pelvic-tilt", "sciatic-nerve-floss", "figure-4-stretch", "glute-bridge", "bird-dog", "supported-rest-90-90"]
  },
  {
    id: "tpl-hip", name: "Hip Strength & Mobility", conditions: ["hip-pain", "itb"],
    desc: "Works the hip muscles from every angle, then stretches them. Every other day is plenty to start.",
    items: ["glute-bridge", "clamshell", "side-lying-hip-abduction", "standing-hip-abduction", "monster-walk", "hip-flexor-stretch", "figure-4-stretch", "butterfly-stretch"]
  },
  {
    id: "tpl-knee", name: "Knee Builder", conditions: ["knee-pain", "knee-oa"],
    desc: "Quad and hip strengthening for stiff or achy knees.",
    items: ["quad-set", "straight-leg-raise", "short-arc-quad", "sit-to-stand", "mini-squat", "step-up", "standing-hamstring-curl", "clamshell", "quad-stretch"]
  },
  {
    id: "tpl-leg-warmup", name: "Leg Warmup", conditions: [], kind: "warmup",
    desc: "Easy moves that wake up the hips, knees, and ankles. Do it before walks, leg day, or any lower-body session.",
    items: [
      { id: "leg-swings", sets: 1 },
      { id: "hip-cars", sets: 1 },
      { id: "ankle-pumps", sets: 1 },
      { id: "knee-to-wall", sets: 1 },
      { id: "glute-bridge", sets: 1 },
      { id: "monster-walk", sets: 1 }
    ]
  },
  {
    id: "tpl-leg-stretch", name: "Leg Stretch Session", conditions: [],
    desc: "Stretches every major leg muscle: quads, hamstrings, glutes, inner thighs, and calves.",
    items: ["quad-stretch", "hamstring-stretch-towel", "hip-flexor-stretch", "figure-4-stretch", "butterfly-stretch", "itb-tfl-stretch", "calf-stretch-wall", "soleus-stretch"]
  },
  {
    id: "tpl-leg-strength", name: "Leg Strength (No Equipment)", conditions: [],
    desc: "Builds the quads, glutes, hamstrings, and calves using just your body weight and a chair.",
    items: ["sit-to-stand", "mini-squat", "step-up", "standing-hamstring-curl", "glute-bridge", "side-lying-hip-abduction", "calf-raise", "wall-sit"]
  },
  {
    id: "tpl-leg-yoga", name: "Yoga for Legs & Hips", conditions: [],
    desc: "A flow of standing and floor poses that stretch and strengthen the legs from hips to ankles.",
    items: ["yoga-hip-circles", "yoga-downward-dog", "yoga-low-lunge", "yoga-warrior-2", "yoga-triangle", "yoga-wide-fold", "yoga-garland", "yoga-happy-baby"]
  },
  {
    id: "tpl-leg-recovery", name: "Leg Recovery & Massage", conditions: [],
    desc: "Foam rolling and release work for tired, tight legs after workouts or long days on your feet.",
    items: ["foam-roll-quads", "foam-roll-itband", "ball-glute-release", "foot-ball-roll", "yoga-legs-up-wall"]
  },
  {
    id: "tpl-ankle", name: "Ankle Strength and Balance", conditions: ["ankle-sprain"],
    desc: "Movement, strength in every direction, then balance practice.",
    items: ["ankle-pumps", "band-ankle-4way", "calf-raise", "knee-to-wall", "calf-stretch-wall", "single-leg-stance", "single-leg-balance-foam"]
  },
  {
    id: "tpl-foot", name: "Foot & Heel Care", conditions: ["plantar-fasciitis", "achilles"],
    desc: "Stretching and strengthening for heel and arch soreness, including a slow heel-lowering exercise. Every other day is plenty for the strengthening.",
    items: ["plantar-fascia-stretch", "calf-stretch-wall", "towel-scrunch", "calf-raise", "eccentric-heel-drop", "toe-raises"]
  },
  {
    id: "tpl-balance", name: "Steady & Strong (Balance)", conditions: ["balance-falls"],
    desc: "Common strength and balance exercises. Hold a kitchen counter. If you have fallen in the past year or often feel dizzy, ask your doctor first.",
    items: ["sit-to-stand", "weight-shifts", "marching-in-place", "side-stepping", "single-leg-stance", "tandem-stance", "heel-toe-walking", "calf-raise", "toe-raises"]
  },
  {
    id: "tpl-gentle-full", name: "Gentle Full-Body Start", conditions: ["general", "post-surgery"],
    desc: "A kind first routine for rebuilding after illness, surgery, or a long break. Go at your own pace and skip anything that does not feel right.",
    items: ["breathing-diaphragm", "seated-thoracic-extension-chair", "shoulder-shrug-roll", "ankle-pumps", "quad-set", "glute-bridge", "sit-to-stand", "marching-in-place", "walking-program"]
  },
  // Short, gentle starters. Onboarding hands these out, so every exercise is Gentle or has an easy version.
  // Full-body strength at home, built on the usual adult guideline (ACSM, WHO): every major muscle group,
  // one exercise per movement (squat, push, pull, step, hinge, core, calves), 2 sets of 8 to 12, 2 or 3 days a week.
  {
    id: "tpl-home-full-body", name: "Full-Body Strength at Home", conditions: [], kind: "strengthening",
    desc: "Works every major muscle group with just a chair, a stair step, and a resistance band. Do 2 sets of each, 2 or 3 days a week with a rest day in between. Start push-ups against a kitchen counter.",
    items: [
      { id: "marching-in-place", sets: 1, reps: 30 },
      { id: "sit-to-stand", sets: 2, reps: 10 },
      { id: "push-up", sets: 2, reps: 8 },
      { id: "band-row", sets: 2, reps: 12 },
      { id: "step-up", sets: 2, reps: 8 },
      { id: "calf-raise", sets: 2, reps: 12 },
      { id: "glute-bridge", sets: 2, reps: 10 },
      { id: "bird-dog", sets: 2, reps: 6 }
    ]
  },
  // Full-body stretching, built on the usual adult guideline (ACSM): warm up first, stretch each major
  // muscle group, hold about 30 seconds, twice. Standing stretches first so there is only one trip to the floor.
  {
    id: "tpl-full-body-stretch", name: "Full-Body Stretch", conditions: [], kind: "stretching",
    desc: "Stretches the whole body from neck to calves after a short warm-up. Hold each stretch about 30 seconds and do it twice. Ease in until you feel a gentle pull, never pain. Standing stretches come first, floor stretches last.",
    items: [
      { id: "marching-in-place", sets: 1, reps: 30 },
      "upper-trap-stretch",
      "doorway-pec-stretch",
      "cross-body-stretch",
      "calf-stretch-wall",
      "quad-stretch",
      "hip-flexor-stretch",
      { id: "cat-cow", sets: 1, reps: 8 },
      { id: "knee-to-chest", sets: 2, reps: 1, hold: 30 },
      "figure-4-stretch",
      "hamstring-stretch-towel"
    ]
  },
  {
    id: "tpl-gym-start", name: "Gym Starter (Machines)", conditions: [],
    desc: "A short first gym session. Machines guide the movement, so they are a good place to learn. Do two light sets of each and rest a day between sessions.",
    items: [
      { id: "stationary-bike", timeSec: 300 },
      { id: "leg-press", sets: 2 },
      { id: "machine-chest-press", sets: 2 },
      { id: "seated-cable-row", sets: 2 },
      { id: "lat-pulldown", sets: 2 },
      { id: "seated-leg-curl", sets: 2 }
    ]
  },
  {
    id: "tpl-cardio-start", name: "Easy Cardio Start", conditions: [],
    desc: "A short warm-up, a 10 minute walk at a pace where you can still talk, and a calf stretch. Add a few minutes each week.",
    items: [{ id: "marching-in-place", sets: 1 }, "walking-program", { id: "calf-stretch-wall", sets: 1 }]
  },
  {
    id: "tpl-core-gentle", name: "Core and Posture Basics", conditions: [],
    desc: "Easy core and posture moves on the floor, at a wall, and in a chair. Start with the easier version of anything that feels hard.",
    items: [
      "pelvic-tilt",
      { id: "abdominal-bracing", sets: 2 },
      { id: "dead-bug", sets: 2 },
      { id: "plank-incline", sets: 2 },
      "seated-thoracic-extension-chair",
      { id: "chin-tuck", sets: 2 }
    ]
  },
  {
    id: "tpl-yoga-gentle", name: "Short Yoga Flow", conditions: [], kind: "yoga",
    desc: "A short, slow session with no deep bends and nothing fast. Rest in Child's Pose whenever you like.",
    items: [
      "yoga-shoulder-rolls", "yoga-neck-rolls", "yoga-cat-cow", "yoga-childs-pose",
      "yoga-low-lunge", "yoga-mountain", "yoga-star", "yoga-butterfly", "yoga-supine-twist", "yoga-corpse"
    ]
  },
  {
    id: "tpl-daily-base", name: "Daily Base (Posture, Back and Nerves)", conditions: [],
    desc: "About 19 minutes, every day, best in the morning. Neck, upper back, core, hips and nerve glides in one flow from lying down to standing. Keep the strength moves easy, 3 to 4 reps short of tired. No forward bending in the first hour after waking.",
    items: [
      { id: "deep-neck-flexor-lift", sets: 1, reps: 8, hold: 10 },
      { id: "curl-up", sets: 1, reps: 3, hold: 8 },
      { id: "glute-bridge", sets: 1, reps: 12, hold: 0 },
      { id: "thoracic-extension-foam-roller", sets: 2, reps: 8 },
      { id: "open-book", sets: 1, reps: 8, hold: 3, perSide: true },
      { id: "side-plank-knees", sets: 2, reps: 1, timeSec: 15, perSide: true },
      { id: "prone-press-up", sets: 1, reps: 10, hold: 2 },
      { id: "prone-ytw", sets: 1, reps: 8, hold: 3 },
      { id: "bird-dog", sets: 1, reps: 6, hold: 5, perSide: true },
      { id: "push-up-plus", sets: 1, reps: 10 },
      { id: "hip-flexor-stretch", sets: 1, reps: 1, hold: 30, perSide: true },
      { id: "doorway-pec-stretch", sets: 2, reps: 1, hold: 30, perSide: true },
      { id: "neck-arm-nerve-slider", sets: 1, reps: 10, perSide: true }
    ]
  },
  {
    id: "tpl-wind-down", name: "Evening Wind-Down (Self-Massage and Stretch)", conditions: [],
    desc: "About 20 minutes before bed. A tennis or massage ball for the tight spots first, then gentle neck, back and hip stretches, and a short body scan to settle. Keep the ball on muscle, never on the spine, and off the front of the chest and throat.",
    items: [
      { id: "suboccipital-release", sets: 1, timeSec: 120 },
      { id: "upper-back-ball-release", sets: 1, timeSec: 60, perSide: true },
      { id: "forearm-ball-release", sets: 1, timeSec: 60, perSide: true },
      { id: "ql-ball-release", sets: 1, timeSec: 60, perSide: true },
      { id: "ball-glute-release", sets: 1, timeSec: 45, perSide: true },
      { id: "foot-ball-roll", sets: 1, timeSec: 45, perSide: true },
      { id: "upper-trap-stretch", sets: 1, reps: 1, hold: 30, perSide: true },
      { id: "levator-stretch", sets: 1, reps: 1, hold: 30, perSide: true },
      { id: "childs-pose-lat-reach", sets: 1, reps: 1, hold: 30, perSide: true },
      { id: "ninety-ninety-stretch", sets: 1, reps: 1, hold: 45, perSide: true },
      { id: "body-scan", sets: 1, reps: 0, timeSec: 300 }
    ]
  },
  {
    id: "tpl-rest-day-cardio", name: "Rest-Day Cardio (Easy Walk or Bike)", conditions: [], kind: "cardio",
    desc: "30 minutes at a pace where you can talk but not sing. Walk outside, or replace it with the stationary bike on bad-weather days. Pairs with the 15-minute walks at the end of Push, Pull and Leg days for about 2 hours of cardio a week.",
    items: [
      { id: "brisk-outdoor-walk", sets: 1, timeSec: 1800 }
    ]
  },
  {
    id: "tpl-push", name: "Push Day (Chest, Shoulders, Triceps)", conditions: ["strength-training"],
    desc: "Dumbbells and machines, kind to the wrists and the front of the shoulder. Do Push-Up Plus on fists. YTWL and shrugs balance all the pressing. Drop the flies if the front of your shoulder aches.",
    warmup: [
      { id: "push-up-plus", sets: 2, reps: 10 },
      { id: "prone-ytw", sets: 2, reps: 8, variant: "Y-T-W-L" }
    ],
    items: [
      { id: "incline-dumbbell-press", sets: 3, reps: 10 },
      { id: "machine-shoulder-press", sets: 3, reps: 10, variant: "Palms-In Machine Press" },
      { id: "pec-deck", sets: 2, reps: 12 },
      { id: "lateral-raise", sets: 3, reps: 12 },
      { id: "dumbbell-shrug", sets: 2, reps: 12 },
      { id: "tricep-pushdown", sets: 2, reps: 12 },
      { id: "overhead-tricep-extension", sets: 2, reps: 12, variant: "Rope Overhead Extension" },
      { id: "isometric-wrist-extension", sets: 3, reps: 1, hold: 30 },
      { id: "ecu-wrist-hold", sets: 3, reps: 1, hold: 30 },
      { id: "incline-treadmill-walk", sets: 1, timeSec: 900 }
    ]
  },
  {
    id: "tpl-pull", name: "Pull Day (Back & Biceps)", conditions: ["strength-training"],
    desc: "Lats, mid back, rear shoulders, traps, low back and biceps. Chest-supported rows spare the low back, and the machine preacher curl is easiest on the wrist and the front of the shoulder.",
    warmup: [
      { id: "push-up-plus", sets: 2, reps: 10 }
    ],
    items: [
      { id: "lat-pulldown", sets: 3, reps: 10, variant: "Close Neutral Grip" },
      { id: "chest-supported-db-row", sets: 3, reps: 10 },
      { id: "straight-arm-band-pullback", sets: 2, reps: 12, variant: "Cable Straight-Arm Pulldown" },
      { id: "rear-delt-fly", sets: 3, reps: 15, variant: "Reverse Pec Deck" },
      { id: "dumbbell-shrug", sets: 3, reps: 12 },
      { id: "back-extension", sets: 3, reps: 1, hold: 25 },
      { id: "preacher-curl", sets: 2, reps: 12, variant: "Machine Preacher Curl" },
      { id: "hammer-curl", sets: 2, reps: 12 },
      { id: "isometric-wrist-extension", sets: 3, reps: 1, hold: 30 },
      { id: "ecu-wrist-hold", sets: 3, reps: 1, hold: 30 },
      { id: "incline-treadmill-walk", sets: 1, timeSec: 900 }
    ]
  },
  {
    id: "tpl-legs", name: "Leg Day (Quads, Glutes, Hamstrings)", conditions: ["strength-training"],
    desc: "Machines and dumbbells, no barbell. Back-supported squatting, a hip hinge, glutes, inner and outer thighs, calves, shins, and a carry for the side of the low back. Swap the leg extension for split squats now and then.",
    warmup: [
      { id: "glute-bridge", sets: 2, reps: 10, hold: 0 },
      { id: "worlds-greatest-stretch", sets: 1, reps: 5, perSide: true }
    ],
    items: [
      { id: "hack-squat", sets: 3, reps: 10 },
      { id: "romanian-deadlift", sets: 3, reps: 10, variant: "Dumbbell RDL" },
      { id: "leg-extension", sets: 2, reps: 12 },
      { id: "machine-hip-thrust", sets: 3, reps: 10 },
      { id: "seated-leg-curl", sets: 2, reps: 12 },
      { id: "hip-abduction-machine", sets: 2, reps: 15 },
      { id: "hip-adduction-machine", sets: 2, reps: 15 },
      { id: "calf-raise", sets: 3, reps: 12 },
      { id: "toe-raises", sets: 2, reps: 15 },
      { id: "suitcase-carry", sets: 2, reps: 1, timeSec: 30, perSide: true },
      { id: "incline-treadmill-walk", sets: 1, timeSec: 900 }
    ]
  },
  {
    id: "tpl-upper", name: "Upper Body Day A (Incline Focus)", conditions: ["strength-training"],
    desc: "Upper body for an upper / lower split, built around the incline press. Rows outnumber presses to help rounded shoulders. Do Push-Up Plus on fists.",
    warmup: [
      { id: "push-up-plus", sets: 2, reps: 10 },
      { id: "prone-ytw", sets: 2, reps: 8, variant: "Y-T-W-L" }
    ],
    items: [
      { id: "incline-dumbbell-press", sets: 3, reps: 10 },
      { id: "chest-supported-db-row", sets: 3, reps: 10 },
      { id: "pec-deck", sets: 2, reps: 12 },
      { id: "lat-pulldown", sets: 2, reps: 12 },
      { id: "lateral-raise", sets: 2, reps: 12 },
      { id: "face-pull", sets: 3, reps: 15, variant: "Cable Face Pull" },
      { id: "hammer-curl", sets: 2, reps: 12 },
      { id: "isometric-wrist-extension", sets: 3, reps: 1, hold: 30 },
      { id: "ecu-wrist-hold", sets: 3, reps: 1, hold: 30 }
    ]
  },
  {
    id: "tpl-upper-b", name: "Upper Body Day B (Overhead Focus)", conditions: ["strength-training"],
    desc: "The second upper day, built around the overhead press, with mid-back and low-back work. Do Push-Up Plus on fists.",
    warmup: [
      { id: "push-up-plus", sets: 2, reps: 10 },
      { id: "prone-ytw", sets: 2, reps: 8, variant: "Y-T-W-L" }
    ],
    items: [
      { id: "seated-dumbbell-shoulder-press", sets: 3, reps: 10 },
      { id: "machine-chest-press", sets: 3, reps: 10 },
      { id: "lat-pulldown", sets: 3, reps: 12, variant: "Close Neutral Grip" },
      { id: "single-arm-dumbbell-row", sets: 3, reps: 10, perSide: true },
      { id: "kelso-shrug", sets: 2, reps: 12 },
      { id: "lateral-raise", sets: 2, reps: 12 },
      { id: "face-pull", sets: 3, reps: 15, variant: "Cable Face Pull" },
      { id: "back-extension", sets: 3, reps: 1, hold: 25 },
      { id: "isometric-wrist-extension", sets: 3, reps: 1, hold: 30 },
      { id: "ecu-wrist-hold", sets: 3, reps: 1, hold: 30 }
    ]
  },
  {
    id: "tpl-lower", name: "Lower Body Day A (Squat & Hinge)", conditions: ["strength-training"],
    desc: "Lower body for an upper / lower split. A squat, a hip hinge, step-ups, side hips, calves, and a carry for the side of the low back.",
    warmup: [
      { id: "glute-bridge", sets: 2, reps: 10, hold: 0 },
      { id: "worlds-greatest-stretch", sets: 1, reps: 5, perSide: true }
    ],
    items: [
      { id: "goblet-squat", sets: 3, reps: 10 },
      { id: "romanian-deadlift", sets: 3, reps: 10, variant: "Dumbbell RDL" },
      { id: "step-up", sets: 2, reps: 8, perSide: true },
      { id: "hip-abduction-machine", sets: 2, reps: 15 },
      { id: "calf-raise", sets: 2, reps: 12 },
      { id: "suitcase-carry", sets: 2, reps: 1, timeSec: 30, perSide: true }
    ]
  },
  {
    id: "tpl-lower-b", name: "Lower Body Day B (Single Leg & Glutes)", conditions: ["strength-training"],
    desc: "The second lower day. Anti-twist core, inner thighs, split squats, glutes, hamstrings, calves and shins.",
    warmup: [
      { id: "glute-bridge", sets: 2, reps: 10, hold: 0 },
      { id: "worlds-greatest-stretch", sets: 1, reps: 5, perSide: true }
    ],
    items: [
      { id: "pallof-press", sets: 2, reps: 10, perSide: true },
      { id: "copenhagen-plank", sets: 2, reps: 1, hold: 15, perSide: true },
      { id: "bulgarian-split-squat", sets: 3, reps: 8, perSide: true },
      { id: "machine-hip-thrust", sets: 3, reps: 10 },
      { id: "seated-leg-curl", sets: 3, reps: 12 },
      { id: "hip-abduction-machine", sets: 2, reps: 15 },
      { id: "calf-raise", sets: 2, reps: 12, perSide: true, variant: "Single-Leg Heel Raise" },
      { id: "toe-raises", sets: 2, reps: 15 }
    ]
  },
  {
    id: "tpl-kettlebell", name: "Kettlebell Full Body", conditions: ["strength-training", "general"],
    desc: "One kettlebell, whole body. Swings, squats, and carries build strength and conditioning together.",
    items: ["kettlebell-swing", "goblet-squat", "kettlebell-deadlift", "single-arm-dumbbell-row", "suitcase-carry", "plank"]
  },
  {
    id: "tpl-cardio", name: "Cardio & Conditioning Day", conditions: ["conditioning"],
    desc: "A complete cardio session. Warm up easy, pick your main machine, then finish with intervals if you have gas left.",
    items: ["incline-treadmill-walk", "stationary-bike", "rowing-machine", "stair-climber", "sprint-intervals"]
  },
  {
    id: "tpl-abs", name: "Core & Abs Day", conditions: ["strength-training"],
    desc: "Ab training with weighted flexion, hanging work, anti-rotation, and a carry to finish.",
    items: ["cable-crunch", "decline-sit-up", "hanging-leg-raise", "bicycle-crunch", "pallof-press", "suitcase-carry"]
  },
  {
    id: "tpl-yoga-beginner-flow", name: "Beginner Yoga Flow", conditions: [], kind: "yoga",
    desc: "A full beginner vinyasa flow: joint warm-up, sun-salutation-style rounds, a standing warrior sequence on both sides, a floor cool-down, and a seated close with breath work.",
    items: [
      "yoga-wrist-rolls", "yoga-neck-rolls", "yoga-shoulder-rolls", "yoga-hip-circles", "yoga-ankle-rolls",
      "yoga-cat-cow",
      "yoga-downward-dog", "yoga-plank", "yoga-chaturanga", "yoga-upward-dog", "yoga-downward-dog",
      "yoga-childs-pose", "yoga-sphinx",
      { id: "yoga-chaturanga", reps: 4 }, "yoga-upward-dog", "yoga-childs-pose",
      "yoga-seated-forward-fold", "yoga-boat",
      "knee-to-chest", "lower-trunk-rotation", "yoga-supine-twist",
      { id: "knee-to-chest", perSide: false, reps: 1, hold: 30 },
      "yoga-happy-baby", "yoga-seated-roll-up",
      "yoga-plank", { id: "yoga-chaturanga", reps: 4 }, "yoga-downward-dog",
      "yoga-standing-forward-fold", { id: "yoga-half-lift", reps: 2 }, "yoga-standing-backbend",
      { id: "yoga-tree", perSide: false },
      { id: "yoga-warrior-1", perSide: false }, { id: "yoga-warrior-2", perSide: false }, "yoga-star",
      { id: "yoga-warrior-2", perSide: false }, { id: "yoga-reverse-warrior", perSide: false },
      { id: "yoga-side-stretch-elbow-knee", perSide: false },
      { id: "yoga-warrior-3", perSide: false }, { id: "yoga-warrior-2", perSide: false }, { id: "yoga-warrior-1", perSide: false },
      { id: "yoga-tree", perSide: false },
      { id: "yoga-warrior-1", perSide: false }, { id: "yoga-warrior-2", perSide: false }, "yoga-star",
      { id: "yoga-warrior-2", perSide: false }, { id: "yoga-reverse-warrior", perSide: false },
      { id: "yoga-side-stretch-elbow-knee", perSide: false },
      { id: "yoga-warrior-3", perSide: false }, { id: "yoga-warrior-2", perSide: false }, { id: "yoga-warrior-1", perSide: false },
      "yoga-standing-forward-fold", "yoga-downward-dog",
      { id: "yoga-chaturanga", reps: 2 }, "yoga-downward-dog", "yoga-upward-dog", "yoga-childs-pose",
      "yoga-butterfly",
      { id: "yoga-seated-forward-fold", perSide: true },
      "yoga-seated-forward-fold", "yoga-pike-bent-knee-side-stretch",
      { id: "knee-to-chest", perSide: false, reps: 1, hold: 30 },
      "yoga-happy-baby", "yoga-supine-final-stretch", "yoga-corpse",
      "yoga-anjali-mudra", "yoga-neck-rolls", "yoga-shoulder-rolls", "yoga-closing-self-hug"
    ]
  }
];
