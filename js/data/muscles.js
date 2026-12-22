// MoveWell muscles: plain names for the 3D body, and how the wording in each exercise's
// "muscles" line maps onto it. Used by js/body3d.js. The parts match models/body-1.bin.gz.
(function () {
// key: [plain name, anatomical name, what it does]
const MUSCLES = {
  chest: ["Chest", "pectoralis major", "Pushes things away and brings your arms across your body."],
  chest_deep: ["Deep chest", "pectoralis minor", "Pulls the shoulder blade forward and down. It sits under the main chest muscle."],
  delt_front: ["Front of shoulder", "anterior deltoid", "Lifts your arm out in front of you."],
  delt_side: ["Side of shoulder", "lateral deltoid", "Lifts your arm out to the side."],
  delt_rear: ["Back of shoulder", "posterior deltoid", "Pulls your arm back behind you."],
  cuff: ["Rotator cuff", "supraspinatus, infraspinatus, teres minor, subscapularis", "Four small muscles that turn the arm and hold the shoulder steady."],
  biceps: ["Biceps", "biceps brachii", "Bends your elbow and turns your palm up."],
  brachialis: ["Deep biceps", "brachialis", "Bends your elbow. It sits under the biceps."],
  triceps: ["Triceps", "triceps brachii", "Straightens your elbow, as when you push up from a chair."],
  forearm_flex: ["Inner forearm", "wrist and finger flexors", "Grips, and bends the wrist forward."],
  forearm_ext: ["Outer forearm", "wrist and finger extensors", "Opens the hand and bends the wrist back."],
  skin_hand: ["Hand", "small hand muscles", "Fine finger and thumb movement."],
  trap_up: ["Upper traps", "upper trapezius", "Lifts your shoulders, as in a shrug."],
  trap_mid: ["Middle traps", "middle trapezius", "Squeezes your shoulder blades together."],
  trap_low: ["Lower traps", "lower trapezius", "Draws your shoulder blades down."],
  rhomboids: ["Between the shoulder blades", "rhomboids", "Pulls the shoulder blades toward the spine. It sits under the traps."],
  lats: ["Lats", "latissimus dorsi", "Pulls your arms down and back, as when you row."],
  teres: ["Below the shoulder blade", "teres major", "Helps the lats pull your arm down and back."],
  serratus: ["Side of ribs", "serratus anterior", "Holds the shoulder blade against the ribs when you reach or push."],
  abs: ["Front of belly", "rectus abdominis", "Curls your trunk forward and helps brace your middle."],
  obliques: ["Side of belly", "obliques", "Twists and side bends your trunk."],
  erectors: ["Back muscles along the spine", "erector spinae", "Keeps you upright and straightens your back."],
  neck_front: ["Front and side of neck", "sternocleidomastoid, scalenes, deep neck flexors", "Turns, tilts and nods your head."],
  neck_back: ["Back of neck", "splenius, semispinalis, suboccipitals, levator scapulae", "Holds your head up and tips it back."],
  glute_max: ["Glutes", "gluteus maximus", "Straightens your hip, as when you stand up or climb stairs."],
  glute_med: ["Side of hip", "gluteus medius and minimus, TFL", "Lifts your leg to the side and keeps your hips level as you walk."],
  hip_rot: ["Deep hip", "piriformis and the other deep hip rotators", "Turns your leg outward. It sits under the glutes."],
  hip_flex: ["Hip flexors", "iliopsoas", "Lifts your knee toward your chest."],
  quads: ["Front of thigh", "quadriceps", "Straightens your knee, as when you stand up from a chair."],
  sartorius: ["Long thigh muscle", "sartorius", "Helps bend and turn the hip and knee, as when you cross your legs."],
  hams: ["Back of thigh", "hamstrings", "Bends your knee and helps straighten your hip."],
  adductors: ["Inner thigh", "hip adductors", "Brings your legs together."],
  calf: ["Calf", "gastrocnemius and Achilles tendon", "Pushes you up onto your toes."],
  soleus: ["Deep calf", "soleus and deep calf muscles", "Pushes the foot down, mostly when your knee is bent."],
  shin: ["Shin", "tibialis anterior and toe extensors", "Lifts the front of your foot so you do not trip."],
  fibularis: ["Outer lower leg", "fibularis longus and brevis", "Steadies the outside of your ankle."],
  skin_foot: ["Foot", "small foot muscles", "Supports the arch and moves the toes."]
};
const CORE = ["abs", "obliques"], BACK = ["trap_up", "trap_mid", "trap_low", "lats", "erectors"], HIPS = ["glute_max", "glute_med", "hip_flex"];
const LEGS = ["quads", "hams", "glute_max", "calf"], SHO = ["delt_front", "delt_side", "delt_rear"];
const ALL = Object.keys(MUSCLES).filter(k => !k.startsWith("skin"));
// first rule that matches a listed term wins. An empty list means "nothing to light up", such as balance.
const RULES = [
  [/nerve pathway|nerves? from|sciatic nerve|nervous system|circulation|heart|balance|coordination|posture$|breath$|mood|calm|scalp|^face$|jaw|chewing|mouth|position sense|awareness|zero impact|maximal effort|diaphragm|pelvic floor|first rib|thoracic (rotation|extension)|joint all|knee bending|range$|arms\. about/, []],
  [/whole body|whole chain/, ALL], [/lower body/, [...LEGS, "glute_med", "adductors"]], [/trunk and arms/, [...CORE, "erectors", "biceps", "triceps"]],
  [/scapular depression|^lats?$/, ["lats"]], [/scapular tilt|shoulder blade muscles|shoulder girdle/, ["trap_mid", "trap_low", "serratus", "rhomboids"]],
  [/pectoralis major and minor/, ["chest", "chest_deep"]], [/pec minor/, ["chest_deep"]],
  [/upper back and neck|postural muscles/, ["trap_mid", "trap_low", "rhomboids", "neck_back"]],
  [/middle and upper trap/, ["trap_mid", "trap_up"]], [/(mid|middle) and lower trap/, ["trap_mid", "trap_low"]],
  [/upper trap/, ["trap_up"]], [/mid(dle)? trap/, ["trap_mid"]], [/lower trap/, ["trap_low"]], [/^traps?$/, ["trap_up", "trap_mid"]],
  [/rhomboid/, ["rhomboids"]], [/between the shoulder/, ["rhomboids", "trap_mid"]],
  [/upper back|mid.?back/, ["trap_mid", "trap_low", "rhomboids"]],
  [/levator|suboccip|back of the neck/, ["neck_back"]], [/scalene|sternocleido|deep neck|front neck|front of neck/, ["neck_front"]], [/neck/, ["neck_front", "neck_back"]],
  [/subscap|supraspin|infraspin|teres minor|rotator cuff|external rotators|internal rotators/, ["cuff"]],
  [/serratus/, ["serratus"]],
  [/front (of )?(the )?shoulder/, ["delt_front"]], [/side shoulder/, ["delt_side"]], [/posterior capsule|posterior shoulder|back of the shoulder/, ["delt_rear", "cuff"]], [/rear (delt|shoulder)|posterior delt/, ["delt_rear"]],
  [/shoulder (joint|capsule|stab)/, [...SHO, "cuff"]], [/shoulder|deltoid/, SHO],
  [/chest|pector/, ["chest"]], [/brachialis/, ["brachialis"]], [/biceps/, ["biceps"]], [/triceps/, ["triceps"]],
  [/wrist flexors and extensors|ecu and fcu|wrist and finger|forearm rotators|^forearms?$|hand and forearm|elbow joint|^wrists?$/, ["forearm_flex", "forearm_ext"]],
  [/wrist flexor|finger flexor|forearm flexor/, ["forearm_flex"]], [/palm/, ["skin_hand"]], [/wrist extensor|finger extensor|forearm extensor|outer elbow/, ["forearm_ext"]],
  [/^grip$/, ["forearm_flex", "skin_hand"]], [/hand|thumb|finger/, ["skin_hand"]], [/^arms$/, ["biceps", "triceps"]],
  [/abs and obliques/, CORE], [/side of the trunk/, ["obliques"]], [/ql|beside the low back/, []],
  [/lower back and belly|trunk|entire core/, [...CORE, "erectors"]],
  [/low(er)? back|lumbar|spinal|back extensor|spine/, ["erectors"]],
  [/side (body|abdom|core|of the trunk)|oblique|rotation core/, ["obliques"]], [/abs and obliques|core|deep (abdom|belly)/, CORE], [/abs$|abdom|belly/, ["abs"]],
  [/back of the (thigh|knee)|hamstring/, ["hams"]], [/quad|front of (the )?thigh|knee control/, ["quads"]],
  [/piriformis|deep hip rot|hip rotator|entire hip/, ["hip_rot", "glute_med"]],
  [/glute.*med|outer (hip|glute)|side (hip|of hip)|abductor|tfl|hip stab|hip control|leg inward|outer thigh/, ["glute_med"]],
  [/hip flexor/, ["hip_flex"]], [/adductor|inner thigh|groin/, ["adductors"]], [/glute|buttock/, ["glute_max"]], [/^hips?$/, HIPS],
  [/^thighs$/, ["quads", "hams"]], [/^legs$/, LEGS],
  [/soleus/, ["soleus"]], [/gastroc/, ["calf"]], [/calf|calves|achilles/, ["calf", "soleus"]], [/shin|tibialis|dorsiflex/, ["shin"]],
  [/inner and outer ankle|ankle stab/, ["fibularis", "soleus"]], [/ankle/, ["shin", "calf", "fibularis"]], [/foot|toe|sole/, ["skin_foot"]],
  [/^(entire )?back( muscles)?$/, BACK]
];
function listedTerms(text) {
  // split on commas, but keep the words inside brackets with their term
  return String(text || "").split(/,(?![^(]*\))/).map(t => t.trim()).filter(Boolean);
}
function musclesFor(text) {
  const out = [];
  listedTerms(text).forEach(t => { const r = RULES.find(r => r[0].test(t.toLowerCase())); if (r) r[1].forEach(k => out.includes(k) || out.push(k)); });
  return out;
}
window.BODY_MUSCLES = MUSCLES;
window.musclesFor = musclesFor;
})();
