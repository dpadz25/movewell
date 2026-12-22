// MoveWell muscles: plain names for the 3D body, and how the wording in each exercise's
// "muscles" line maps onto it. Used by js/body3d.js. The parts match models/body-2.bin.gz.
(function () {
// key: [plain name, anatomical name, what it does]. A few keys are whole groups, see GROUPS below.
const MUSCLES = {
  chest: ["Chest", "pectoralis major", "Pushes things away and brings your arms across your body."],
  chest_deep: ["Deep chest", "pectoralis minor", "Pulls the shoulder blade forward and down. It sits under the main chest muscle."],
  delt_front: ["Front of shoulder", "anterior deltoid", "Lifts your arm out in front of you."],
  delt_side: ["Side of shoulder", "lateral deltoid", "Lifts your arm out to the side."],
  delt_rear: ["Back of shoulder", "posterior deltoid", "Pulls your arm back behind you."],
  cuff: ["Rotator cuff", "supraspinatus, infraspinatus, teres minor, subscapularis", "Four small muscles that turn the arm and hold the shoulder steady."],
  supraspin: ["Top of shoulder blade", "supraspinatus, rotator cuff", "Sits above the ridge of the shoulder blade. Helps start lifting your arm."],
  infraspin: ["Back of shoulder blade", "infraspinatus and teres minor, rotator cuff", "Covers the back of the shoulder blade. Turns your arm outward."],
  subscap: ["Under the shoulder blade", "subscapularis, rotator cuff", "Lies between the shoulder blade and the ribs. Turns your arm inward."],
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
  obliques: ["Side of waist", "obliques", "Twists and side bends your trunk."],
  erectors: ["Back muscles along the spine", "erector spinae", "Keeps you upright and straightens your back."],
  ql: ["Deep side of low back", "quadratus lumborum, or QL", "Runs from the top of the hip bone up to the lowest rib. Side bends you and steadies your low back."],
  neck_sides: ["Front and side of neck", "sternocleidomastoid, scalenes, deep neck flexors", "Turns, tilts and nods your head."],
  scm: ["Front side of neck", "sternocleidomastoid, or SCM", "The rope-like muscle from behind your ear to your collarbone. Turns and tilts your head."],
  scalenes: ["Deep side of neck", "scalenes", "Three small muscles from the side of the neck to the top ribs. Tilt your neck and help you breathe in."],
  neck_front: ["Deep front of neck", "longus colli and longus capitis", "Lies right against the neck bones. Nods your chin."],
  neck_rear: ["Back of neck", "splenius, semispinalis, suboccipitals, levator scapulae", "Holds your head up and tips it back."],
  neck_back: ["Back of neck", "splenius and semispinalis", "Holds your head up and tips it back."],
  subocc: ["Base of skull", "suboccipitals", "Tiny muscles just under the back of the skull. Make small nods and turns."],
  lev_scap: ["Neck to shoulder blade", "levator scapulae", "Runs from the side of the neck down to the top corner of the shoulder blade. Lifts the shoulder blade."],
  glute_max: ["Glutes", "gluteus maximus", "Straightens your hip, as when you stand up or climb stairs."],
  hip_side: ["Side of hip", "gluteus medius and minimus, TFL", "Lifts your leg to the side and keeps your hips level as you walk."],
  glute_med: ["Side of hip", "gluteus medius", "Lifts your leg to the side and keeps your hips level as you walk."],
  glute_min: ["Deep side of hip", "gluteus minimus", "Sits under gluteus medius and helps it."],
  tfl: ["Front pocket of hip", "tensor fasciae latae, or TFL", "Where a front trouser pocket sits. Helps lift your leg forward and out."],
  hip_deep: ["Deep hip", "piriformis and the other deep hip rotators", "Turns your leg outward. It sits under the glutes."],
  piriformis: ["Deep buttock", "piriformis", "Runs from the tailbone to the hip, under the glutes. Turns your leg outward."],
  hip_rot: ["Lower deep hip", "obturators, gemelli, quadratus femoris", "Small muscles below the piriformis. Turn your leg outward."],
  hip_flex: ["Hip flexors", "iliopsoas", "Lifts your knee toward your chest."],
  quads: ["Front of thigh", "quadriceps", "Straightens your knee, as when you stand up from a chair."],
  sartorius: ["Long thigh muscle", "sartorius", "Helps bend and turn the hip and knee, as when you cross your legs."],
  hams: ["Back of thigh", "hamstrings", "Bends your knee and helps straighten your hip."],
  thigh_inner: ["Inner thigh", "hip adductors", "Brings your legs together."],
  adductors: ["Inner thigh", "adductors and pectineus", "Brings your legs together."],
  gracilis: ["Innermost thigh", "gracilis", "A thin strap from the groin to the inner knee. Helps bring your legs together."],
  itb: ["Outer thigh band", "iliotibial band, or IT band", "A tough strap down the outside of the thigh. It is not a muscle."],
  calf: ["Calf", "gastrocnemius and Achilles tendon", "Pushes you up onto your toes."],
  calf_deep: ["Deep calf", "soleus and deep calf muscles", "Pushes the foot down, mostly when your knee is bent."],
  soleus: ["Deep calf", "soleus", "Sits under the calf. Pushes the foot down, mostly when your knee is bent."],
  tib_post: ["Deepest calf", "tibialis posterior", "Lies between the two shin bones. Supports the arch of your foot."],
  popliteus: ["Deep behind the knee", "popliteus", "A small muscle that unlocks the knee from straight."],
  shin: ["Shin", "tibialis anterior and toe extensors", "Lifts the front of your foot so you do not trip."],
  fibularis: ["Outer lower leg", "fibularis longus and brevis", "Steadies the outside of your ankle."],
  skin_foot: ["Foot", "small foot muscles", "Supports the arch and moves the toes."]
};
// some exercises name a whole group, such as "rotator cuff". The body lights up every part of it.
const GROUPS = {
  cuff: ["supraspin", "infraspin", "subscap"], neck_sides: ["scm", "scalenes", "neck_front"], neck_rear: ["neck_back", "subocc", "lev_scap"],
  hip_side: ["glute_med", "glute_min", "tfl"], hip_deep: ["piriformis", "hip_rot"], thigh_inner: ["adductors", "gracilis"], calf_deep: ["soleus", "tib_post", "popliteus"]
};
const IN_GROUP = new Set(Object.values(GROUPS).flat());
const CORE = ["abs", "obliques"], BACK = ["trap_up", "trap_mid", "trap_low", "lats", "erectors"], HIPS = ["glute_max", "hip_side", "hip_flex"];
const LEGS = ["quads", "hams", "glute_max", "calf"], SHO = ["delt_front", "delt_side", "delt_rear"];
const ALL = Object.keys(MUSCLES).filter(k => !k.startsWith("skin") && k !== "itb" && k !== "ql" && !IN_GROUP.has(k));
// first rule that matches a listed term wins. An empty list means "nothing to light up", such as balance.
const RULES = [
  [/nerve pathway|nerves? from|sciatic nerve|nervous system|circulation|heart|balance|coordination|posture$|breath$|mood|calm|scalp|^face$|jaw|chewing|mouth|position sense|awareness|zero impact|maximal effort|diaphragm|pelvic floor|first rib|thoracic (rotation|extension)|joint all|knee bending|range$|arms\. about/, []],
  [/whole body|whole chain/, ALL], [/lower body/, [...LEGS, "hip_side", "thigh_inner"]], [/trunk and arms/, [...CORE, "erectors", "biceps", "triceps"]],
  [/scapular depression|^lats?$/, ["lats"]], [/scapular tilt|shoulder blade muscles|shoulder girdle/, ["trap_mid", "trap_low", "serratus", "rhomboids"]],
  [/pectoralis major and minor/, ["chest", "chest_deep"]], [/pec minor/, ["chest_deep"]],
  [/upper back and neck|postural muscles/, ["trap_mid", "trap_low", "rhomboids", "neck_rear"]],
  [/middle and upper trap/, ["trap_mid", "trap_up"]], [/(mid|middle) and lower trap/, ["trap_mid", "trap_low"]],
  [/upper trap/, ["trap_up"]], [/mid(dle)? trap/, ["trap_mid"]], [/lower trap/, ["trap_low"]], [/^traps?$/, ["trap_up", "trap_mid"]],
  [/rhomboid/, ["rhomboids"]], [/between the shoulder/, ["rhomboids", "trap_mid"]],
  [/upper back|mid.?back/, ["trap_mid", "trap_low", "rhomboids"]],
  [/levator/, ["lev_scap"]], [/suboccip/, ["subocc"]], [/back of the neck/, ["neck_rear"]],
  [/scalene/, ["scalenes"]], [/sternocleido/, ["scm"]], [/deep neck|deep front neck/, ["neck_front"]], [/front neck|front of neck/, ["neck_sides"]], [/neck/, ["neck_sides", "neck_rear"]],
  [/posterior capsule/, ["delt_rear", "infraspin"]], [/subscap|internal rotators/, ["subscap"]], [/supraspin/, ["supraspin"]], [/infraspin|teres minor|external rotators/, ["infraspin"]], [/rotator cuff/, ["cuff"]],
  [/serratus/, ["serratus"]],
  [/front (of )?(the )?shoulder/, ["delt_front"]], [/side shoulder/, ["delt_side"]], [/posterior shoulder|back of the shoulder/, ["delt_rear", "cuff"]], [/rear (delt|shoulder)|posterior delt/, ["delt_rear"]],
  [/shoulder (joint|capsule|stab)/, [...SHO, "cuff"]], [/shoulder|deltoid/, SHO],
  [/chest|pector/, ["chest"]], [/brachialis/, ["brachialis"]], [/biceps/, ["biceps"]], [/triceps/, ["triceps"]],
  [/wrist flexors and extensors|ecu and fcu|wrist and finger|forearm rotators|^forearms?$|hand and forearm|elbow joint|^wrists?$/, ["forearm_flex", "forearm_ext"]],
  [/wrist flexor|finger flexor|forearm flexor/, ["forearm_flex"]], [/palm/, ["skin_hand"]], [/wrist extensor|finger extensor|forearm extensor|outer elbow/, ["forearm_ext"]],
  [/^grip$/, ["forearm_flex", "skin_hand"]], [/hand|thumb|finger/, ["skin_hand"]], [/^arms$/, ["biceps", "triceps"]],
  [/abs and obliques/, CORE], [/side of the trunk/, ["obliques"]], [/ql|quadratus lumb|beside the low back/, ["ql"]],
  [/lower back and belly|trunk|entire core/, [...CORE, "erectors"]],
  [/low(er)? back|lumbar|spinal|back extensor|spine/, ["erectors"]],
  [/side (body|abdom|core|of the trunk)|oblique|rotation core/, ["obliques"]], [/abs and obliques|core|deep (abdom|belly)/, CORE], [/abs$|abdom|belly/, ["abs"]],
  [/back of the (thigh|knee)|hamstring/, ["hams"]], [/quad|front of (the )?thigh|knee control/, ["quads"]],
  [/piriformis/, ["piriformis"]], [/deep hip rot|hip rotator|entire hip/, ["hip_deep", "hip_side"]], [/gluteus medius/, ["glute_med"]],
  [/glute.*med|outer (hip|glute)|side (hip|of hip)|abductor|tfl|hip stab|hip control|leg inward|outer thigh/, ["hip_side"]],
  [/hip flexor/, ["hip_flex"]], [/adductor|inner thigh|groin/, ["thigh_inner"]], [/glute|buttock/, ["glute_max"]], [/^hips?$/, HIPS],
  [/^thighs$/, ["quads", "hams"]], [/^legs$/, LEGS],
  [/soleus/, ["soleus"]], [/gastroc/, ["calf"]], [/calf|calves|achilles/, ["calf", "calf_deep"]], [/shin|tibialis|dorsiflex/, ["shin"]],
  [/inner and outer ankle|ankle stab/, ["fibularis", "tib_post"]], [/ankle/, ["shin", "calf", "fibularis"]], [/foot|toe|sole/, ["skin_foot"]],
  [/^(entire )?back( muscles)?$/, BACK]
];
function listedTerms(text) {
  // split on commas, but keep the words inside brackets with their term
  return String(text || "").split(/,(?![^(]*\))/).map(t => t.trim()).filter(Boolean);
}
const seen = new Map();
function musclesFor(text) {
  if (seen.has(text)) return seen.get(text).slice();
  const out = [];
  listedTerms(text).forEach(t => { const r = RULES.find(r => r[0].test(t.toLowerCase())); if (r) r[1].forEach(k => out.includes(k) || out.push(k)); });
  seen.set(text, out);
  return out.slice();
}
// These stretches are waiting on a physical therapist's answer (.claude/review-2/pt-handover.md), so
// picking a muscle never points at them. People can still find them by browsing.
const WAITING_ON_PT = ["scm-stretch", "scalene-stretch", "first-rib-mobilization"];
// exercises that name this exact muscle, or its whole group. "Neck" alone is too vague to count for
// the small neck muscles, and whole body exercises are left out.
function exercisesForMuscle(key) {
  const vague = { neck_sides: "neck_front", neck_rear: "neck_back" };
  if (key === "popliteus") return []; // it bends the knee, so calf exercises are not about it
  return window.EXERCISES.filter(e => {
    if (e.type === "yoga" || WAITING_ON_PT.includes(e.id)) return false;
    const keys = musclesFor(e.muscles);
    return keys.length <= 20 && keys.some(k => k === key || (vague[k] ? vague[k] === key : (GROUPS[k] || []).includes(key)));
  });
}
window.BODY_MUSCLES = MUSCLES;
window.BODY_GROUPS = GROUPS;
window.exercisesForMuscle = exercisesForMuscle;
window.musclesFor = musclesFor;
})();
