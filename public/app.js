import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  sendPasswordResetEmail, onAuthStateChanged, setPersistence, browserLocalPersistence,
  browserSessionPersistence, inMemoryPersistence, signOut, updateProfile, deleteUser,
  EmailAuthProvider, reauthenticateWithCredential
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";
import {
  getFirestore, doc, setDoc, getDoc, getDocs, collection, deleteDoc,
  serverTimestamp, query, where, writeBatch, orderBy, limit, startAfter,
  collectionGroup, runTransaction, getCountFromServer
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";
import {
  getArchitecturalIdentity, getArchitecturalIdentities, getColourStory, describeColorRelationships,
  analyzePalette, createTimeOfDayPalette, analyzeSpatialHarmony,
  parseHexColor, rgbToHsl, hslToHex,
  availableTimeOfDayPalettes
} from "./design-intelligence.js";
import {
  buildFamilyTreeLayout, familyEquationPlacement, familyGenerationForRole, familyRelationshipForRole, familyRoleGroups
} from "./family-tree-layout.mjs";

const firebaseConfig = {
  apiKey: "AIzaSyA6pnGyG_S5WLz5JNW4hDcgAVto6YtdRWo",
  authDomain: "mawaesu-toknowyou.firebaseapp.com",
  projectId: "mawaesu-toknowyou",
  storageBucket: "mawaesu-toknowyou.appspot.com"
};
const familyTreeCovers=[
  {symbol:"🌳",label:"Family tree"},{symbol:"🌲",label:"Evergreen grove"},
  {symbol:"🌴",label:"Palm retreat"},{symbol:"🌱",label:"Growing together"},
  {symbol:"🍂",label:"Autumn branches"},{symbol:"🌿",label:"Leafy garden"}
];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
let authPersistenceNotice="";
try {
  await setPersistence(auth, browserLocalPersistence);
} catch (localPersistenceError) {
  console.warn("Long-term sign-in storage is unavailable; trying session storage.",localPersistenceError);
  authPersistenceNotice="Your browser blocks long-term sign-in storage. You may need to sign in again in a new browser session.";
  try {
    await setPersistence(auth, browserSessionPersistence);
  } catch (sessionPersistenceError) {
    console.warn("Session sign-in storage is unavailable; keeping sign-in for this tab only.",sessionPersistenceError);
    await setPersistence(auth, inMemoryPersistence);
    authPersistenceNotice="Your browser cannot save sign-in. You may need to sign in again after reloading or closing this tab.";
  }
}
const db = getFirestore(app);

const $ = (id) => document.getElementById(id);
const systemThemePreference=matchMedia("(prefers-color-scheme:dark)");
const incomingParams=new URLSearchParams(location.search);
const isLoginPath=()=>location.pathname.replace(/\/+$/,"")==="/login";
const isPublicLandingPath=()=>["/","/index.html"].includes(location.pathname)
  &&(!location.hash||location.hash==="#home");
const legacyRouteAliases={
  openingPage:"assessment",assessmentPage:"assessment",quizPage:"quiz",
  resultPage:"archetype",archetypePage:"archetype",colorPage:"color-analysis",
  colorAnalysisPage:"color-analysis",roomIntroPage:"room-analysis",
  roomAnalysisPage:"room-analysis",profilePage:"profile"
};
const incomingRoute=legacyRouteAliases[incomingParams.get("view")]
  || (incomingParams.get("route")==="assessment"?"assessment":null);
if(incomingRoute&&!location.hash){
  history.replaceState(null,"",`${location.pathname}#${incomingRoute}`);
}
const routeContent = $("routeContent");
let currentUser = null;
let activeStateUserId = null;
let state = { profile:{}, entries:[], intentions:[], captured:[], goals:[], drafts:[], books:[], rooms:[], archive:[] };
let communityNotes = [];
let communityNotesCursor = null;
let communityNotesHaveMore = true;
let connectionShares = [];
const communityNotesPageSize = 12;
let connectionSearchTimer = null;
let connectionSearchRevision = 0;
let profileOwnNotes = [];
let profileSavedNotes = [];
let profileWritingTab = "Saved";
const profileAvatarSymbols = ["🌿","🌸","🌞","🌙","🌊","🍃","✨","🌼"];
const assessmentQuestions = [
  "When you feel emotionally overwhelmed, you usually:",
  "Your ideal room feels:",
  "When making big decisions, you rely most on:",
  "When conflict arises, you naturally:",
  "What recharges your energy fastest?",
  "When entering a new space, you notice first:",
  "Stress usually makes you:",
  "Your strongest motivation tends to be:",
  "When someone confides in you, you:",
  "Your memories tend to center around:",
  "Your comfort zone is:",
  "When routines break, you:",
  "When feeling misunderstood, you:",
  "Your relationship with time is:",
  "When imagining the future, you think about:",
  "You feel most authentic when:",
  "When facing uncertainty, you:",
  "Your creativity appears as:",
  "What makes a place feel like home?",
  "When emotionally hurt, you:",
  "You feel safest when:",
  "When collaborating, you contribute most by:",
  "When facing failure, you:",
  "Your attention naturally moves toward:",
  "When learning, you prefer:",
  "Your leadership style is:",
  "When overwhelmed, your instinct is to:",
  "Your biggest internal strength is:",
  "When walking into chaos, you:",
  "You interpret silence as:",
  "Your emotional processing is:",
  "Your dreams usually focus on:",
  "When you need inspiration, you:",
  "When solving emotional challenges, you trust:",
  "Your decision speed is usually:",
  "Your personal growth happens through:",
  "When comfort is threatened, you:",
  "Your strongest memory triggers are:",
  "You feel most alive when:",
  "Your stress recovery method is:",
  "When observing others, you notice:",
  "When your environment feels wrong, you:",
  "You feel most balanced when life is:",
  "Your instinct during uncertainty is to:",
  "Your deepest drive is:"
];
const assessmentChoiceScores = [3,0,1,2];
const assessmentAnswerOptions = [
  ["Seek someone to support","Withdraw to process alone","Escape into imagination","Create a structured plan"],
  ["Warm and welcoming","Quiet and minimal","Creative and expressive","Organized and efficient"],
  ["Impact on people","Inner reflection","Creative possibilities","Logical sequencing"],
  ["Try to heal relationships","Take emotional distance","Reframe creatively","Focus on solutions"],
  ["Helping others","Being alone peacefully","Creating or imagining","Achieving a goal"],
  ["People's comfort levels","Atmosphere and silence","Visual inspiration","Layout efficiency"],
  ["Emotionally protective of others","Internally withdrawn","Mentally scattered with ideas","Highly task focused"],
  ["Connection","Peace","Expression","Achievement"],
  ["Offer emotional support","Listen quietly","Help them reinterpret creatively","Suggest practical steps"],
  ["Shared emotional experiences","Moments of stillness","Creative sparks","Personal milestones"],
  ["Emotionally expressive environments","Calm solitary spaces","Dynamic artistic settings","Structured predictable settings"],
  ["Check on others emotionally","Observe and adapt slowly","Experiment with alternatives","Rebuild structure quickly"],
  ["Try to reconnect emotionally","Retreat inward","Express through art or ideas","Clarify logically"],
  ["Centered around relationships","Fluid and reflective","Idea-driven and nonlinear","Schedule oriented"],
  ["Who will be there with you","How peaceful it feels","What you might create","What you might accomplish"],
  ["Caring for someone","Sitting with your thoughts","Expressing ideas freely","Leading or organizing"],
  ["Seek reassurance","Accept ambiguity quietly","Explore possibilities","Build contingency plans"],
  ["Emotional empathy","Reflective interpretation","Artistic imagination","Innovative problem solving"],
  ["Loved ones present","Silence and familiarity","Personal expression","Functional reliability"],
  ["Focus on healing bonds","Internalize feelings","Channel into creativity","Analyze the cause"],
  ["Relationships are stable","You have personal space","You can dream freely","Plans are predictable"],
  ["Supporting group harmony","Observing deeply","Generating ideas","Organizing tasks"],
  ["Seek emotional reassurance","Reflect privately","Reimagine possibilities","Strategize improvement"],
  ["People's emotional needs","Subtle environmental cues","Visual or conceptual novelty","Patterns and systems"],
  ["Discussion and collaboration","Independent contemplation","Creative experimentation","Structured instruction"],
  ["Emotionally supportive","Quietly observant","Visionary and inspiring","Strategic and directive"],
  ["Care for others first","Withdraw and regulate internally","Escape into imagination","Control surroundings"],
  ["Empathy","Self-awareness","Creative thinking","Discipline"],
  ["Support emotional stability","Watch silently first","Find creative angles","Establish order"],
  ["Emotional sensitivity","Comfort","Creative incubation","Information processing"],
  ["Shared outwardly","Deep and internal","Expressive symbolically","Analytical"],
  ["Relationships","Personal reflection","Creative imagery","Goals and tasks"],
  ["Talk to someone meaningful","Seek solitude","Engage with art or ideas","Review plans or data"],
  ["Connection","Self-reflection","Creative reinterpretation","Logical analysis"],
  ["Emotionally paced","Slow and reflective","Spontaneously inspired","Calculated and planned"],
  ["Relationships","Self-understanding","Creative exploration","Goal achievement"],
  ["Strengthen relationships","Seek inner quiet","Create new possibilities","Reorganize control"],
  ["Emotional connections","Sensory stillness","Visual imagination","Achievements"],
  ["Connecting deeply","Understanding yourself","Creating something new","Completing challenges"],
  ["Emotional support","Isolation and reflection","Creative engagement","Action planning"],
  ["Their emotional state","Their energy and presence","Their creative expression","Their efficiency"],
  ["Adjust relational energy","Withdraw inwardly","Redesign creatively","Rearrange structurally"],
  ["Emotionally meaningful","Internally peaceful","Creatively stimulating","Organized and purposeful"],
  ["Strengthen emotional bonds","Wait and observe","Experiment with ideas","Design a solution"],
  ["To nurture connection","To find inner harmony","To create and imagine","To build and accomplish"]
];
const assessmentArchetypes = [
  ["🌫️ The Silent Ache","Core Emotion: Emptiness\nHelpful Emotion: Tenderness\nEmotion Pulling You Back: Despair\nMantra: 'Even a flicker counts.'"],
  ["🌙 The Wounded Dreamer","Core Emotion: Longing\nHelpful Emotion: Imagination\nEmotion Pulling You Back: Resignation\nMantra: 'My longing is a compass.'"],
  ["🫧 The Fragile Survivor","Core Emotion: Fear\nHelpful Emotion: Awareness\nEmotion Pulling You Back: Hopelessness\nMantra: 'I am allowed to feel safe.'"],
  ["🌧️ The Quiet Keeper","Core Emotion: Grief\nHelpful Emotion: Sensitivity\nEmotion Pulling You Back: Isolation\nMantra: 'Grief is love with nowhere to go—so I'll give it a place.'"],
  ["🧭 The Searching Soul","Core Emotion: Confusion\nHelpful Emotion: Curiosity\nEmotion Pulling You Back: Self-doubt\nMantra: 'Test, learn, iterate.'"],
  ["🌪️ The Restless Heart","Core Emotion: Restlessness\nHelpful Emotion: Desire\nEmotion Pulling You Back: Shame\nMantra: 'Desire is data.'"],
  ["🔥 The Hidden Flame","Core Emotion: Anger\nHelpful Emotion: Determination\nEmotion Pulling You Back: Frustration\nMantra: 'My anger guards what matters.'"],
  ["🌿 The Gentle Healer","Core Emotion: Compassion\nHelpful Emotion: Empathy\nEmotion Pulling You Back: Exhaustion\nMantra: 'I am a well, not a pipeline.'"],
  ["🏔️ The Resilient Wanderer","Core Emotion: Perseverance\nHelpful Emotion: Hope\nEmotion Pulling You Back: Weariness\nMantra: 'I can pause without quitting.'"],
  ["🫀 The Shattered Light","Core Emotion: Vulnerability\nHelpful Emotion: Authenticity\nEmotion Pulling You Back: Fear of rejection\nMantra: 'I don't have to earn being real.'"],
  ["🌞 The Quiet Fighter","Core Emotion: Determination\nHelpful Emotion: Courage\nEmotion Pulling You Back: Doubt\nMantra: 'One brave inch at a time.'"],
  ["🌤️ The Gentle Dreamer","Core Emotion: Hope\nHelpful Emotion: Wonder\nEmotion Pulling You Back: Innocence\nMantra: 'Soft heart, strong spine.'"],
  ["🌈 The Radiant Spirit","Core Emotion: Joy\nHelpful Emotion: Gratitude\nEmotion Pulling You Back: Avoidance\nMantra: 'Joy is not a betrayal of pain.'"],
  ["🦁 The Brave Heart","Core Emotion: Courage\nHelpful Emotion: Strength\nEmotion Pulling You Back: Pride\nMantra: 'Strong enough to be helped.'"],
  ["🔥 The Inner Flame","Core Emotion: Passion\nHelpful Emotion: Creativity\nEmotion Pulling You Back: Obsession\nMantra: 'Tend the fire, don't feed the frenzy.'"],
  ["🕯️ The Guiding Light","Core Emotion: Wisdom\nHelpful Emotion: Clarity\nEmotion Pulling You Back: Detachment\nMantra: 'Wisdom lives in a warm body.'"],
  ["🌠 The Boundless Dreamer","Core Emotion: Inspiration\nHelpful Emotion: Vision\nEmotion Pulling You Back: Restlessness\nMantra: 'Focus turns light into laser.'"],
  ["🎙️ The Brave Creator","Core Emotion: Authenticity\nHelpful Emotion: Expression\nEmotion Pulling You Back: Vulnerability hangover\nMantra: 'I am safe to be seen.'"],
  ["❤️‍🔥 The Compassionate Flame","Core Emotion: Love\nHelpful Emotion: Connection\nEmotion Pulling You Back: Over-giving\nMantra: 'My love includes me.'"],
  ["🌟 The Luminous Soul","Core Emotion: Wholeness\nHelpful Emotion: Peace\nEmotion Pulling You Back: Fragility\nMantra: 'Nothing missing. Nothing extra.'"]
];
let quizIndex = 0;
let quizScore = 0;
let quizAnswers = [];

function resetUserSessionState() {
  state={profile:{},entries:[],intentions:[],captured:[],goals:[],drafts:[],books:[],rooms:[],archive:[]};
  communityNotes=[];
  communityNotesCursor=null;
  communityNotesHaveMore=true;
  connectionShares=[];
  profileOwnNotes=[];
  profileSavedNotes=[];
  profileWritingTab="Saved";
  quizIndex=0;
  quizScore=0;
  quizAnswers=[];
}

const affirmations = [
  ["I can learn to meet uncertainty with curiosity rather than judgment.","Courage"],
  ["My worth is not measured by how much I complete today.","Self-worth"],
  ["I may change my mind as I learn more.","Growth"],
  ["Rest is a useful part of my pace, not a failure.","Rest"],
  ["I can hold grief and gratitude without choosing one over the other.","Emotional awareness"],
  ["Small, honest efforts still matter.","Patience"],
  ["I am allowed to take up space and make it my own.","Confidence"],
  ["I can ask for support while remaining responsible for my choices.","Relationships"]
];
const reflections = [
  "What did you notice about yourself today?",
  "What challenged your perspective recently?",
  "What would you like to understand better?",
  "What experience would you like to remember?",
  "What is one thing you appreciated about your environment?",
  "What would you approach differently tomorrow?"
];
const discoveries = [
  {title:"The default mode network",category:"Psychology",text:"Periods of wakeful rest can involve internally focused thought, including memory and future planning. These experiences are varied and are not a single measure of creativity or health.",source:"National Institute of Neurological Disorders and Stroke",sourceUrl:"https://www.ninds.nih.gov/"},
  {title:"A room as a sequence",category:"Architecture",text:"Good spatial design considers how people enter, pause, move, work, and rest. Circulation is as meaningful as the objects placed within a room.",source:"Royal Institute of British Architects",sourceUrl:"https://www.architecture.com/"},
  {title:"The history of common gardens",category:"History",text:"Shared gardens have served as practical sources of food and as places of exchange, care, learning, and contested land use across many societies.",source:"Smithsonian Gardens",sourceUrl:"https://gardens.si.edu/"}
];

function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth()+1).padStart(2,"0");
  const d = String(date.getDate()).padStart(2,"0");
  return `${y}-${m}-${d}`;
}
function previousLocalDateKey(dateKey) {
  const date=new Date(`${dateKey}T12:00:00`);
  if(Number.isNaN(date.getTime()))return null;
  date.setDate(date.getDate()-1);
  return localDateKey(date);
}
function nextWritingStreak(profile,today=localDateKey()) {
  const rawCount=Number(profile.writingStreakCount);
  const previousCount=Number.isInteger(rawCount)&&rawCount>0?rawCount:0;
  if(profile.writingActivityDate===today)return Math.max(previousCount,1);
  return profile.writingActivityDate===previousLocalDateKey(today)?previousCount+1:1;
}
function currentWritingStreak(profile,today=localDateKey()) {
  const rawCount=Number(profile.writingStreakCount);
  const count=Number.isInteger(rawCount)&&rawCount>0?rawCount:0;
  return profile.writingActivityDate===today||profile.writingActivityDate===previousLocalDateKey(today)?count:0;
}
function dailyIndex(list, seed = localDateKey()) {
  let hash = 0;
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash % list.length;
}
function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" }[char]));
}
function privateLocalStorageKey(key) {
  if(!currentUser?.uid)throw new Error("Sign in to access saved assessment data.");
  return `mawaesu:${currentUser.uid}:${key}`;
}
function storePrivateLocalData(key,value) {
  try{
    localStorage.setItem(privateLocalStorageKey(key),value);
    return true;
  }catch(error){
    toast("Could not save local assessment data: "+error.message);
    return false;
  }
}
function readPrivateLocalData(key) {
  try{return localStorage.getItem(privateLocalStorageKey(key));}
  catch(error){toast("Could not read local assessment data: "+error.message);return null;}
}
function removePrivateLocalData(key) {
  try{localStorage.removeItem(privateLocalStorageKey(key));}
  catch(error){toast("Could not clear local assessment data: "+error.message);}
}
function clearPrivateLocalStorage(userId) {
  try{
    const prefix=`mawaesu:${userId}:`;
    for(let index=localStorage.length-1;index>=0;index--){
      const key=localStorage.key(index);
      if(key?.startsWith(prefix))localStorage.removeItem(key);
    }
  }catch(error){
    toast("The account will be deleted, but local assessment data could not be cleared: "+error.message);
    console.error("Could not clear account-scoped browser data.",error);
  }
}
function toast(message) {
  const el = $("toast"); el.textContent = message; el.classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove("show"), 2800);
}
function hasSavedContent(value) {
  if(typeof value==="string")return Boolean(value.trim());
  if(Array.isArray(value))return value.some(hasSavedContent);
  if(value&&typeof value==="object"){
    return Object.entries(value).some(([key,child])=>
      !["id","createdAt","updatedAt","date","completed"].includes(key)&&hasSavedContent(child)
    );
  }
  return false;
}
function pathFor(type, id) { return doc(db, "users", currentUser.uid, type, id); }
async function saveDocument(type, id, data) {
  if (!currentUser) throw new Error("Sign in to save changes.");
  const userId=currentUser.uid;
  try {
    const target = type === "profile"
      ? doc(db, "users", userId)
      : doc(db, "users", userId, type, id);
    await setDoc(target, { ...data, updatedAt: serverTimestamp() }, { merge:true });
  }
  catch (error) { toast("Could not save: " + error.message); throw error; }
  if(hasSavedContent(data)){
    try { await recordDailyWritingActivity(userId); }
    catch(error) {
      console.error("Your content was saved, but the daily writing streak could not be updated.",error);
      toast("Saved, but the daily streak could not be updated: "+error.message);
    }
  }
}
async function recordDailyWritingActivity(userId=currentUser?.uid) {
  if(!userId)throw new Error("Sign in to update your daily streak.");
  const today=localDateKey();
  if(state.profile.writingActivityDate===today)return;
  const profileRef=doc(db,"users",userId);
  let writingStreakCount=1;
  await runTransaction(db,async transaction=>{
    const snapshot=await transaction.get(profileRef);
    const profile=snapshot.exists()?snapshot.data():{};
    writingStreakCount=nextWritingStreak(profile,today);
    transaction.set(profileRef,{
      writingActivityDate:today,
      writingStreakCount,
      updatedAt:serverTimestamp()
    },{merge:true});
  });
  if(currentUser?.uid!==userId||activeStateUserId!==userId)return;
  state.profile={...state.profile,writingActivityDate:today,writingStreakCount};
  updateWritingStreakDisplay();
}
function updateWritingStreakDisplay() {
  const display=$("dailyWritingStreak");
  if(!display)return;
  const streak=currentWritingStreak(state.profile);
  display.textContent=`${streak} day${streak===1?"":"s"} streak`;
}
async function deleteDocument(type, id) {
  if (!currentUser) throw new Error("Sign in to delete saved items.");
  await deleteDoc(pathFor(type,id));
}
function upsertArchiveItem(item) {
  const index=state.archive.findIndex(saved=>saved.id===item.id);
  if(index<0)state.archive.unshift(item);
  else state.archive[index]=item;
}
async function loadCollection(type,userId=currentUser?.uid) {
  if (!currentUser||!userId) throw new Error("Sign in to load saved items.");
  const snapshot = await getDocs(collection(db, "users", userId, type));
  return snapshot.docs.map(item => ({ id:item.id, ...item.data() }));
}
async function loadState(userId=currentUser?.uid) {
  if(!currentUser||!userId)throw new Error("Sign in to restore your saved space.");
  const [profile, entries, intentions, captured, goals, drafts, books, rooms, archive] = await Promise.all([
    getDoc(doc(db,"users",userId)).then(s => s.exists()?s.data():{}),
    loadCollection("entries",userId), loadCollection("intentions",userId), loadCollection("captures",userId),
    loadCollection("goals",userId), loadCollection("drafts",userId), loadCollection("books",userId),
    loadCollection("rooms",userId), loadCollection("archive",userId)
  ]);
  if(currentUser?.uid!==userId)return;
  state = { profile, entries, intentions, captured, goals, drafts, books, rooms, archive };
  applyProfilePreferences();
}
function usernameChangeTimestamps(profile) {
  const cutoff=Date.now()-30*24*60*60*1000;
  return [profile.usernameChangePreviousAt,profile.usernameChangeLastAt]
    .map(value=>typeof value?.toMillis==="function"?value.toMillis():value instanceof Date?value.getTime():NaN)
    .filter(value=>Number.isFinite(value)&&value>cutoff)
    .sort((a,b)=>a-b);
}
function usernameChangesRemaining(profile) {
  return Math.max(0,2-usernameChangeTimestamps(profile).length);
}
function applyProfilePreferences() {
  const legacyProfile = state.profile.profileState || {};
  state.profile.publicHandle ||= state.profile.username || legacyProfile.username || "";
  state.profile.bio ||= legacyProfile.bio || "";
  state.profile.avatarUrl ||= legacyProfile.avatar || "";
  state.profile.publicBio ??= "";
  const theme = state.profile.theme || "dark";
  const dark = theme === "dark" || (theme === "system" && systemThemePreference.matches);
  document.body.classList.toggle("dark", dark);
  document.body.classList.toggle("light", !dark);
  document.body.classList.toggle("large-text", !!state.profile.largeText);
  document.body.classList.toggle("high-contrast", !!state.profile.highContrast);
  document.body.classList.toggle("reduce-motion", !!state.profile.reduceMotion);
  document.documentElement.classList.toggle("reduce-motion", !!state.profile.reduceMotion);
  const name = state.profile.displayName || currentUser?.displayName || currentUser?.email?.split("@")[0] || "Friend";
  $("accountName").textContent = name;
  $("avatarInitial").textContent = name[0]?.toUpperCase() || "M";
  const profileName = $("profileDisplayName");
  if(profileName)profileName.value=name;
  const usernameInput = $("profileUsername");
  if(usernameInput){
    usernameInput.value=state.profile.publicHandle;
    const remaining=usernameChangesRemaining(state.profile);
    $("profileUsernameNote").textContent=state.profile.publicHandle
      ? `You can change your username up to twice in any 30-day period. ${remaining} change${remaining===1?"":"s"} currently available.`
      : "Choose a unique handle. After your first choice, you can change it up to twice in any 30-day period.";
  }
  const privateBio=$("profileBio");
  if(privateBio)privateBio.value=state.profile.bio||"";
  const publicBio=$("profilePublicBio");
  if(publicBio)publicBio.value=state.profile.publicBio||"";
  const themeInput=$("profileTheme");
  if(themeInput)themeInput.value=theme;
  const largeText=$("profileLargeText");
  if(largeText)largeText.checked=!!state.profile.largeText;
  const highContrast=$("profileHighContrast");
  if(highContrast)highContrast.checked=!!state.profile.highContrast;
  const reduceMotion=$("profileReduceMotion");
  if(reduceMotion)reduceMotion.checked=!!state.profile.reduceMotion;
  renderProfileAvatar();
}
systemThemePreference.addEventListener("change",()=>{
  if(state.profile.theme==="system")applyProfilePreferences();
});

function authMode(mode) {
  ["login","signup","forgot"].forEach(name => $(name+"Form").hidden = name !== mode);
  ["loginError","signupError","forgotError"].forEach(id => $(id).textContent = "");
}
document.querySelectorAll("[data-auth]").forEach(button => button.addEventListener("click",()=>authMode(button.dataset.auth)));

function friendlyAuthError(error) {
  const code = error.code || "";
  if (code.includes("invalid-credential")) return "The email or password was not recognised.";
  if (code.includes("email-already-in-use")) return "An account already exists with this email.";
  if (code.includes("weak-password")) return "Choose a stronger password.";
  if (code.includes("invalid-email")) return "Enter a valid email address.";
  if (code.includes("network")) return "Check your connection and try again.";
  return error.message || "Unable to complete that request.";
}
document.querySelectorAll(".auth-form").forEach(form=>{
  form.addEventListener("keydown",event=>{
    if(event.key!=="Enter"||!(event.target instanceof HTMLInputElement))return;
    event.preventDefault();
    form.querySelector(".primary-button")?.click();
  });
  form.addEventListener("submit",event=>event.preventDefault());
});
$("loginBtn").addEventListener("click", async event => {
  event.preventDefault();
  const emailInput=$("loginEmail"),passwordInput=$("loginPassword");
  if(!emailInput.checkValidity()){emailInput.reportValidity();return;}
  if(!emailInput.value.trim()||!passwordInput.value){$("loginError").textContent="Complete both fields.";return;}
  const email = emailInput.value.trim(), password = passwordInput.value;
  $("loginBtn").disabled = true; $("loginError").textContent = "";
  try { await signInWithEmailAndPassword(auth,email,password); }
  catch(error){ $("loginError").textContent = friendlyAuthError(error); }
  finally { $("loginBtn").disabled = false; }
});
$("signupBtn").addEventListener("click", async event => {
  event.preventDefault();
  const nameInput=$("signupName"),emailInput=$("signupEmail"),passwordInput=$("signupPassword");
  if(!emailInput.checkValidity()){emailInput.reportValidity();return;}
  const name = nameInput.value.trim(), email = emailInput.value.trim(), password = passwordInput.value;
  $("signupError").textContent = "";
  if (!name || !email || !password) { $("signupError").textContent="Complete all fields."; return; }
  if (password.length < 8 || !/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/\d/.test(password) || !/[^A-Za-z0-9]/.test(password)) {
    $("signupError").textContent="Use at least 8 characters, including upper- and lowercase letters, a number, and a symbol.";
    return;
  }
  $("signupBtn").disabled=true;
  try {
    const credential = await createUserWithEmailAndPassword(auth,email,password);
    await updateProfile(credential.user,{displayName:name});
    await setDoc(doc(db,"users",credential.user.uid),{displayName:name,email,createdAt:serverTimestamp(),onboardingComplete:false},{merge:true});
  } catch(error){ $("signupError").textContent=friendlyAuthError(error); }
  finally { $("signupBtn").disabled=false; }
});
$("resetBtn").addEventListener("click", async event => {
  event.preventDefault();
  const email=$("forgotEmail").value.trim(); $("forgotError").textContent="";
  if(!$("forgotEmail").checkValidity()){$("forgotEmail").reportValidity();return;}
  if(!email){$("forgotError").textContent="Enter your email.";return;}
  try { await sendPasswordResetEmail(auth,email); $("forgotError").textContent="If that account exists, a reset email has been sent."; }
  catch(error){ $("forgotError").textContent=friendlyAuthError(error); }
});

async function signOutUser() {
  try{
    await signOut(auth);
    if ($("moreDialog").open) $("moreDialog").close();
  }catch(error){
    toast("Could not sign out: "+error.message);
  }
}

async function deleteCommunityNoteChildren(noteId) {
  for (const name of ["comments","likes","votes"]) {
    const snapshot = await getDocs(collection(db, "publicNotes", noteId, name));
    await deleteRefsInBatches(snapshot.docs.map(item => item.ref));
  }
}

function navigate() {
  const requestedRoute = location.hash.replace(/^#/,"") || "home";
  const routeName=requestedRoute.split("?")[0];
  const route = routeName === "discovered-me" ? "profile" : routeName;
  if(routeName!==route)history.replaceState(null,"","#profile");
  const activeNavigationRoute=route==="family-trees"?"connections":route;
  document.body.classList.toggle("profile-view",route==="profile");
  document.body.dataset.route=route;
  document.querySelectorAll("[data-route]").forEach(link => link.classList.toggle("active",link.dataset.route===activeNavigationRoute));
  const renderer = renderers[route] || renderHome;
  renderer();
  $("mainContent").focus({preventScroll:true});
  window.scrollTo({top:0,behavior:"smooth"});
}
window.addEventListener("hashchange",navigate);

function pageHeading(eyebrow,title,description) {
  return `<header class="section-heading"><div><p class="eyebrow">${eyebrow}</p><h1>${title}</h1></div>${description?`<p>${description}</p>`:""}</header>`;
}

function renderHome() {
  const today=localDateKey();
  const writingStreak=currentWritingStreak(state.profile,today);
  const date = new Intl.DateTimeFormat("en",{weekday:"long",month:"long",day:"numeric"}).format(new Date());
  const [affirmation,category] = affirmations[dailyIndex(affirmations)];
  const reflection = reflections[dailyIndex(reflections)];
  const discovery = discoveries[dailyIndex(discoveries)];
  const name = state.profile.displayName || currentUser?.displayName || currentUser?.email?.split("@")[0] || "Friend";
  const openIntentions = state.intentions.filter(item=>(item.date||today)===today&&!item.completed);
  routeContent.innerHTML = `
    <div class="date-line">${escapeHtml(date)}</div>
    ${pageHeading("Daily companion",`Good ${new Date().getHours()<12?"morning":new Date().getHours()<18?"afternoon":"evening"}, ${escapeHtml(name.split(" ")[0])}.`,"")}
    <aside class="daily-streak" aria-label="Daily writing streak"><strong id="dailyWritingStreak">${writingStreak} day${writingStreak===1?"":"s"} streak</strong><small>saving a little writing or something you made counts</small></aside>
    <section class="hero-grid">
      <article class="affirmation-card">
        <div><p class="eyebrow">${category} · Today</p><blockquote>“${escapeHtml(affirmation)}”</blockquote></div>
        <div class="card-actions"><button data-action="save-affirmation">♡ Save</button><button data-action="copy-affirmation">Copy</button><button data-action="share-affirmation">Share</button></div>
      </article>
      <article class="panel intentions-panel"><h2>Plan a day</h2><label for="intentionDate">Choose a date</label><input id="intentionDate" type="date" value="${today}"><div id="intentionsList"></div>
        <div class="quick-capture"><input id="intentionInput" type="text" placeholder="Add an intention" maxlength="120" /><button id="addIntentionBtn" class="secondary-button">Add</button></div>
        <section class="incomplete-intentions" aria-labelledby="incompleteIntentionsTitle"><h3 id="incompleteIntentionsTitle">Incomplete intentions</h3><div id="incompleteIntentionsList" class="incomplete-intention-list"></div></section>
      </article>
    </section>
    <section class="dashboard-grid">
      <article class="panel tile"><p class="eyebrow">Daily reflection</p><h3>${escapeHtml(reflection)}</h3><textarea id="reflectionInput" placeholder="A private response...">${escapeHtml(state.profile["reflection_"+localDateKey()]||"")}</textarea></article>
      <article class="panel tile"><p class="eyebrow">Today’s discovery</p><h3>${discovery.title}</h3><p>${discovery.text}</p><a class="tile-link" href="${discovery.sourceUrl}" target="_blank" rel="noopener">Source: ${discovery.source} ↗</a></article>
      <article class="panel tile"><p class="eyebrow">Quick capture</p><div class="quick-capture"><textarea id="quickCaptureInput" placeholder="Save an idea before it drifts away"></textarea><button id="quickCaptureBtn" class="primary-button">Save</button></div></article>
    </section>
    <section class="dashboard-grid">
      <article class="panel tile"><p class="eyebrow">Your week</p><h3 id="openIntentionsSummary">${openIntentions.length} open intention${openIntentions.length===1?"":"s"} today</h3><p>${state.entries.filter(entry=>!["mood-checkin","habit-checkin"].includes(entry.kind)).length} journal entries · ${state.goals.filter(g=>g.completed).length} goals completed</p></article>
      <article class="panel tile"><p class="eyebrow">Recently saved</p><h3>${state.archive.length?escapeHtml(state.archive[0].title||"Saved item"): "A fresh archive"}</h3><button class="tile-link" data-route-action="archive">Open My Archive →</button></article>
      <article class="panel tile"><p class="eyebrow">Continue</p><h3>${state.drafts.length?"Return to a draft":"Start creating"}</h3><button class="tile-link" data-route-action="create">Open Create →</button></article>
    </section>
    <section class="panel community-feed" aria-labelledby="communityNotesTitle">
      <p class="eyebrow">A shared space</p><h2 id="communityNotesTitle">Public notes</h2>
      <p>Share a note or a poll with the signed-in Mawaysu community. Do not include private or sensitive information.</p>
      <form id="communityNoteForm" class="community-composer">
        <label for="communityNoteTitle">Title <span class="field-note">(optional)</span></label>
        <input id="communityNoteTitle" type="text" maxlength="120" placeholder="Give your note a title">
        <label for="communityNoteBody">Your note</label>
        <textarea id="communityNoteBody" maxlength="1000" placeholder="Share a thought, question, or discovery..."></textarea>
        <details id="communityPollDetails" class="poll-composer">
          <summary>Add a poll</summary>
          <label for="communityPollQuestion">Poll question</label>
          <input id="communityPollQuestion" type="text" maxlength="180" placeholder="What would you like to ask?">
          <div id="communityPollOptions" class="poll-option-inputs">
            <label>Choice 1<input type="text" maxlength="100" data-poll-option placeholder="First choice"></label>
            <label>Choice 2<input type="text" maxlength="100" data-poll-option placeholder="Second choice"></label>
          </div>
          <button id="addPollOptionBtn" class="text-button" type="button">Add another choice</button>
        </details>
        <p id="communityNoteError" class="form-error" role="alert"></p>
        <div class="community-composer-actions"><span class="field-note">Public to signed-in Mawaysu members</span><button id="publishCommunityNoteBtn" class="primary-button" type="submit">Publish note</button></div>
      </form>
      <div id="communityNotesStatus" class="field-note" role="status" aria-live="polite"></div>
      <div id="communityNotesList" class="community-notes-list"></div>
      <button id="loadMoreCommunityNotesBtn" class="secondary-button" type="button" hidden>Load older notes</button>
    </section>`;
  renderIntentions();
  $("intentionDate").addEventListener("change",()=>renderIntentions());
  bindHomeActions(affirmation,category);
  bindCommunityNoteComposer();
  communityNotes = [];
  communityNotesCursor = null;
  communityNotesHaveMore = true;
  loadCommunityNotes(true);
}
function renderIntentions(date=$("intentionDate")?.value||localDateKey()) {
  const list=$("intentionsList"); if(!list)return;
  const incompleteList=$("incompleteIntentionsList");
  const dailyIntentions=state.intentions.filter(item=>(item.date||localDateKey())===date);
  const incompleteIntentions=state.intentions.filter(item=>!item.completed);
  const openToday=state.intentions.filter(item=>(item.date||localDateKey())===localDateKey()&&!item.completed).length;
  const summary=$("openIntentionsSummary");
  if(summary)summary.textContent=`${openToday} open intention${openToday===1?"":"s"} today`;
  const renderList=(target,items,emptyMessage,showDate=false)=>{
    target.innerHTML=items.length?items.map(item=>{
      const checkboxId=`${target.id}-${item.id}`;
      const intentionDate=item.date||localDateKey();
      const dueDate=new Date(`${intentionDate}T12:00:00`);
      const dateLabel=Number.isNaN(dueDate.getTime())
        ?intentionDate
        :new Intl.DateTimeFormat("en",{weekday:"short",month:"short",day:"numeric"}).format(dueDate);
      return `<div class="intention ${item.completed?"complete":""}"><input id="${escapeHtml(checkboxId)}" type="checkbox" data-intention-check="${escapeHtml(item.id)}" ${item.completed?"checked":""}><label for="${escapeHtml(checkboxId)}">${escapeHtml(item.text)}${showDate?`<small class="intention-date">${escapeHtml(dateLabel)}</small>`:""}</label><button type="button" data-intention-delete="${escapeHtml(item.id)}" aria-label="Remove ${escapeHtml(item.text)}">×</button></div>`;
    }).join(""):`<p class="field-note">${emptyMessage}</p>`;
    target.querySelectorAll("[data-intention-check]").forEach(box=>box.addEventListener("change",async()=>{
      const item=state.intentions.find(intention=>intention.id===box.dataset.intentionCheck);
      if(!item)return;
      const previous=item.completed;
      item.completed=box.checked;
      try{await saveDocument("intentions",item.id,item);renderIntentions();}
      catch(error){item.completed=previous;box.checked=previous;}
    }));
    target.querySelectorAll("[data-intention-delete]").forEach(button=>button.addEventListener("click",async()=>{
      try{
        await deleteDocument("intentions",button.dataset.intentionDelete);
        state.intentions=state.intentions.filter(item=>item.id!==button.dataset.intentionDelete);
        renderIntentions();
      }catch(error){toast("Could not remove the intention: "+error.message);}
    }));
  };
  renderList(list,dailyIntentions,"No intentions yet.");
  if(incompleteList)renderList(incompleteList,incompleteIntentions,"You're all caught up.",true);
}
function bindHomeActions(affirmation,category) {
  $("addIntentionBtn")?.addEventListener("click",async()=>{
    const input=$("intentionInput");
    if(!input.value.trim())return;
    const item={id:crypto.randomUUID(),text:input.value.trim(),completed:false,date:$("intentionDate").value||localDateKey()};
    try{await saveDocument("intentions",item.id,item);state.intentions.push(item);input.value="";renderIntentions();}
    catch(error){console.error("Could not save the intention.",error);}
  });
  $("quickCaptureBtn")?.addEventListener("click",async()=>{
    const input=$("quickCaptureInput");
    if(!input.value.trim())return;
    const item={id:crypto.randomUUID(),text:input.value.trim(),createdAt:Date.now(),moved:false};
    try{await saveDocument("captures",item.id,item);state.captured.push(item);input.value="";toast("Idea captured");}
    catch(error){console.error("Could not save the idea.",error);}
  });
  $("reflectionInput")?.addEventListener("change",async()=>{
    const key="reflection_"+localDateKey();
    const previous=state.profile[key];
    state.profile[key]=$("reflectionInput").value;
    try{
      await saveDocument("profile","main",{[key]:$("reflectionInput").value});
      toast("Private reflection saved");
    }catch(error){state.profile[key]=previous;}
  });
  document.querySelector("[data-action='save-affirmation']")?.addEventListener("click",async()=>{
    const item={id:crypto.randomUUID(),text:affirmation,category,date:localDateKey(),savedAt:Date.now()};
    try{await saveDocument("archive",item.id,item);upsertArchiveItem(item);toast("Affirmation saved");}
    catch(error){console.error("Could not save the affirmation.",error);}
  });
  document.querySelector("[data-action='copy-affirmation']")?.addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(affirmation);toast("Affirmation copied");}
    catch(error){toast("Could not copy the affirmation: "+error.message);}
  });
  document.querySelector("[data-action='share-affirmation']")?.addEventListener("click",async()=>{
    try{
      if(navigator.share)await navigator.share({title:"Mawaysu affirmation",text:affirmation});
      else{await navigator.clipboard.writeText(affirmation);toast("Sharing is unavailable; affirmation copied");}
    }catch(error){if(error.name!=="AbortError")toast("Could not share the affirmation: "+error.message);}
  });
  document.querySelectorAll("[data-route-action]").forEach(button=>button.addEventListener("click",()=>location.hash=button.dataset.routeAction));
}

function bindCommunityNoteComposer() {
  $("communityNoteForm").addEventListener("submit", publishCommunityNote);
  $("addPollOptionBtn").addEventListener("click", () => {
    const options = $("communityPollOptions");
    const count = options.querySelectorAll("[data-poll-option]").length;
    if (count >= 4) return;
    const label = document.createElement("label");
    label.textContent = `Choice ${count + 1}`;
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 100;
    input.placeholder = `Choice ${count + 1}`;
    input.dataset.pollOption = "";
    label.appendChild(input);
    options.appendChild(label);
    if (count + 1 === 4) $("addPollOptionBtn").hidden = true;
  });
  $("loadMoreCommunityNotesBtn").addEventListener("click", () => loadCommunityNotes(false));
}

async function publishCommunityNote(event) {
  event.preventDefault();
  const authorId=currentUser.uid;
  const error = $("communityNoteError");
  const title = $("communityNoteTitle").value.trim();
  const body = $("communityNoteBody").value.trim();
  const pollOpen = $("communityPollDetails").open;
  const question = $("communityPollQuestion").value.trim();
  const options = [...document.querySelectorAll("[data-poll-option]")].map(input => input.value.trim()).filter(Boolean);
  error.textContent = "";
  if (!title && !body && !pollOpen) {
    error.textContent = "Add a title, write a note, or include a poll before publishing.";
    return;
  }
  if (pollOpen && (!question || options.length < 2 || options.length > 4)) {
    error.textContent = "A poll needs a question and at least two choices.";
    return;
  }
  if (new Set(options.map(option => option.toLowerCase())).size !== options.length) {
    error.textContent = "Poll choices must be different.";
    return;
  }
  const button = $("publishCommunityNoteBtn");
  button.disabled = true;
  try {
    const noteRef = doc(collection(db, "publicNotes"));
    const displayName = state.profile.displayName || currentUser.displayName || currentUser.email?.split("@")[0] || "Mawaysu member";
    const note = {
      authorId,
      displayName,
      username: state.profile.publicHandle || "",
      title,
      body,
      kind: pollOpen ? "poll" : "note",
      createdAt: serverTimestamp()
    };
    if (pollOpen) note.poll = { question, options };
    await setDoc(noteRef, note);
    let streakUpdated=true;
    try { await recordDailyWritingActivity(authorId); }
    catch(streakError) {
      streakUpdated=false;
      console.error("Your note was published, but the daily writing streak could not be updated.",streakError);
    }
    $("communityNoteForm").reset();
    $("communityPollDetails").open = false;
    document.querySelectorAll("[data-poll-option]").forEach((input,index) => {
      if (index > 1) input.closest("label").remove();
    });
    $("addPollOptionBtn").hidden = false;
    communityNotes = [];
    communityNotesCursor = null;
    communityNotesHaveMore = true;
    await loadCommunityNotes(true);
    toast(streakUpdated?"Note published":"Note published, but the daily streak could not be updated.");
  } catch (error) {
    $("communityNoteError").textContent = "Could not publish your note: " + error.message;
  } finally {
    button.disabled = false;
  }
}

function archivedCommunityNoteId(item) {
  return item.sourceNoteId || item.noteId || item.postId || (item.kind==="community-note" ? item.id : "");
}

async function decorateCommunityNote(snapshot) {
  const data = snapshot.data();
  const authorId = data.authorId || data.authorUid || "";
  let publicProfile = {};
  if (authorId === currentUser.uid) {
    publicProfile = {
      displayName:state.profile.displayName || currentUser.displayName || currentUser.email?.split("@")[0],
      handle:state.profile.publicHandle || ""
    };
  } else if (authorId && (!data.displayName || !data.username)) {
    const profileSnapshot = await getDoc(doc(db,"publicProfiles",authorId));
    if (profileSnapshot.exists()) publicProfile = profileSnapshot.data();
  }
  const displayName = data.displayName || publicProfile.displayName || "Mawaysu member";
  const note = {
    ...data,
    id:snapshot.id,
    authorId,
    displayName,
    username:data.username || publicProfile.handle || "",
    title:typeof data.title === "string" ? data.title : "",
    body:typeof data.body === "string" ? data.body : typeof data.text === "string" ? data.text : "",
    kind:data.kind || (data.poll ? "poll" : "note"),
    commentsExpanded:false,
    comments:[]
  };
  const likesRef = collection(db, "publicNotes", note.id, "likes");
  const commentsRef = collection(db, "publicNotes", note.id, "comments");
  const markerRef = pathFor("likedNotes", note.id);
  const legacyLikeRef = doc(db, "publicNotes", note.id, "likes", currentUser.uid);
  const [likes, comments, ownLike, legacyLike] = await Promise.all([
    getCountFromServer(likesRef),
    getCountFromServer(commentsRef),
    getDoc(markerRef),
    getDoc(legacyLikeRef)
  ]);
  note.likeCount = likes.data().count;
  note.commentCount = comments.data().count;
  note.liked = ownLike.exists() || legacyLike.exists();
  note.saved = state.archive.some(item => archivedCommunityNoteId(item) === note.id);
  if (note.kind === "poll" && Array.isArray(note.poll?.options)) {
    const votesRef = collection(db, "publicNotes", note.id, "votes");
    const ownVote = await getDoc(pathFor("pollVotes", note.id));
    const counts = await Promise.all(note.poll.options.map((_,index) =>
      getCountFromServer(query(votesRef, where("optionIndex", "==", index)))
    ));
    note.voteCounts = counts.map(result => result.data().count);
    note.totalVotes = note.voteCounts.reduce((sum,value) => sum + value, 0);
    note.votedOption = ownVote.exists() ? ownVote.data().optionIndex : null;
  }
  return note;
}

async function loadCommunityNotes(reset) {
  const list = $("communityNotesList");
  if (!list) return;
  const status = $("communityNotesStatus");
  const moreButton = $("loadMoreCommunityNotesBtn");
  if (reset) {
    communityNotes = [];
    communityNotesCursor = null;
    communityNotesHaveMore = true;
    list.innerHTML = "";
    status.textContent = "Loading public notes…";
  }
  if (!communityNotesHaveMore) return;
  moreButton.disabled = true;
  try {
    const constraints = [orderBy("createdAt", "desc")];
    if (communityNotesCursor) constraints.push(startAfter(communityNotesCursor));
    constraints.push(limit(communityNotesPageSize));
    const snapshot = await getDocs(query(collection(db, "publicNotes"), ...constraints));
    const notes = await Promise.all(snapshot.docs.map(decorateCommunityNote));
    communityNotes = [...communityNotes, ...notes];
    communityNotesCursor = snapshot.docs[snapshot.docs.length - 1] || communityNotesCursor;
    communityNotesHaveMore = snapshot.docs.length === communityNotesPageSize;
    status.textContent = communityNotes.length ? "" : "No public notes yet. You can start the conversation with a note or poll.";
    renderCommunityNotes();
  } catch (error) {
    status.innerHTML = `<span class="form-error">Could not load public notes: ${escapeHtml(error.message)}. Confirm that the updated Firestore rules have been deployed.</span>`;
    list.innerHTML = "";
  } finally {
    moreButton.hidden = !communityNotesHaveMore || !communityNotes.length;
    moreButton.disabled = false;
  }
}

function communityNoteDate(timestamp) {
  const date = timestamp?.toDate ? timestamp.toDate() : timestamp ? new Date(timestamp) : null;
  return date && !Number.isNaN(date.getTime())
    ? new Intl.DateTimeFormat("en",{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"}).format(date)
    : "Just now";
}

function renderCommunityNotes() {
  const list = $("communityNotesList") || $("profileCommunityNotesList");
  if (!list) return;
  list.innerHTML = communityNotes.map(note => {
    const identity = note.username ? `@${escapeHtml(note.username)}` : escapeHtml(note.displayName || "Mawaysu member");
    const initial = escapeHtml((note.displayName || "M").trim()[0]?.toUpperCase() || "M");
    const poll = note.kind === "poll" && note.poll?.options?.length ? `
      <section class="community-poll" aria-label="Poll">
        <h3>${escapeHtml(note.poll.question)}</h3>
        <div class="community-poll-options">${note.poll.options.map((option,index) => {
          const count = note.voteCounts?.[index] || 0;
          const total = note.totalVotes || 0;
          const percent = total ? Math.round(count / total * 100) : 0;
          return note.votedOption === null || note.votedOption === undefined
            ? `<button class="poll-choice" type="button" data-community-vote="${note.id}" data-option-index="${index}">${escapeHtml(option)}</button>`
            : `<div class="poll-result ${note.votedOption === index ? "selected" : ""}"><span>${escapeHtml(option)}</span><strong>${percent}%</strong><span class="poll-result-bar"><i style="width:${percent}%"></i></span><small>${count} vote${count===1?"":"s"}</small></div>`;
        }).join("")}</div>
        ${note.votedOption === null || note.votedOption === undefined ? `<p class="field-note">Choose one option to vote. Your selection is not shown with your profile.</p>` : `<p class="field-note">Poll results · ${note.totalVotes} vote${note.totalVotes===1?"":"s"}</p>`}
      </section>` : "";
    const comments = note.commentsExpanded ? `
      <section class="community-comments" aria-label="Comments">
        ${note.commentsLoading ? `<p class="field-note">Loading comments…</p>` : note.commentsError ? `<p class="form-error">${escapeHtml(note.commentsError)}</p>` : note.comments.length ? note.comments.map(comment => `<article class="community-comment"><strong>${escapeHtml(comment.username ? `@${comment.username}` : comment.displayName || "Mawaysu member")}</strong><p>${escapeHtml(comment.text)}</p><time>${communityNoteDate(comment.createdAt)}</time></article>`).join("") : `<p class="field-note">No comments yet.</p>`}
        <form class="community-comment-form" data-community-comment-form="${note.id}">
          <label class="sr-only" for="comment-${note.id}">Write a comment</label>
          <input id="comment-${note.id}" name="comment" type="text" maxlength="500" placeholder="Write a comment…" required>
          <button class="secondary-button" type="submit">Comment</button>
        </form>
      </section>` : "";
    return `<article class="community-note-card" data-community-note="${note.id}">
      <header class="community-note-header"><span class="community-note-avatar" aria-hidden="true">${initial}</span><div><strong>${escapeHtml(note.displayName || "Mawaysu member")}</strong><p>${identity}</p></div><time>${communityNoteDate(note.createdAt)}</time></header>
      ${note.title ? `<h3 class="community-note-title">${escapeHtml(note.title)}</h3>` : ""}
      ${note.body ? `<p class="community-note-body">${escapeHtml(note.body)}</p>` : ""}
      ${poll}
      <div class="community-note-actions">
        <button type="button" class="${note.liked?"selected":""}" data-community-like="${note.id}" aria-pressed="${note.liked}">${note.liked?"Liked":"Like"} · ${note.likeCount}</button>
        <button type="button" class="${note.saved?"selected":""}" data-community-save="${note.id}" aria-pressed="${note.saved}">${note.saved?"Saved":"Save"}</button>
        <button type="button" data-community-comments="${note.id}" aria-expanded="${note.commentsExpanded}">Comments (${note.commentCount})</button>
        ${$("profileCommunityNotesList") && note.authorId === currentUser.uid ? `<button type="button" class="profile-feature-button ${state.profile.featuredNoteIds?.includes(note.id)?"selected":""}" data-profile-feature="${note.id}">${state.profile.featuredNoteIds?.includes(note.id)?"Featured":"Feature"}</button>` : ""}
        ${note.authorId === currentUser.uid ? `<button type="button" class="community-delete-button" data-community-delete="${note.id}">Delete</button>` : ""}
      </div>
      ${comments}
    </article>`;
  }).join("");

  document.querySelectorAll("[data-community-like]").forEach(button => button.addEventListener("click", () => toggleCommunityLike(button.dataset.communityLike)));
  document.querySelectorAll("[data-community-save]").forEach(button => button.addEventListener("click", () => toggleCommunitySave(button.dataset.communitySave)));
  document.querySelectorAll("[data-community-vote]").forEach(button => button.addEventListener("click", () => voteInCommunityPoll(button.dataset.communityVote, Number(button.dataset.optionIndex))));
  document.querySelectorAll("[data-community-comments]").forEach(button => button.addEventListener("click", () => toggleCommunityComments(button.dataset.communityComments)));
  document.querySelectorAll("[data-community-comment-form]").forEach(form => form.addEventListener("submit", submitCommunityComment));
  document.querySelectorAll("[data-profile-feature]").forEach(button => button.addEventListener("click", () => toggleProfileFeatured(button.dataset.profileFeature)));
  document.querySelectorAll("[data-community-delete]").forEach(button => button.addEventListener("click", () => deleteCommunityNote(button.dataset.communityDelete)));
}

async function loadProfileCommunityNotes() {
  const status = $("profileCommunityNotesStatus");
  const list = $("profileCommunityNotesList");
  if (!status || !list) return;
  status.textContent = "Loading public notes…";
  list.replaceChildren();
  try {
    const [currentNotes,legacyNotes] = await Promise.all([
      getDocs(query(collection(db,"publicNotes"),where("authorId","==",currentUser.uid),limit(12))),
      getDocs(query(collection(db,"publicNotes"),where("authorUid","==",currentUser.uid),limit(12)))
    ]);
    const snapshots = new Map([...currentNotes.docs,...legacyNotes.docs].map(item=>[item.id,item]));
    const ordered = [...snapshots.values()].sort((first,second)=>{
      const firstValue=first.data().createdAt;
      const secondValue=second.data().createdAt;
      const firstDate=firstValue?.toDate ? firstValue.toDate().getTime() : new Date(firstValue||0).getTime();
      const secondDate=secondValue?.toDate ? secondValue.toDate().getTime() : new Date(secondValue||0).getTime();
      return secondDate-firstDate;
    });
    profileOwnNotes = await Promise.all(ordered.map(decorateCommunityNote));
    const savedIds=[...new Set(state.archive.map(archivedCommunityNoteId).filter(Boolean))];
    const savedSnapshots=await Promise.all(savedIds.map(noteId=>getDoc(doc(db,"publicNotes",noteId))));
    profileSavedNotes=await Promise.all(savedSnapshots.filter(snapshot=>snapshot.exists()).map(decorateCommunityNote));
    renderProfileWritingTab(profileWritingTab);
  } catch (error) {
    status.textContent = "Could not load your public notes: " + error.message;
  }
}

function renderProfileWritingTab(tab) {
  profileWritingTab=tab;
  document.querySelectorAll("[data-profile-writing-tab]").forEach(button=>{
    const selected=button.dataset.profileWritingTab===tab;
    button.classList.toggle("active",selected);
    button.setAttribute("aria-selected",String(selected));
  });
  const status=$("profileCommunityNotesStatus");
  if(tab==="My Notes")communityNotes=profileOwnNotes;
  else if(tab==="Featured")communityNotes=profileOwnNotes.filter(note=>state.profile.featuredNoteIds?.includes(note.id));
  else communityNotes=profileSavedNotes;
  if(status)status.textContent=tab==="Saved"
    ?"Only you can see the notes you save."
    :communityNotes.length?""
    :tab==="Featured"?"No featured notes yet. Feature one of your notes to keep it here."
    :"You haven’t shared a public note yet.";
  renderCommunityNotes();
}

async function toggleProfileFeatured(noteId) {
  const featured=new Set(state.profile.featuredNoteIds||[]);
  if(featured.has(noteId))featured.delete(noteId);else featured.add(noteId);
  const featuredNoteIds=[...featured];
  try{
    await saveDocument("profile","main",{featuredNoteIds});
    state.profile={...state.profile,featuredNoteIds};
    renderProfileWritingTab(profileWritingTab);
  }catch(error){console.error("Could not update featured notes.",error);}
}

async function refreshCommunityNote(noteId) {
  const snapshot = await getDoc(doc(db, "publicNotes", noteId));
  if (!snapshot.exists()) {
    communityNotes = communityNotes.filter(note => note.id !== noteId);
  } else {
    const updated = await decorateCommunityNote(snapshot);
    const index = communityNotes.findIndex(note => note.id === noteId);
    if (index >= 0) communityNotes[index] = { ...communityNotes[index], ...updated };
  }
  renderCommunityNotes();
}

async function toggleCommunityLike(noteId) {
  const markerRef = pathFor("likedNotes", noteId);
  const legacyLikeRef = doc(db, "publicNotes", noteId, "likes", currentUser.uid);
  try {
    await runTransaction(db, async transaction => {
      const [marker, legacyLike] = await Promise.all([
        transaction.get(markerRef),
        transaction.get(legacyLikeRef)
      ]);
      if (marker.exists()) {
        const likeRef = doc(db, "publicNotes", noteId, "likes", marker.data().likeId);
        transaction.delete(likeRef);
        transaction.delete(markerRef);
        if (legacyLike.exists()) transaction.delete(legacyLikeRef);
      } else if (legacyLike.exists()) {
        transaction.delete(legacyLikeRef);
      } else {
        const likeId = crypto.randomUUID();
        transaction.set(doc(db, "publicNotes", noteId, "likes", likeId), { createdAt:serverTimestamp() });
        transaction.set(markerRef, { likeId, createdAt:serverTimestamp() });
      }
    });
    await refreshCommunityNote(noteId);
  } catch (error) {
    toast("Could not update your like: " + error.message);
  }
}

async function toggleCommunitySave(noteId) {
  const note = communityNotes.find(item => item.id === noteId);
  if (!note) return;
  const archiveId = `community-note-${note.id}`;
  try {
    if (note.saved) {
      const savedItems=state.archive.filter(item=>archivedCommunityNoteId(item)===note.id);
      await Promise.all(savedItems.map(item=>deleteDocument("archive",item.id)));
      state.archive=state.archive.filter(item=>archivedCommunityNoteId(item)!==note.id);
    } else {
      const saved = { id:archiveId, kind:"community-note", sourceNoteId:note.id, title:note.title || `Note by ${note.displayName || "Mawaysu member"}`, body:note.body, poll:note.poll || null, savedAt:Date.now() };
      await saveDocument("archive", archiveId, saved);
      upsertArchiveItem(saved);
    }
    note.saved = !note.saved;
    renderCommunityNotes();
  } catch (error) {
    toast("Could not update your saved notes: " + error.message);
  }
}

async function voteInCommunityPoll(noteId, optionIndex) {
  const note = communityNotes.find(item => item.id === noteId);
  if (!note || !Number.isInteger(optionIndex) || optionIndex < 0 || optionIndex >= note.poll.options.length) return;
  const markerRef = pathFor("pollVotes", noteId);
  try {
    await runTransaction(db, async transaction => {
      const marker = await transaction.get(markerRef);
      if (marker.exists()) {
        const voteRef = doc(db, "publicNotes", noteId, "votes", marker.data().voteId);
        const vote = await transaction.get(voteRef);
        if (!vote.exists()) throw new Error("Your saved vote could not be found.");
        transaction.update(voteRef, { optionIndex, updatedAt:serverTimestamp() });
        transaction.update(markerRef, { optionIndex, updatedAt:serverTimestamp() });
      } else {
        const voteId = crypto.randomUUID();
        transaction.set(doc(db, "publicNotes", noteId, "votes", voteId), { optionIndex, createdAt:serverTimestamp() });
        transaction.set(markerRef, { voteId, optionIndex, createdAt:serverTimestamp() });
      }
    });
    await refreshCommunityNote(noteId);
  } catch (error) {
    toast("Could not save your vote: " + error.message);
  }
}

async function toggleCommunityComments(noteId) {
  const note = communityNotes.find(item => item.id === noteId);
  if (!note) return;
  note.commentsExpanded = !note.commentsExpanded;
  renderCommunityNotes();
  if (note.commentsExpanded && !note.commentsLoaded) await loadCommunityNoteComments(note);
}

async function loadCommunityNoteComments(note) {
  note.commentsLoading = true;
  note.commentsError = "";
  renderCommunityNotes();
  try {
    const snapshot = await getDocs(query(collection(db, "publicNotes", note.id, "comments"), orderBy("createdAt", "asc"), limit(50)));
    note.comments = await Promise.all(snapshot.docs.map(async item => {
      const data = item.data();
      const authorId = data.authorId || data.authorUid || data.userId || "";
      let profile = {};
      if (authorId === currentUser.uid) {
        profile = { displayName:state.profile.displayName || currentUser.displayName, handle:state.profile.publicHandle || "" };
      } else if (authorId && !data.displayName) {
        const profileSnapshot = await getDoc(doc(db,"publicProfiles",authorId));
        if (profileSnapshot.exists()) profile = profileSnapshot.data();
      }
      return {
        id:item.id,
        ...data,
        displayName:data.displayName || profile.displayName || "Mawaysu member",
        username:data.username || profile.handle || "",
        text:data.text || data.comment || data.body || ""
      };
    }));
    note.commentsLoaded = true;
  } catch (error) {
    note.commentsError = "Could not load comments: " + error.message;
  } finally {
    note.commentsLoading = false;
    renderCommunityNotes();
  }
}

async function submitCommunityComment(event) {
  event.preventDefault();
  const authorId=currentUser.uid;
  const form = event.currentTarget;
  const noteId = form.dataset.communityCommentForm;
  const input = form.elements.comment;
  const text = input.value.trim();
  if (!text || text.length > 500) return;
  const button = form.querySelector("button");
  button.disabled = true;
  let streakUpdated=true;
  try {
    const commentRef = doc(collection(db, "publicNotes", noteId, "comments"));
    await setDoc(commentRef, {
      authorId,
      displayName:state.profile.displayName || currentUser.displayName || currentUser.email?.split("@")[0] || "Mawaysu member",
      username:state.profile.publicHandle || "",
      text,
      createdAt:serverTimestamp()
    });
    try { await recordDailyWritingActivity(authorId); }
    catch(streakError) {
      streakUpdated=false;
      console.error("Your comment was saved, but the daily writing streak could not be updated.",streakError);
    }
    const note = communityNotes.find(item => item.id === noteId);
    if (note) {
      note.commentCount += 1;
      note.commentsLoaded = false;
      await loadCommunityNoteComments(note);
    }
    if(!streakUpdated)toast("Comment saved, but the daily streak could not be updated.");
  } catch (error) {
    toast("Could not add your comment: " + error.message);
  } finally {
    button.disabled = false;
  }
}

async function deleteCommunityNote(noteId) {
  const note = communityNotes.find(item => item.id === noteId);
  if (!note || note.authorId !== currentUser.uid || !confirm("Delete this public note and its comments?")) return;
  try {
    await deleteCommunityNoteChildren(noteId);
    await deleteDoc(doc(db, "publicNotes", noteId));
    const savedItems=state.archive.filter(item=>archivedCommunityNoteId(item)===noteId);
    await Promise.all(savedItems.map(item=>deleteDocument("archive",item.id)));
    state.archive=state.archive.filter(item=>archivedCommunityNoteId(item)!==noteId);
    communityNotes = communityNotes.filter(item => item.id !== noteId);
    renderCommunityNotes();
    toast("Note deleted");
  } catch (error) {
    toast("Could not delete the note: " + error.message);
  }
}

async function deleteRefsInBatches(refs) {
  for (let index = 0; index < refs.length; index += 400) {
    const batch = writeBatch(db);
    refs.slice(index, index + 400).forEach(reference => batch.delete(reference));
    await batch.commit();
  }
}

function renderDiscover() {
  routeContent.innerHTML = `${pageHeading("Understand yourself","Discover","Explore patterns, preferences, and possibilities without treating a result as a fixed identity.")}
    <section class="feature-grid">
      <a class="feature-card primary" href="#profile"><p class="eyebrow">Your saved results</p><h2>My Profile</h2><p>Return to your archetype, colour palette, room analysis, and profile details.</p></a>
      <a class="feature-card primary" href="#assessment"><p class="eyebrow">45-question reflection</p><h2>Personality assessment</h2><p>Use the existing Mawaysu interpretive framework. Results describe tendencies, not diagnoses or permanent identities.</p></a>
      <article class="feature-card"><p class="eyebrow">Emotional literacy</p><h2>Name what is present</h2><p>Identify emotions, needs, boundaries, and supportive next steps with reflective prompts.</p></article>
      <article class="feature-card"><p class="eyebrow">Color</p><h2>Explore palettes</h2><p>See subjective and design-oriented combinations. Color preferences are personal; color does not guarantee an emotional response.</p></article>
    </section>
    <section class="grid-two" style="margin-top:18px">
      <article class="panel"><h2>Interest Map</h2><p>Choose and connect your interests.</p><div id="interestMap" class="tag-list"></div></article>
      <article class="panel"><h2>How to read a result</h2><p>Mawaysu’s assessment is an original interpretive activity, not a clinical psychological test. Revisit it after experiences change; do not use it to label yourself or others.</p></article>
    </section>`;
  const interests=["Psychology","Architecture","Literature","History","Philosophy","Science","Art","Sociology"];
  $("interestMap").innerHTML=interests.map(x=>`<button data-interest="${x}" class="${(state.profile.interests||[]).includes(x)? "selected":""}">${x}</button>`).join("");
  $("interestMap").querySelectorAll("[data-interest]").forEach(button=>button.addEventListener("click",async()=>{
    const interests=state.profile.interests||[];const name=button.dataset.interest;
    const updated=interests.includes(name)?interests.filter(item=>item!==name):[...interests,name];
    try{
      await saveDocument("profile","main",{interests:updated});
      state.profile.interests=updated;
      button.classList.toggle("selected",updated.includes(name));
    }catch(error){console.error("Could not save your interests.",error);}
  }));
}

const socialAffirmations = affirmations.map(([text, category], index) => ({
  id: `affirmation-${index + 1}`,
  text,
  category
}));
function todayAffirmation() {
  return socialAffirmations[dailyIndex(socialAffirmations)];
}
const socialCollections = {
  requests: collection(db, "connectionRequests"),
  connections: collection(db, "connections"),
  shares: collection(db, "affirmationShares"),
  publications: collection(db, "publicAffirmations")
};
function publicProfile(handleSnapshot) {
  const data = handleSnapshot.data();
  return {
    uid: data.uid,
    handle: data.username,
    displayName: data.displayName,
    bio: data.bio || ""
  };
}
function socialProfile(profile) {
  return { uid: profile.uid, handle: profile.handle, displayName: profile.displayName, bio: profile.bio || "" };
}
async function renderConnections() {
  routeContent.innerHTML = `${pageHeading("A thoughtful social space","Connections","Find people by matching usernames, accept connections by choice, and share curated affirmations. Mawaysu has no private messaging.")}`
    + `<nav class="connections-subnav" aria-label="Connections features"><a class="secondary-button" href="#family-trees">Family Trees 🌳</a></nav>`
    + `<section class="panel connection-search"><h2>Find a person</h2><p>Type at least two characters to see public username matches and close spelling suggestions. Choose a result or search the exact handle. Their email, journal, assessment, and private information are never shown.</p><form id="connectionSearchForm" class="toolbar"><input id="connectionHandleInput" type="text" maxlength="20" placeholder="Type a username" aria-label="Username to find" autocomplete="off" aria-autocomplete="list" aria-expanded="false" aria-controls="connectionHandleSuggestions"><button class="primary-button" type="submit">Find</button></form><div id="connectionHandleSuggestions" class="connection-handle-suggestions" role="listbox" aria-label="Matching usernames" hidden></div><div id="connectionSearchResult" aria-live="polite"></div></section>`
    + `<section class="panel connection-search"><h2>Your public profile</h2><p>Only your display name and optional bio are shared when someone looks up your exact handle. You can edit these in Profile &amp; settings.</p><p id="myPublicHandle" class="field-note"></p></section>`
    + `<section class="social-grid"><article class="panel"><h2>Connection requests</h2><div id="connectionRequestsList"></div></article><article class="panel"><h2>Your connections</h2><div id="connectionsList"></div></article></section>`
    + `<section class="panel social-sharing"><p class="eyebrow">Affirmation sharing</p><h2>Share today's affirmation</h2><p>Only this curated daily affirmation can be sent to a connection. There is no custom-message field.</p><blockquote id="dailySocialAffirmation" class="inbox-affirmation"></blockquote><div id="affirmationInbox"></div></section>`
    + `<section class="panel"><p class="eyebrow">Publish</p><h2>Community affirmations</h2><p>Publish today's curated affirmation to the Mawaysu community. No personal text is included; your latest publication replaces your previous one.</p><button id="publishAffirmationBtn" class="primary-button">Publish today's affirmation</button><div id="communityAffirmations" class="community-list"></div></section>`;

  const dailyAffirmation = todayAffirmation();
  $("dailySocialAffirmation").textContent = `“${dailyAffirmation.text}”`;
  const handle = state.profile.publicHandle || "";
  $("myPublicHandle").textContent = handle ? `Your handle: @${handle}` : "Set a username in Profile & settings before people can find you.";
  $("connectionSearchForm").addEventListener("submit", findConnectionProfile);
  $("connectionHandleInput").addEventListener("input",handleConnectionSearchInput);
  $("publishAffirmationBtn").addEventListener("click", publishAffirmation);
  try {
    await refreshConnections();
  } catch (error) {
    const message = `Could not load connections: ${escapeHtml(error.message)}. Confirm that the updated Firestore rules have been deployed.`;
    $("connectionRequestsList").innerHTML = `<p class="form-error" role="alert">${message}</p>`;
    $("connectionsList").innerHTML = `<p class="form-error" role="alert">${message}</p>`;
    $("affirmationInbox").innerHTML = "";
    $("communityAffirmations").innerHTML = "";
  }
}

const familyTreeThemes={
  forest:{label:"Forest canopy",background:"#182a22",accent:"#8ebd92",leaf:"#b6d59d"},
  dusk:{label:"Evening garden",background:"#2c2031",accent:"#c6a0cf",leaf:"#e1c4bb"},
  sunrise:{label:"Sunrise grove",background:"#3a2825",accent:"#e7b66c",leaf:"#f0d7a2"},
  ocean:{label:"Coastal willow",background:"#1d2c37",accent:"#86bbc1",leaf:"#b4d7c8"}
};
const familyMaxMembers=80;
const familyGenerationLabels=[
  "Great-grandparent generation","Grandparent generation","Parent, aunt & uncle generation",
  "Sibling, cousin & spouse generation","Child, niece & nephew generation",
  "Grandchild generation","Great-grandchild generation","Other generation"
];

function familyTreeRouteUrl(treeId) {
  return `#family-trees?tree=${encodeURIComponent(treeId)}`;
}

function familyTreeInviteCode() {
  const alphabet="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const random=new Uint8Array(6);
  crypto.getRandomValues(random);
  return `FAM-${[...random].map(value=>alphabet[value&31]).join("")}`;
}

function familyRoleOptions(selected="") {
  const known=familyRoleGroups.some(group=>group.roles.includes(selected));
  const selectedIsCustom=!!selected&&!known;
  return familyRoleGroups.map(group=>`<optgroup label="${escapeHtml(group.label)}">${group.roles.map(role=>`<option value="${escapeHtml(role)}" ${selected===role||role==="Other / Custom Role"&&selectedIsCustom?"selected":""}>${role==="Other / Custom Role"&&selectedIsCustom?escapeHtml(selected):escapeHtml(role)}</option>`).join("")}</optgroup>`).join("");
}

function familyGenerationOptions(selected=3) {
  return familyGenerationLabels.map((label,index)=>`<option value="${index}" ${Number(selected)===index?"selected":""}>${escapeHtml(label)}</option>`).join("");
}

function familyRelationshipOptions(selected="relative") {
  const relationships=[
    ["grandparent","Grandparent / older relative"],["parent","Parent / guardian"],
    ["sibling","Sibling"],["cousin","Cousin"],["spouse","Partner / spouse"],
    ["child","Child"],["grandchild","Grandchild"],["relative","Other relative"]
  ];
  return relationships.map(([value,label])=>`<option value="${value}" ${selected===value?"selected":""}>${label}</option>`).join("");
}

function renderFamilyTreeEquation(members,owner) {
  if(!owner)return `<section class="family-tree-equation panel"><p class="eyebrow">Relationship equation</p><p class="field-note">The tree creator can arrange members here by choosing a person, their relationship, and another person.</p></section>`;
  const memberOptions=members.map(member=>`<option value="${escapeHtml(member.uid)}">${escapeHtml(member.profile?.handle?`@${member.profile.handle}`:"Former member")} · ${escapeHtml(member.role||"Family member")}</option>`).join("");
  const relationships=["Mother","Father","Daughter","Son","Brother","Sister"];
  return `<section class="family-tree-equation panel"><div><p class="eyebrow">Arrange members with a relationship</p><h2>Relationship Equation</h2><p class="field-note">The left member takes the selected role relative to the right member. Their positions update on the tree.</p></div><form id="familyTreeEquationForm" class="family-tree-equation-form"><label>Left member<select name="leftMember" required><option value="">Choose a member</option>${memberOptions}</select></label><label>Relationship<select name="relationship" required><option value="">Choose a relation</option>${relationships.map(relation=>`<option value="${relation}">${relation}</option>`).join("")}</select></label><label>Right member<select name="rightMember" required><option value="">Choose a member</option>${memberOptions}</select></label><button class="primary-button" type="submit">Arrange on Tree</button><p class="form-error" id="familyTreeEquationError" role="alert"></p></form></section>`;
}

function familyTreeRouteId() {
  const route=location.hash.replace(/^#/,"");
  return new URLSearchParams(route.split("?")[1]||"").get("tree");
}

async function renderFamilyTrees() {
  const treeId=familyTreeRouteId();
  if(treeId){
    await renderFamilyTreeDetail(treeId);
    return;
  }
  await renderFamilyTreeDashboard();
}

async function renderFamilyTreeDashboard() {
  routeContent.innerHTML=`${pageHeading("Connections · A playful social space","Family Trees 🌳","Create your own little family, or join one that already exists.")}<p class="field-note">These are creative, user-defined roles—not biological records or claims about anyone's identity.</p><div class="family-tree-actions"><button class="primary-button" type="button" data-family-tree-toggle="create">Create a Family Tree</button><button class="secondary-button" type="button" data-family-tree-toggle="join">Join a Family Tree</button></div><section class="panel family-tree-form-panel" id="familyTreeCreatePanel" hidden><h2>Create a Family Tree</h2><form id="familyTreeCreateForm" class="family-tree-form"><label>Family Tree Name<input name="name" maxlength="60" required placeholder="The Weekend Family" /></label><label>Family Description <span class="field-note">Optional</span><textarea name="description" maxlength="240" placeholder="A little family for friends, characters, or chosen kin."></textarea></label><button class="primary-button" type="submit">Create Family Tree</button><p class="form-error" id="familyTreeCreateError" role="alert"></p></form></section><section class="panel family-tree-form-panel" id="familyTreeJoinPanel" hidden><h2>Join a Family</h2><p>Enter the unique invitation code shared by the tree owner.</p><form id="familyTreeJoinForm" class="family-tree-form family-tree-join-form"><label>Invitation code<input name="code" maxlength="10" required autocomplete="off" placeholder="FAM-8K29XQ" /></label><button class="primary-button" type="submit">Continue</button><p class="form-error" id="familyTreeJoinError" role="alert"></p></form><div id="familyTreeJoinPreview" aria-live="polite"></div></section><section class="family-tree-dashboard-section"><div class="family-tree-section-heading"><div><p class="eyebrow">Your chosen families</p><h2>My Family Trees</h2></div><span id="familyTreeCount" class="field-note"></span></div><div id="familyTreeCards" class="family-tree-cards"><p class="field-note" role="status">Loading your family trees…</p></div></section><p class="field-note"><a href="#connections">Back to Connections</a></p>`;
  document.querySelectorAll("[data-family-tree-toggle]").forEach(button=>button.addEventListener("click",()=>{
    const target=$(button.dataset.familyTreeToggle==="create"?"familyTreeCreatePanel":"familyTreeJoinPanel");
    target.hidden=!target.hidden;
    if(!target.hidden)target.querySelector("input")?.focus();
  }));
  $("familyTreeCreateForm").addEventListener("submit",createFamilyTree);
  $("familyTreeJoinForm").addEventListener("submit",previewFamilyTreeJoin);
  const joinCode=new URLSearchParams(location.hash.split("?")[1]||"").get("join");
  if(joinCode){
    $("familyTreeJoinPanel").hidden=false;
    $("familyTreeJoinForm").elements.code.value=joinCode;
    previewFamilyTreeJoin(new Event("submit",{cancelable:true}));
  }
  await loadMyFamilyTrees();
}

async function loadMyFamilyTrees() {
  const host=$("familyTreeCards");
  if(!host)return;
  try{
    const snapshot=await getDocs(query(collection(db,"familyTrees"),where("memberIds","array-contains",currentUser.uid),limit(50)));
    if(!host.isConnected)return;
    if(!snapshot.size){
      $("familyTreeCount").textContent="0 trees";
      host.innerHTML=`<article class="family-tree-empty"><span aria-hidden="true">🌱</span><h3>Your family trees will grow here.</h3><p>Create a new tree or join one with an invitation code.</p></article>`;
      return;
    }
    const trees=await Promise.all(snapshot.docs.map(async item=>{
      const data=item.data();
      const [membership,creator]=await Promise.all([
        getDoc(doc(db,"familyTrees",item.id,"members",currentUser.uid)),
        getDoc(doc(db,"publicProfiles",data.creatorId))
      ]);
      return {id:item.id,...data,member:membership.exists()?membership.data():null,creator:creator.exists()?creator.data():null};
    }));
    if(!host.isConnected)return;
    $("familyTreeCount").textContent=`${trees.length} ${trees.length===1?"tree":"trees"}`;
    host.innerHTML=trees.map(tree=>{
      const theme=familyTreeThemes[tree.coverStyle]||familyTreeThemes.forest;
      return `<article class="family-tree-dashboard-card" style="--family-tree-bg:${theme.background};--family-tree-accent:${theme.accent};--family-tree-leaf:${theme.leaf}"><div class="family-tree-card-canopy" aria-hidden="true">${escapeHtml(tree.coverSymbol||"🌳")}</div><div class="family-tree-card-copy"><p class="eyebrow">${tree.creatorId===currentUser.uid?"Creator":"Member"} · ${Array.isArray(tree.memberIds)?tree.memberIds.length:0} ${Array.isArray(tree.memberIds)&&tree.memberIds.length===1?"member":"members"}</p><h3>${escapeHtml(tree.name||"Family Tree")}</h3><p>${escapeHtml(tree.description||"A little chosen family.")}</p><div class="family-tree-card-meta"><span>${escapeHtml(tree.member?.role||"Member")}</span><span>Created by @${escapeHtml(tree.creator?.handle||"member")}</span></div><div class="family-tree-card-actions"><a class="primary-button" href="${familyTreeRouteUrl(tree.id)}">Open Family Tree</a>${tree.creatorId===currentUser.uid?`<button class="family-tree-card-delete" type="button" data-family-tree-dashboard-delete="${escapeHtml(tree.id)}" aria-label="Delete ${escapeHtml(tree.name||"Family Tree")}" title="Delete Family Tree">Delete</button>`:""}</div></div></article>`;
    }).join("");
    host.querySelectorAll("[data-family-tree-dashboard-delete]").forEach(button=>{
      button.addEventListener("click",()=>{
        const tree=trees.find(item=>item.id===button.dataset.familyTreeDashboardDelete);
        if(tree)deleteFamilyTree(tree);
      });
    });
  }catch(error){
    host.innerHTML=`<p class="form-error" role="alert">Could not load your family trees: ${escapeHtml(error.message)}. Confirm that the Family Trees Firestore rules have been deployed.</p>`;
  }
}

async function createFamilyTree(event) {
  event.preventDefault();
  const form=event.currentTarget;
  const errorHost=$("familyTreeCreateError");
  errorHost.textContent="";
  const name=form.elements.name.value.trim();
  const description=form.elements.description.value.trim();
  if(!name){errorHost.textContent="Enter a name for your family tree.";return;}
  const submit=form.querySelector("button[type='submit']");
  submit.disabled=true;
  try{
    const profileSnapshot=await getDoc(doc(db,"publicProfiles",currentUser.uid));
    const profile=profileSnapshot.exists()?profileSnapshot.data():null;
    if(!profile?.handle){
      throw new Error("Set a username in Profile & settings before creating or joining a family tree.");
    }
    const treeRef=doc(collection(db,"familyTrees"));
    let created=false;
    for(let attempt=0;attempt<5&&!created;attempt++){
      const code=familyTreeInviteCode();
      const inviteRef=doc(db,"familyTreeInvites",code);
      created=await runTransaction(db,async transaction=>{
        const collision=await transaction.get(inviteRef);
        if(collision.exists())return false;
        const now=serverTimestamp();
        transaction.set(treeRef,{
          name,description,creatorId:currentUser.uid,memberIds:[currentUser.uid],
          inviteCode:code,joinPolicy:"direct",coverStyle:"forest",coverSymbol:"🌳",status:"active",
          createdAt:now,updatedAt:now,lastMembershipChange:{action:"create",actorId:currentUser.uid,memberId:currentUser.uid}
        });
        transaction.set(doc(db,"familyTrees",treeRef.id,"members",currentUser.uid),{
          uid:currentUser.uid,role:"Creator",generation:3,relatedTo:"",relationshipType:"self",
          addedBy:currentUser.uid,inviteCode:"",joinedAt:now
        });
        transaction.set(inviteRef,{treeId:treeRef.id,createdBy:currentUser.uid,createdAt:now});
        return true;
      });
    }
    if(!created)throw new Error("Could not reserve a unique invitation code. Please try again.");
    location.hash=familyTreeRouteUrl(treeRef.id);
  }catch(error){
    errorHost.textContent="Could not create the family tree: "+error.message;
    submit.disabled=false;
  }
}

async function previewFamilyTreeJoin(event) {
  event.preventDefault();
  const form=$("familyTreeJoinForm");
  const errorHost=$("familyTreeJoinError");
  const preview=$("familyTreeJoinPreview");
  errorHost.textContent="";
  preview.replaceChildren();
  const code=form.elements.code.value.trim().toUpperCase();
  if(!/^FAM-[A-HJ-NP-Z2-9]{6}$/.test(code)){
    errorHost.textContent="Enter a family invitation code in the format FAM-8K29XQ.";
    return;
  }
  const submit=form.querySelector("button[type='submit']");
  submit.disabled=true;
  try{
    const inviteSnapshot=await getDoc(doc(db,"familyTreeInvites",code));
    if(!inviteSnapshot.exists())throw new Error("That invitation code is invalid, revoked, or expired.");
    const treeId=inviteSnapshot.data().treeId;
    const [treeSnapshot,membership]=await Promise.all([
      getDoc(doc(db,"familyTrees",treeId)),
      getDoc(doc(db,"familyTrees",treeId,"members",currentUser.uid))
    ]);
    if(!treeSnapshot.exists()||treeSnapshot.data().status!=="active"||treeSnapshot.data().inviteCode!==code){
      throw new Error("This invitation is no longer active.");
    }
    const tree=treeSnapshot.data();
    const creatorSnapshot=await getDoc(doc(db,"publicProfiles",tree.creatorId));
    const creator=creatorSnapshot.exists()?creatorSnapshot.data():null;
    preview.innerHTML=`<article class="family-tree-join-preview"><p class="eyebrow">Invitation found</p><h3>${escapeHtml(tree.name)}</h3><p>${escapeHtml(tree.description||"A little chosen family.")}</p><p class="field-note">Created by @${escapeHtml(creator?.handle||"member")} · ${tree.memberIds.length} ${tree.memberIds.length===1?"member":"members"}</p>${membership.exists()?`<p class="field-note">You are already part of this tree.</p>`:tree.joinPolicy==="approval"?`<button class="primary-button" id="familyTreeRequestJoin" type="button">Request to Join</button>`:`<button class="primary-button" id="familyTreeConfirmJoin" type="button">Join this Family</button>`}<p class="form-error" id="familyTreeJoinConfirmError" role="alert"></p></article>`;
    $("familyTreeConfirmJoin")?.addEventListener("click",()=>joinFamilyTree(treeId,code));
    $("familyTreeRequestJoin")?.addEventListener("click",()=>requestToJoinFamilyTree(treeId,code));
  }catch(error){
    errorHost.textContent=error.message.startsWith("That invitation")||error.message.startsWith("This invitation")
      ?error.message:`Could not check the invitation: ${error.message}`;
  }finally{
    submit.disabled=false;
  }
}

async function joinFamilyTree(treeId,code) {
  const errorHost=$("familyTreeJoinConfirmError");
  const button=$("familyTreeConfirmJoin");
  if(button)button.disabled=true;
  try{
    const profileSnapshot=await getDoc(doc(db,"publicProfiles",currentUser.uid));
    if(!profileSnapshot.exists()||!profileSnapshot.data().handle)throw new Error("Set a username in Profile & settings before joining a family tree.");
    await addFamilyTreeMember({
      treeId,userId:currentUser.uid,role:"Cousin",generation:3,relatedTo:"",
      actorId:currentUser.uid,inviteCode:code
    });
    toast("You joined the family tree");
    location.hash=familyTreeRouteUrl(treeId);
  }catch(error){
    if(errorHost)errorHost.textContent="Could not join this tree: "+error.message;
    if(button)button.disabled=false;
  }
}

async function requestToJoinFamilyTree(treeId,code) {
  const errorHost=$("familyTreeJoinConfirmError");
  const button=$("familyTreeRequestJoin");
  if(button)button.disabled=true;
  try{
    const profileSnapshot=await getDoc(doc(db,"publicProfiles",currentUser.uid));
    if(!profileSnapshot.exists()||!profileSnapshot.data().handle)throw new Error("Set a username in Profile & settings before requesting to join.");
    const requestRef=doc(db,"familyTrees",treeId,"joinRequests",currentUser.uid);
    const existing=await getDoc(requestRef);
    if(existing.exists()&&existing.data().state==="pending")throw new Error("Your request is already waiting for the tree owner.");
    if(existing.exists())await deleteDoc(requestRef);
    await setDoc(requestRef,{uid:currentUser.uid,inviteCode:code,state:"pending",createdAt:serverTimestamp()});
    toast("Join request sent to the tree owner");
    $("familyTreeJoinPreview").innerHTML=`<p class="field-note">Your request is waiting for the tree owner.</p>`;
  }catch(error){
    if(errorHost)errorHost.textContent="Could not request to join: "+error.message;
    if(button)button.disabled=false;
  }
}

async function addFamilyTreeMember({treeId,userId,role,generation,relatedTo="",relationshipType="",actorId=currentUser.uid,inviteCode="",joinRequest=false}) {
  const treeRef=doc(db,"familyTrees",treeId);
  const memberRef=doc(db,"familyTrees",treeId,"members",userId);
  const profileRef=doc(db,"publicProfiles",userId);
  const inviteRef=inviteCode?doc(db,"familyTreeInvites",inviteCode):null;
  const joinRequestRef=joinRequest?doc(db,"familyTrees",treeId,"joinRequests",userId):null;
  await runTransaction(db,async transaction=>{
    const reads=[transaction.get(treeRef),transaction.get(profileRef)];
    if(inviteRef)reads.push(transaction.get(inviteRef));
    if(joinRequestRef)reads.push(transaction.get(joinRequestRef));
    const results=await Promise.all(reads);
    const [treeSnapshot,profileSnapshot]=results;
    const tree=treeSnapshot.data();
    if(!treeSnapshot.exists()||tree.status!=="active")throw new Error("This family tree is not available.");
    if(tree.memberIds.includes(userId))throw new Error("That person is already a member of this tree.");
    if(!profileSnapshot.exists()||!profileSnapshot.data().handle)throw new Error("Only registered users with a public username can join.");
    if(tree.memberIds.length>=familyMaxMembers)throw new Error("This family tree has reached its member limit.");
    if(relatedTo&&(!tree.memberIds.includes(relatedTo)||!(await transaction.get(doc(db,"familyTrees",treeId,"members",relatedTo))).exists())){
      throw new Error("Choose a relative who is still in this tree.");
    }
    let membershipInviteCode="";
    if(inviteRef){
      const invitation=results[2];
      if(!invitation?.exists()||invitation.data().treeId!==treeId||tree.inviteCode!==inviteCode){
        throw new Error("This invitation code is no longer active.");
      }
      if(tree.joinPolicy!=="direct")throw new Error("This tree requires owner approval.");
      membershipInviteCode=inviteCode;
    }else if(joinRequestRef){
      const request=results[2];
      if(!request?.exists()||request.data().state!=="pending"||request.data().inviteCode!==tree.inviteCode){
        throw new Error("This join request is no longer available.");
      }
      membershipInviteCode=request.data().inviteCode;
    }else if(!tree.memberIds.includes(actorId)){
      throw new Error("Only an existing family member can add someone.");
    }
    const nextMemberIds=[...tree.memberIds,userId];
    const now=serverTimestamp();
    transaction.update(treeRef,{
      memberIds:nextMemberIds,updatedAt:now,
      lastMembershipChange:{action:"add",actorId,memberId:userId}
    });
    transaction.set(memberRef,{
      uid:userId,role,generation:Math.max(0,Math.min(7,Number(generation)||0)),
      relatedTo:relatedTo||"",relationshipType:relatedTo?(relationshipType||familyRelationshipForRole(role)):"self",
      addedBy:actorId,inviteCode:membershipInviteCode,joinedAt:now
    });
    if(joinRequestRef)transaction.update(joinRequestRef,{state:"approved",reviewedAt:now});
  });
}

async function renderFamilyTreeDetail(treeId) {
  const requestedHash=location.hash;
  routeContent.innerHTML=`${pageHeading("Family Trees","Loading your tree…","")}<p class="field-note" role="status">Growing branches…</p>`;
  try{
    const treeSnapshot=await getDoc(doc(db,"familyTrees",treeId));
    if(!treeSnapshot.exists())throw new Error("This family tree may have been deleted or is no longer available.");
    const tree={id:treeSnapshot.id,...treeSnapshot.data()};
    if(!tree.memberIds?.includes(currentUser.uid))throw new Error("You are not a member of this family tree.");
    const [memberSnapshot,ownSnapshot,creatorSnapshot,requestsSnapshot]=await Promise.all([
      getDocs(collection(db,"familyTrees",treeId,"members")),
      getDoc(doc(db,"familyTrees",treeId,"members",currentUser.uid)),
      getDoc(doc(db,"publicProfiles",tree.creatorId)),
      tree.creatorId===currentUser.uid?getDocs(collection(db,"familyTrees",treeId,"joinRequests")):Promise.resolve(null)
    ]);
    const members=await Promise.all(memberSnapshot.docs.map(async item=>{
      const profileSnapshot=await getDoc(doc(db,"publicProfiles",item.id));
      return {...item.data(),profile:profileSnapshot.exists()?profileSnapshot.data():null};
    }));
    if(!routeContent.isConnected||location.hash!==requestedHash)return;
    const own=ownSnapshot.exists()?ownSnapshot.data():null;
    if(!own)throw new Error("Your family tree membership could not be found.");
    const requests=await Promise.all((requestsSnapshot?.docs||[]).map(async item=>{
      const request=item.data();
      const profile=await getDoc(doc(db,"publicProfiles",item.id));
      return {id:item.id,...request,profile:profile.exists()?profile.data():null};
    }));
    const theme=familyTreeThemes[tree.coverStyle]||familyTreeThemes.forest;
    renderFamilyTreeWorkspace(tree,members,own,creatorSnapshot.exists()?creatorSnapshot.data():null,requests,theme);
  }catch(error){
    if(location.hash!==requestedHash)return;
    routeContent.innerHTML=`${pageHeading("Connections · Family Trees","Family Tree","")}<article class="panel analysis-empty"><p class="form-error" role="alert">${escapeHtml(error.message)}${error.message.includes("permission")?". Confirm that the updated Firestore rules have been deployed.":""}</p><a class="secondary-button" href="#family-trees">Back to My Family Trees</a></article>`;
  }
}

function renderFamilyTreeWorkspace(tree,members,own,creator,requests,theme) {
  const owner=tree.creatorId===currentUser.uid;
  const activeId=new URLSearchParams(location.hash.split("?")[1]||"").get("member")||currentUser.uid;
  const selectedMember=members.find(member=>member.uid===activeId)||members.find(member=>member.uid===currentUser.uid);
  const layout=buildFamilyTreeLayout(members);
  const edges=layout.edges.map(edge=>`<path d="${edge.path}" />`).join("");
  const trunk=`<path class="family-tree-trunk" d="M ${layout.width/2} 8 C ${layout.width/2-34} ${layout.height*.35}, ${layout.width/2+38} ${layout.height*.65}, ${layout.width/2} ${layout.height-10}" />`;
  const cards=members.map(member=>{
    const position=layout.positions.get(member.uid);
    const profile=member.profile;
    const name=profile?.handle?`@${profile.handle}`:"Former member";
    const role=member.role||"Family member";
    const avatar=profile?.avatarSymbol||profile?.displayName?.[0]?.toUpperCase()||"🌿";
    return `<div class="family-tree-node" style="left:${position.x}px;top:${position.y}px;width:${position.width}px"><button class="family-tree-member-card ${member.uid===selectedMember?.uid?"selected":""}" type="button" data-family-tree-member="${escapeHtml(member.uid)}" aria-pressed="${member.uid===selectedMember?.uid}"><span class="family-tree-avatar">${escapeHtml(avatar)}</span><strong>${escapeHtml(name)}</strong><span class="family-tree-role">${escapeHtml(role)}</span>${member.uid===tree.creatorId?`<small>Tree creator</small>`:""}</button></div>`;
  }).join("");
  routeContent.innerHTML=`<div class="family-tree-workspace" style="--family-tree-bg:${theme.background};--family-tree-accent:${theme.accent};--family-tree-leaf:${theme.leaf}">${pageHeading("Connections · Family Trees",escapeHtml(tree.name),"")}<div class="family-tree-workspace-nav"><a class="secondary-button" href="#family-trees">← My Family Trees</a><span>${members.length} ${members.length===1?"member":"members"} · Your role: ${escapeHtml(own.role)}</span><button class="secondary-button" type="button" data-family-tree-download>Download Family Tree PNG</button></div>${tree.description?`<p class="family-tree-description">${escapeHtml(tree.description)}</p>`:""}<section class="family-tree-visual-panel panel"><div class="family-tree-visual-heading"><div><p class="eyebrow">A family, arranged your way</p><h2>${escapeHtml(tree.name)}</h2><p>Choose a person to view their role, move them between generations, or add a relative.</p></div><label class="family-tree-transparent"><input id="familyTreeTransparent" type="checkbox" /> Transparent PNG</label></div><div class="family-tree-scroll"><div class="family-tree-canvas" id="familyTreeCanvas" style="width:${layout.width}px;height:${layout.height}px"><svg class="family-tree-branches" viewBox="0 0 ${layout.width} ${layout.height}" role="img" aria-label="Branching family tree connecting ${members.length} members">${trunk}${edges}</svg>${cards}</div></div></section>${renderFamilyTreeEquation(members,owner)}<section class="family-tree-member-actions panel" id="familyTreeMemberActions">${renderFamilyMemberActions(tree,members,selectedMember,own,owner)}</section>${owner?renderFamilyTreeJoinRequests(requests):""}<details class="panel family-tree-settings"><summary>Family Tree Settings</summary>${owner?renderFamilyTreeOwnerSettings(tree,members):`<p class="field-note">Tree settings are managed by @${escapeHtml(creator?.handle||"the creator")}. You can update your own role or leave this tree.</p><button class="danger-button" type="button" data-family-tree-leave>Leave this Family Tree</button>`}</details><p class="family-tree-footnote">Family roles are playful and user-defined. They do not imply biological relationships.</p></div>`;
  document.querySelectorAll("[data-family-tree-member]").forEach(button=>button.addEventListener("click",()=>{
    const query=new URLSearchParams(location.hash.split("?")[1]||"");
    query.set("tree",tree.id);
    query.set("member",button.dataset.familyTreeMember);
    location.hash=`family-trees?${query}`;
  }));
  document.querySelector("[data-family-tree-download]").addEventListener("click",()=>downloadFamilyTree(tree,members,layout,theme));
  document.getElementById("familyTreeEquationForm")?.addEventListener("submit",event=>saveFamilyTreeEquation(event,tree));
  $("familyTreeMemberActions").addEventListener("click",event=>{
    if(event.target.closest("[data-family-add-relative]"))renderFamilyAddMemberForm(tree,members,selectedMember);
    const addConfirm=event.target.closest("[data-family-add-confirm]");
    if(addConfirm)confirmAddFamilyTreeMember(tree,selectedMember);
    const profileButton=event.target.closest("[data-family-view-profile]");
    if(profileButton)showFamilyPublicProfile(members.find(member=>member.uid===profileButton.dataset.familyViewProfile));
    const removeButton=event.target.closest("[data-family-remove]");
    if(removeButton)removeFamilyTreeMember(tree,removeButton.dataset.familyRemove);
    const leaveButton=event.target.closest("[data-family-tree-leave]");
    if(leaveButton)leaveFamilyTree(tree);
  });
  $("familyTreeMemberActions").addEventListener("submit",event=>{
    if(event.target.id==="familyTreeAddMemberForm")addRelativeByUsername(event,tree,selectedMember);
  });
  document.getElementById("familyTreeRoleForm")?.addEventListener("submit",event=>saveFamilyTreeRole(event,tree,selectedMember,owner));
  document.getElementById("familyTreeRoleForm")?.elements.role.addEventListener("change",event=>{
    const form=event.currentTarget.form;
    form.elements.generation.value=String(familyGenerationForRole(event.currentTarget.value));
    form.elements.relationshipType.value=familyRelationshipForRole(event.currentTarget.value);
  });
  document.querySelector("[data-family-tree-update]")?.addEventListener("click",()=>saveFamilyTreeSettings(tree));
  document.querySelector("[data-family-tree-copy]")?.addEventListener("click",()=>copyFamilyTreeInvite(tree.inviteCode));
  document.querySelector("[data-family-tree-share]")?.addEventListener("click",()=>shareFamilyTreeInvite(tree));
  document.querySelector("[data-family-tree-regenerate]")?.addEventListener("click",()=>regenerateFamilyTreeInvite(tree));
  document.querySelector("[data-family-tree-transfer]")?.addEventListener("click",()=>transferFamilyTreeOwner(tree,members));
  document.querySelector("[data-family-tree-delete]")?.addEventListener("click",()=>deleteFamilyTree(tree));
  document.querySelectorAll("[data-family-join-request]").forEach(button=>button.addEventListener("click",()=>reviewFamilyTreeJoinRequest(tree,button.dataset.familyJoinRequest,button.dataset.approve==="true")));
  document.querySelector(".family-tree-settings [data-family-tree-leave]")?.addEventListener("click",()=>leaveFamilyTree(tree));
}

function renderFamilyMemberActions(tree,members,selected,own,owner) {
  if(!selected)return `<p class="field-note">Select a family member to manage their tree role.</p>`;
  const profile=selected.profile;
  const mayManage=owner||selected.uid===currentUser.uid;
  const options=members.map(member=>`<option value="${escapeHtml(member.uid)}" ${member.uid===selected.relatedTo?"selected":""}>${escapeHtml(member.profile?.handle?`@${member.profile.handle}`:"Former member")} · ${escapeHtml(member.role)}</option>`).join("");
  return `<div class="family-tree-member-heading"><div><p class="eyebrow">Selected family member</p><h2>${escapeHtml(profile?.displayName||"Mawaysu member")} <span>${profile?.handle?`@${escapeHtml(profile.handle)}`:"Former member"}</span></h2><p>${escapeHtml(selected.role||"Family member")} · ${escapeHtml(familyGenerationLabels[Math.min(7,Number(selected.generation)||0)])}</p></div><div class="family-tree-member-buttons"><button class="secondary-button" type="button" data-family-view-profile="${escapeHtml(selected.uid)}">View Profile</button><button class="secondary-button" type="button" data-family-add-relative>Add a Relative</button>${owner&&selected.uid!==currentUser.uid?`<button class="danger-button" type="button" data-family-remove="${escapeHtml(selected.uid)}">Remove from Tree</button>`:""}</div></div>${mayManage?`<form id="familyTreeRoleForm" class="family-tree-role-form"><label>Family role<select name="role">${familyRoleOptions(selected.role)}</select></label><label class="family-tree-custom-role">Custom role<input name="customRole" maxlength="40" value="${escapeHtml(familyRoleGroups.some(group=>group.roles.includes(selected.role))?"":selected.role)}" placeholder="Enter a role" /></label><label>Relationship to selected person<select name="relationshipType">${familyRelationshipOptions(selected.relationshipType)}</select></label><label>Generation<select name="generation">${familyGenerationOptions(selected.generation)}</select></label><label>Connect this person to<select name="relatedTo"><option value="">Main tree branch</option>${options}</select></label><button class="primary-button" type="submit">Save Role &amp; Position</button><p class="form-error" id="familyTreeRoleError" role="alert"></p></form>`:`<p class="field-note">Only this member or the tree creator can change this role.</p>`}<div id="familyPublicProfilePanel" class="family-public-profile" hidden></div>${selected.uid===currentUser.uid&&!owner?`<button class="danger-button" type="button" data-family-tree-leave>Leave this Family Tree</button>`:""}`;
}

function renderFamilyTreeJoinRequests(requests) {
  const pending=requests.filter(request=>request.state==="pending");
  return `<section class="panel family-tree-requests"><p class="eyebrow">Membership</p><h2>Join Requests</h2>${pending.length?pending.map(request=>`<article class="family-tree-request-card"><p><strong>${escapeHtml(request.profile?.handle?`@${request.profile.handle}`:"Former member")}</strong> requested to join.</p><div class="social-actions"><button class="primary-button" data-family-join-request="${escapeHtml(request.uid)}" data-approve="true">Approve</button><button class="secondary-button" data-family-join-request="${escapeHtml(request.uid)}" data-approve="false">Decline</button></div></article>`).join(""):`<p class="field-note">There are no pending requests.</p>`}</section>`;
}

function renderFamilyTreeOwnerSettings(tree,members) {
  const memberOptions=members.filter(member=>member.uid!==tree.creatorId).map(member=>`<option value="${escapeHtml(member.uid)}">${escapeHtml(member.profile?.handle?`@${member.profile.handle}`:"Former member")}</option>`).join("");
  return `<div class="family-tree-settings-grid"><label>Family Tree Name<input id="familyTreeSettingName" maxlength="60" value="${escapeHtml(tree.name)}" /></label><label>Description<textarea id="familyTreeSettingDescription" maxlength="240">${escapeHtml(tree.description||"")}</textarea></label><label>Cover colours<select id="familyTreeCoverStyle">${Object.entries(familyTreeThemes).map(([id,theme])=>`<option value="${id}" ${tree.coverStyle===id?"selected":""}>${escapeHtml(theme.label)}</option>`).join("")}</select></label><label>Cover illustration<select id="familyTreeCoverSymbol">${familyTreeCovers.map(cover=>`<option value="${escapeHtml(cover.symbol)}" ${tree.coverSymbol===cover.symbol?"selected":""}>${escapeHtml(cover.symbol)} · ${escapeHtml(cover.label)}</option>`).join("")}</select></label><label>Joining permission<select id="familyTreeJoinPolicy"><option value="direct" ${tree.joinPolicy==="direct"?"selected":""}>Join directly with the code</option><option value="approval" ${tree.joinPolicy==="approval"?"selected":""}>Require owner approval</option></select></label><button class="primary-button" type="button" data-family-tree-update>Save Settings</button><p class="form-error family-tree-settings-error" id="familyTreeSettingsError" role="alert"></p></div><div class="family-tree-invitation"><div><p class="eyebrow">Your family invitation code</p><strong class="family-tree-code">${escapeHtml(tree.inviteCode)}</strong><p class="field-note">Anyone with this code can request to join, subject to your settings.</p></div><div class="social-actions"><button class="secondary-button" type="button" data-family-tree-copy>Copy Code</button><button class="secondary-button" type="button" data-family-tree-share>Share Invitation</button><button class="text-button" type="button" data-family-tree-regenerate>Regenerate Code</button></div></div><label class="family-tree-transfer">Transfer ownership<select id="familyTreeNewOwner"><option value="">Choose a member</option>${memberOptions}</select><button class="secondary-button" type="button" data-family-tree-transfer>Transfer Ownership</button></label><button class="danger-button" type="button" data-family-tree-delete>Delete Family Tree</button>`;
}

function renderFamilyAddMemberForm(tree,members,selected) {
  const host=$("familyTreeMemberActions");
  const existing=$("familyTreeAddMemberForm");
  if(existing){existing.remove();return;}
  const panel=document.createElement("form");
  panel.id="familyTreeAddMemberForm";
  panel.className="family-tree-add-form";
  panel.innerHTML=`<p class="eyebrow">Add a registered member</p><h3>Add a relative to ${escapeHtml(selected.profile?.handle?`@${selected.profile.handle}`:"this branch")}</h3><label>Username<input name="username" maxlength="20" required placeholder="Their registered username" /></label><label>Family role<select name="role">${familyRoleOptions("Cousin")}</select></label><label class="family-tree-custom-role">Custom role<input name="customRole" maxlength="40" placeholder="Enter a role" /></label><label>Relationship to this person<select name="relationshipType">${familyRelationshipOptions(familyRelationshipForRole("Cousin"))}</select></label><label>Position in the tree<select name="generation">${familyGenerationOptions(familyGenerationForRole("Cousin"))}</select></label><button class="primary-button" type="submit">Find Registered User</button><p class="form-error" role="alert"></p><div class="family-tree-found-user" hidden></div>`;
  host.append(panel);
  panel.elements.role.addEventListener("change",()=>{
    panel.elements.generation.value=String(familyGenerationForRole(panel.elements.role.value));
    panel.elements.relationshipType.value=familyRelationshipForRole(panel.elements.role.value);
  });
  panel.elements.username.focus();
}

async function addRelativeByUsername(event,tree,selected) {
  event.preventDefault();
  const form=event.currentTarget;
  const errorHost=form.querySelector(".form-error");
  const handle=form.elements.username.value.trim().replace(/^@/,"").toLowerCase();
  if(!/^[a-z0-9._-]{3,20}$/.test(handle)){errorHost.textContent="Enter a valid registered username.";return;}
  const submit=form.querySelector("button[type='submit']");
  submit.disabled=true;errorHost.textContent="";
  try{
    const usernameSnapshot=await getDoc(doc(db,"usernames",handle));
    if(!usernameSnapshot.exists())throw new Error("No registered app user has that username.");
    const target=usernameSnapshot.data();
    if(target.uid===currentUser.uid)throw new Error("You are already part of this tree.");
    if(tree.memberIds.includes(target.uid))throw new Error("That person is already a member of this tree.");
    const profileSnapshot=await getDoc(doc(db,"publicProfiles",target.uid));
    if(!profileSnapshot.exists())throw new Error("That user's public profile is no longer available.");
    const profile=profileSnapshot.data();
    form.dataset.targetUid=target.uid;
    form.dataset.targetHandle=profile.handle||target.username;
    const found=form.querySelector(".family-tree-found-user");
    found.hidden=false;
    found.innerHTML=`<div class="family-tree-found-avatar">${escapeHtml(profile.avatarSymbol||profile.displayName?.[0]?.toUpperCase()||"🌿")}</div><div><strong>${escapeHtml(profile.displayName||"Mawaysu member")}</strong><p>@${escapeHtml(profile.handle||target.username)}</p>${profile.bio?`<p>${escapeHtml(profile.bio)}</p>`:""}</div><button class="primary-button" type="button" data-family-add-confirm>Confirm &amp; Add Member</button>`;
    errorHost.textContent="Confirm the matched registered profile to add them to this tree.";
    submit.disabled=false;
  }catch(error){errorHost.textContent=error.message;submit.disabled=false;}
}

async function confirmAddFamilyTreeMember(tree,selected) {
  const form=$("familyTreeAddMemberForm");
  if(!form?.dataset.targetUid)return;
  const errorHost=form.querySelector(".form-error");
  const button=form.querySelector("[data-family-add-confirm]");
  const role=form.elements.role.value==="Other / Custom Role"?form.elements.customRole.value.trim():form.elements.role.value;
  if(!role||role.length>40){errorHost.textContent="Enter a family role of 1–40 characters.";return;}
  button.disabled=true;errorHost.textContent="";
  try{
    await addFamilyTreeMember({
      treeId:tree.id,userId:form.dataset.targetUid,role,
      generation:Number(form.elements.generation.value),relatedTo:selected.uid,
      relationshipType:form.elements.relationshipType.value,
      actorId:currentUser.uid
    });
    toast(`@${form.dataset.targetHandle} added to this family tree`);
    await renderFamilyTreeDetail(tree.id);
  }catch(error){errorHost.textContent=error.message;button.disabled=false;}
}

async function saveFamilyTreeRole(event,tree,selected,owner) {
  event.preventDefault();
  const form=event.currentTarget;
  const errorHost=$("familyTreeRoleError");
  const role=form.elements.role.value==="Other / Custom Role"?form.elements.customRole.value.trim():form.elements.role.value;
  const generation=Number(form.elements.generation.value);
  const relatedTo=form.elements.relatedTo.value;
  const relationshipType=relatedTo?form.elements.relationshipType.value:"self";
  if(!role||role.length>40){errorHost.textContent="Enter a family role of 1–40 characters.";return;}
  if(relatedTo===selected.uid){errorHost.textContent="A person cannot connect to themselves.";return;}
  const submit=form.querySelector("button[type='submit']");
  submit.disabled=true;errorHost.textContent="";
  try{
    const memberRef=doc(db,"familyTrees",tree.id,"members",selected.uid);
    const treeRef=doc(db,"familyTrees",tree.id);
    await runTransaction(db,async transaction=>{
      const [treeSnapshot,memberSnapshot]=await Promise.all([transaction.get(treeRef),transaction.get(memberRef)]);
      if(!treeSnapshot.exists()||!memberSnapshot.exists())throw new Error("The member or tree is no longer available.");
      if(!owner&&selected.uid!==currentUser.uid)throw new Error("Only the selected member or tree creator can change this role.");
      if(relatedTo&&(!treeSnapshot.data().memberIds.includes(relatedTo)||!(await transaction.get(doc(db,"familyTrees",tree.id,"members",relatedTo))).exists())){
        throw new Error("Choose a member of this family tree.");
      }
      transaction.update(memberRef,{role,generation,relatedTo,relationshipType,updatedAt:serverTimestamp()});
    });
    await renderFamilyTreeDetail(tree.id);
  }catch(error){errorHost.textContent=error.message;submit.disabled=false;}
}

async function saveFamilyTreeEquation(event,tree) {
  event.preventDefault();
  const form=event.currentTarget;
  const errorHost=$("familyTreeEquationError");
  const leftUid=form.elements.leftMember.value;
  const rightUid=form.elements.rightMember.value;
  const relation=form.elements.relationship.value;
  const placement=familyEquationPlacement(relation);
  if(!placement){errorHost.textContent="Choose Mother, Father, Daughter, Son, Brother, or Sister.";return;}
  if(!leftUid||!rightUid){errorHost.textContent="Choose both family members.";return;}
  if(leftUid===rightUid){errorHost.textContent="Choose two different members.";return;}
  const submit=form.querySelector("button[type='submit']");
  submit.disabled=true;errorHost.textContent="";
  try{
    const treeRef=doc(db,"familyTrees",tree.id);
    const leftRef=doc(db,"familyTrees",tree.id,"members",leftUid);
    const rightRef=doc(db,"familyTrees",tree.id,"members",rightUid);
    await runTransaction(db,async transaction=>{
      const [treeSnapshot,leftSnapshot,rightSnapshot]=await Promise.all([
        transaction.get(treeRef),transaction.get(leftRef),transaction.get(rightRef)
      ]);
      if(!treeSnapshot.exists()||treeSnapshot.data().status!=="active"||!leftSnapshot.exists()||!rightSnapshot.exists()){
        throw new Error("The tree or selected members are no longer available.");
      }
      const latestTree=treeSnapshot.data();
      if(latestTree.creatorId!==currentUser.uid)throw new Error("Only the tree creator can arrange relationships.");
      if(!latestTree.memberIds.includes(leftUid)||!latestTree.memberIds.includes(rightUid)){
        throw new Error("Choose two current members of this family tree.");
      }
      const timestamp=serverTimestamp();
      const leftUpdate={role:placement.leftRole,generation:placement.leftGeneration,updatedAt:timestamp};
      const rightUpdate={generation:placement.rightGeneration,updatedAt:timestamp};
      if(placement.linkedMember==="right"){
        rightUpdate.relatedTo=leftUid;
        rightUpdate.relationshipType=placement.relationshipType;
      }else{
        leftUpdate.relatedTo=rightUid;
        leftUpdate.relationshipType=placement.relationshipType;
      }
      transaction.update(leftRef,leftUpdate);
      transaction.update(rightRef,rightUpdate);
    });
    toast(`${relation} relationship arranged on the tree`);
    await renderFamilyTreeDetail(tree.id);
  }catch(error){errorHost.textContent=error.message;submit.disabled=false;}
}

async function removeFamilyTreeMember(tree,userId) {
  const member=await getDoc(doc(db,"familyTrees",tree.id,"members",userId));
  if(!member.exists())return;
  const profile=await getDoc(doc(db,"publicProfiles",userId));
  const handle=profile.exists()?profile.data().handle:"this member";
  if(!confirm(`Remove @${handle} from this family tree? This will not affect their account or other family trees.`))return;
  try{
    await runTransaction(db,async transaction=>{
      const treeRef=doc(db,"familyTrees",tree.id);
      const memberRef=doc(db,"familyTrees",tree.id,"members",userId);
      const relatedSnapshot=await transaction.get(query(collection(db,"familyTrees",tree.id,"members"),where("relatedTo","==",userId)));
      const [treeSnapshot,memberSnapshot]=await Promise.all([transaction.get(treeRef),transaction.get(memberRef)]);
      if(!treeSnapshot.exists()||!memberSnapshot.exists())throw new Error("This membership is no longer available.");
      if(treeSnapshot.data().creatorId!==currentUser.uid)throw new Error("Only the tree creator can remove another member.");
      transaction.update(treeRef,{
        memberIds:treeSnapshot.data().memberIds.filter(id=>id!==userId),
        lastMembershipChange:{action:"remove",actorId:currentUser.uid,memberId:userId},
        updatedAt:serverTimestamp()
      });
      transaction.delete(memberRef);
      relatedSnapshot.docs.forEach(item=>transaction.update(item.ref,{relatedTo:"",relationshipType:"self",updatedAt:serverTimestamp()}));
    });
    toast("Member removed from this family tree");
    await renderFamilyTreeDetail(tree.id);
  }catch(error){toast("Could not remove this member: "+error.message);}
}

async function leaveFamilyTree(tree) {
  if(tree.creatorId===currentUser.uid){
    toast("Transfer ownership before leaving, or delete this family tree.");
    return;
  }
  if(!confirm(`Leave “${tree.name}”? This only removes you from this family tree.`))return;
  try{
    await runTransaction(db,async transaction=>{
      const treeRef=doc(db,"familyTrees",tree.id);
      const memberRef=doc(db,"familyTrees",tree.id,"members",currentUser.uid);
      const relatedSnapshot=await transaction.get(query(collection(db,"familyTrees",tree.id,"members"),where("relatedTo","==",currentUser.uid)));
      const [treeSnapshot,memberSnapshot]=await Promise.all([transaction.get(treeRef),transaction.get(memberRef)]);
      if(!treeSnapshot.exists()||!memberSnapshot.exists())throw new Error("Your membership is no longer available.");
      transaction.update(treeRef,{
        memberIds:treeSnapshot.data().memberIds.filter(id=>id!==currentUser.uid),
        lastMembershipChange:{action:"remove",actorId:currentUser.uid,memberId:currentUser.uid},
        updatedAt:serverTimestamp()
      });
      transaction.delete(memberRef);
      relatedSnapshot.docs.forEach(item=>transaction.update(item.ref,{relatedTo:"",relationshipType:"self",updatedAt:serverTimestamp()}));
    });
    location.hash="#family-trees";
  }catch(error){toast("Could not leave this family tree: "+error.message);}
}

function showFamilyPublicProfile(member) {
  const host=$("familyPublicProfilePanel");
  if(!host||!member)return;
  host.hidden=false;
  host.innerHTML=member.profile
    ?`<p class="eyebrow">Public Profile</p><strong>${escapeHtml(member.profile.displayName||"Mawaysu member")}</strong><p>@${escapeHtml(member.profile.handle||"")}</p>${member.profile.bio?`<p>${escapeHtml(member.profile.bio)}</p>`:""}`
    :`<p class="field-note">This account's public profile is no longer available.</p>`;
  host.scrollIntoView({block:"nearest",behavior:"smooth"});
}

async function saveFamilyTreeSettings(tree) {
  const errorHost=$("familyTreeSettingsError");
  errorHost.textContent="";
  const name=$("familyTreeSettingName").value.trim();
  if(!name){errorHost.textContent="Enter a tree name.";return;}
  try{
    await runTransaction(db,async transaction=>{
      const reference=doc(db,"familyTrees",tree.id);
      const snapshot=await transaction.get(reference);
      if(!snapshot.exists()||snapshot.data().creatorId!==currentUser.uid)throw new Error("Only the tree creator can update settings.");
      transaction.update(reference,{
        name,description:$("familyTreeSettingDescription").value.trim(),
        coverStyle:$("familyTreeCoverStyle").value,coverSymbol:$("familyTreeCoverSymbol").value,
        joinPolicy:$("familyTreeJoinPolicy").value,
        updatedAt:serverTimestamp()
      });
    });
    toast("Family Tree settings saved");
    await renderFamilyTreeDetail(tree.id);
  }catch(error){errorHost.textContent="Could not save settings: "+error.message;}
}

async function copyFamilyTreeInvite(code) {
  try{
    await navigator.clipboard.writeText(code);
    toast("Invitation code copied");
  }catch(error){toast("Could not copy the invitation code: "+error.message);}
}

async function shareFamilyTreeInvite(tree) {
  const text=`Join my Mawaysu family tree “${tree.name}” with code ${tree.inviteCode}.`;
  try{
    if(navigator.share)await navigator.share({title:`${tree.name} · Mawaysu`,text,url:`${location.origin}${location.pathname}#family-trees?join=${encodeURIComponent(tree.inviteCode)}`});
    else await navigator.clipboard.writeText(`${text} ${location.origin}${location.pathname}#family-trees?join=${encodeURIComponent(tree.inviteCode)}`);
  }catch(error){
    if(error.name!=="AbortError")toast("Could not share the invitation: "+error.message);
  }
}

async function regenerateFamilyTreeInvite(tree) {
  if(!confirm("Create a new invitation code? The current code will stop working immediately."))return;
  try{
    let regenerated=false;
    for(let attempt=0;attempt<5&&!regenerated;attempt++){
      const nextCode=familyTreeInviteCode();
      const nextInviteRef=doc(db,"familyTreeInvites",nextCode);
      const oldInviteRef=doc(db,"familyTreeInvites",tree.inviteCode);
      regenerated=await runTransaction(db,async transaction=>{
        const [collision,treeSnapshot]=await Promise.all([transaction.get(nextInviteRef),transaction.get(doc(db,"familyTrees",tree.id))]);
        if(collision.exists())return false;
        if(!treeSnapshot.exists()||treeSnapshot.data().creatorId!==currentUser.uid)throw new Error("Only the tree creator can regenerate its invitation.");
        transaction.set(nextInviteRef,{treeId:tree.id,createdBy:currentUser.uid,createdAt:serverTimestamp()});
        transaction.delete(oldInviteRef);
        transaction.update(doc(db,"familyTrees",tree.id),{inviteCode:nextCode,updatedAt:serverTimestamp()});
        return true;
      });
    }
    if(!regenerated)throw new Error("Could not reserve a new unique invitation code.");
    toast("A new family invitation code is active");
    await renderFamilyTreeDetail(tree.id);
  }catch(error){toast("Could not regenerate the code: "+error.message);}
}

async function transferFamilyTreeOwner(tree,members) {
  const nextOwnerId=$("familyTreeNewOwner").value;
  if(!nextOwnerId){toast("Choose a current member to receive ownership.");return;}
  const nextOwner=members.find(member=>member.uid===nextOwnerId);
  const profile=nextOwner?await getDoc(doc(db,"publicProfiles",nextOwnerId)):null;
  const handle=profile?.exists()?profile.data().handle:"this member";
  if(!confirm(`Transfer ownership of “${tree.name}” to @${handle}? You will remain a member.`))return;
  try{
    await runTransaction(db,async transaction=>{
      const reference=doc(db,"familyTrees",tree.id);
      const snapshot=await transaction.get(reference);
      if(!snapshot.exists()||snapshot.data().creatorId!==currentUser.uid||!snapshot.data().memberIds.includes(nextOwnerId)){
        throw new Error("Ownership can only be transferred to a current member.");
      }
      transaction.update(reference,{creatorId:nextOwnerId,updatedAt:serverTimestamp()});
    });
    toast("Family Tree ownership transferred");
    await renderFamilyTreeDetail(tree.id);
  }catch(error){toast("Could not transfer ownership: "+error.message);}
}

async function deleteFamilyTree(tree) {
  if(!confirm(`Delete “${tree.name}” for all members? This permanently removes the tree and its family roles.`))return;
  if(!confirm("This cannot be undone. Delete this Family Tree?"))return;
  try{
    const members=await getDocs(collection(db,"familyTrees",tree.id,"members"));
    const requests=await getDocs(collection(db,"familyTrees",tree.id,"joinRequests"));
    const references=[
      ...members.docs.filter(item=>item.id!==currentUser.uid).map(item=>item.ref),
      ...requests.docs.map(item=>item.ref)
    ];
    for(let index=0;index<references.length;index+=350){
      const batch=writeBatch(db);
      references.slice(index,index+350).forEach(reference=>batch.delete(reference));
      await batch.commit();
    }
    const finalBatch=writeBatch(db);
    finalBatch.delete(doc(db,"familyTrees",tree.id,"members",currentUser.uid));
    finalBatch.delete(doc(db,"familyTreeInvites",tree.inviteCode));
    finalBatch.delete(doc(db,"familyTrees",tree.id));
    await finalBatch.commit();
    toast("Family Tree deleted");
    if(familyTreeRouteId())location.hash="#family-trees";
    else await loadMyFamilyTrees();
  }catch(error){toast("Could not delete the Family Tree: "+error.message);}
}

async function reviewFamilyTreeJoinRequest(tree,userId,approve) {
  try{
    if(approve){
      const requestSnapshot=await getDoc(doc(db,"familyTrees",tree.id,"joinRequests",userId));
      if(!requestSnapshot.exists()||requestSnapshot.data().state!=="pending")throw new Error("This join request is no longer pending.");
      const request=requestSnapshot.data();
      await addFamilyTreeMember({
        treeId:tree.id,userId,role:"Cousin",generation:3,relatedTo:"",
        actorId:currentUser.uid,joinRequest:true
      });
      toast("Join request approved");
    }else{
      await runTransaction(db,async transaction=>{
        const requestRef=doc(db,"familyTrees",tree.id,"joinRequests",userId);
        const snapshot=await transaction.get(requestRef);
        if(!snapshot.exists()||snapshot.data().state!=="pending")throw new Error("This join request is no longer pending.");
        transaction.update(requestRef,{state:"declined",reviewedAt:serverTimestamp()});
      });
      toast("Join request declined");
    }
    await renderFamilyTreeDetail(tree.id);
  }catch(error){toast("Could not review the join request: "+error.message);}
}

function familyTreeSvg(tree,members,layout,theme,transparent) {
  const cards=members.map(member=>{
    const position=layout.positions.get(member.uid);
    const profile=member.profile;
    const username=profile?.handle?`@${profile.handle}`:"Former member";
    const avatar=profile?.avatarSymbol||profile?.displayName?.[0]?.toUpperCase()||"🌿";
    const role=member.role||"Family member";
    return `<g transform="translate(${position.x} ${position.y})"><rect width="${position.width}" height="142" rx="18" fill="#281d29" stroke="${theme.accent}" stroke-width="2"/><circle cx="${position.width/2}" cy="38" r="25" fill="#493549"/><text x="${position.width/2}" y="46" text-anchor="middle" font-size="24" fill="#fff8f1">${escapeHtml(avatar)}</text><text x="${position.width/2}" y="82" text-anchor="middle" font-family="Arial,sans-serif" font-size="15" font-weight="700" fill="#fff8f1">${escapeHtml(username)}</text><text x="${position.width/2}" y="108" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" fill="${theme.leaf}">${escapeHtml(role)}</text>${member.uid===tree.creatorId?`<text x="${position.width/2}" y="128" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" fill="#e7d9bb">Tree creator</text>`:""}</g>`;
  }).join("");
  const edges=layout.edges.map(edge=>`<path d="${edge.path}" fill="none" stroke="${theme.leaf}" stroke-width="4" stroke-linecap="round" opacity=".82"/>`).join("");
  const trunk=`<path d="M ${layout.width/2} 8 C ${layout.width/2-34} ${layout.height*.35}, ${layout.width/2+38} ${layout.height*.65}, ${layout.width/2} ${layout.height-10}" fill="none" stroke="${theme.accent}" stroke-width="9" stroke-linecap="round" opacity=".46"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width*2}" height="${layout.height*2}" viewBox="0 0 ${layout.width} ${layout.height}"><defs><linearGradient id="background" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${theme.background}"/><stop offset="1" stop-color="#24192a"/></linearGradient></defs>${transparent?"":`<rect width="100%" height="100%" fill="url(#background)"/>`}<text x="${layout.width/2}" y="32" text-anchor="middle" font-family="Georgia,serif" font-size="26" font-weight="700" fill="#fff8f1">${escapeHtml(tree.name)}</text>${trunk}${edges}${cards}<text x="${layout.width/2}" y="${layout.height-10}" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" fill="#d2c6d0">Mawaysu Family Trees · a playful chosen family</text></svg>`;
}

async function downloadFamilyTree(tree,members,layout,theme) {
  const transparent=$("familyTreeTransparent").checked;
  try{
    const svg=familyTreeSvg(tree,members,layout,theme,transparent);
    const imageUrl=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml;charset=utf-8"}));
    const image=new Image();
    image.onload=()=>{
      const canvas=document.createElement("canvas");
      canvas.width=layout.width*2;canvas.height=layout.height*2;
      const context=canvas.getContext("2d");
      context.drawImage(image,0,0,canvas.width,canvas.height);
      URL.revokeObjectURL(imageUrl);
      canvas.toBlob(blob=>{
        if(!blob){toast("Could not create the PNG image.");return;}
        const link=document.createElement("a");
        link.href=URL.createObjectURL(blob);
        link.download=`${(tree.name||"family-tree").toLowerCase().replace(/[^a-z0-9]+/g,"-")}.png`;
        link.click();
        window.setTimeout(()=>URL.revokeObjectURL(link.href),1000);
      },"image/png");
    };
    image.onerror=()=>{URL.revokeObjectURL(imageUrl);toast("Could not render the family tree image.");};
    image.src=imageUrl;
  }catch(error){toast("Could not download the family tree: "+error.message);}
}

function handleConnectionSearchInput(event) {
  const input=event.currentTarget;
  const suggestions=$("connectionHandleSuggestions");
  const term=input.value.trim().replace(/^@/,"").toLowerCase();
  const revision=++connectionSearchRevision;
  clearTimeout(connectionSearchTimer);
  suggestions.replaceChildren();
  suggestions.hidden=true;
  input.setAttribute("aria-expanded","false");
  if(term.length<2||!/^[a-z0-9._-]+$/.test(term))return;
  connectionSearchTimer=setTimeout(()=>loadConnectionUsernameSuggestions(term,revision),220);
}

async function loadConnectionUsernameSuggestions(term,revision) {
  const suggestions=$("connectionHandleSuggestions");
  if(!suggestions)return;
  try{
    const prefixes=[...new Set([term,...term.slice(0,2)])];
    const snapshots=await Promise.all(prefixes.map(prefix=>getDocs(query(
      collection(db,"usernames"),
      where("username",">=",prefix),
      where("username","<=",prefix+"\uf8ff"),
      orderBy("username"),
      limit(25)
    ))));
    if(revision!==connectionSearchRevision||$("connectionHandleInput").value.trim().replace(/^@/,"").toLowerCase()!==term)return;
    const candidates=new Map();
    snapshots.forEach(snapshot=>snapshot.docs.forEach(item=>{
      const profile=publicProfile(item);
      if(profile.uid!==currentUser.uid)candidates.set(profile.handle,profile);
    }));
    const matches=[...candidates.values()]
      .map(profile=>({profile,rank:usernameSuggestionRank(term,profile.handle)}))
      .filter(item=>Number.isFinite(item.rank))
      .sort((left,right)=>left.rank-right.rank||left.profile.handle.localeCompare(right.profile.handle))
      .slice(0,8);
    suggestions.innerHTML=matches.length
      ?matches.map(({profile})=>`<button type="button" class="connection-handle-suggestion" role="option" data-connection-handle="${escapeHtml(profile.handle)}">@${escapeHtml(profile.handle)}</button>`).join("")
      :`<p class="field-note">No close username matches. You can still search the exact handle.</p>`;
    suggestions.hidden=false;
    $("connectionHandleInput").setAttribute("aria-expanded","true");
    suggestions.querySelectorAll("[data-connection-handle]").forEach(button=>button.addEventListener("click",()=>{
      $("connectionHandleInput").value=button.dataset.connectionHandle;
      suggestions.hidden=true;
      $("connectionHandleInput").setAttribute("aria-expanded","false");
      $("connectionSearchForm").requestSubmit();
    }));
  }catch(error){
    if(revision!==connectionSearchRevision)return;
    suggestions.innerHTML=`<p class="form-error">Could not load username suggestions: ${escapeHtml(error.message)}</p>`;
    suggestions.hidden=false;
    $("connectionHandleInput").setAttribute("aria-expanded","true");
  }
}

function usernameSuggestionRank(term,handle) {
  if(handle.startsWith(term))return 0;
  if(handle.includes(term))return 1;
  const maxDistance=term.length>=6?2:1;
  let best=maxDistance+1;
  for(let start=0;start<handle.length;start++){
    for(const size of new Set([Math.max(1,term.length-1),term.length,term.length+1])){
      const distance=editDistance(term,handle.slice(start,start+size));
      if(distance<best)best=distance;
      if(best===0)return 2;
    }
  }
  return best<=maxDistance?2+best:Number.POSITIVE_INFINITY;
}

function editDistance(left,right) {
  let previous=Array.from({length:right.length+1},(_,index)=>index);
  for(let row=1;row<=left.length;row++){
    const current=[row];
    for(let column=1;column<=right.length;column++){
      current[column]=Math.min(
        current[column-1]+1,
        previous[column]+1,
        previous[column-1]+(left[row-1]===right[column-1]?0:1)
      );
    }
    previous=current;
  }
  return previous[right.length];
}

async function refreshConnections() {
  const uid = currentUser.uid;
  const [requestSnapshot, connectionSnapshot, shareSnapshot, publicationSnapshot] = await Promise.all([
    getDocs(query(socialCollections.requests, where("participantIds", "array-contains", uid))),
    getDocs(query(socialCollections.connections, where("memberIds", "array-contains", uid))),
    getDocs(query(socialCollections.shares, where("participantIds", "array-contains", uid))),
    getDocs(query(socialCollections.publications, orderBy("updatedAt", "desc"), limit(24)))
  ]);
  const requests = requestSnapshot.docs.map(item=>({id:item.id,...item.data()}));
  const connections = connectionSnapshot.docs.map(item=>({id:item.id,...item.data()}));
  const shares = shareSnapshot.docs.map(item=>({id:item.id,...item.data()}));
  connectionShares=shares;
  const publications = publicationSnapshot.docs.map(item=>({id:item.id,...item.data()}));
  renderConnectionRequests(requests);
  renderConnectionList(connections);
  renderAffirmationInbox(shares);
  renderCommunityAffirmations(publications);
}

async function findConnectionProfile(event) {
  event.preventDefault();
  const result = $("connectionSearchResult");
  const handle = $("connectionHandleInput").value.trim().replace(/^@/, "").toLowerCase();
  if (!/^[a-z0-9._-]{3,20}$/.test(handle)) {
    result.innerHTML = `<p class="form-error">Enter a username of 3–20 letters, numbers, periods, underscores, or hyphens.</p>`;
    return;
  }
  if (!state.profile.publicHandle) {
    result.innerHTML = `<p class="form-error">Set your username in Profile &amp; settings before sending connection requests.</p>`;
    return;
  }
  if (handle === state.profile.publicHandle) {
    result.innerHTML = `<p class="form-error">That is your own username.</p>`;
    return;
  }
  const submitButton=$("connectionSearchForm").querySelector("button[type='submit']");
  submitButton.disabled=true;
  result.innerHTML=`<p class="field-note" role="status">Looking for @${escapeHtml(handle)}…</p>`;
  try {
    const snapshot = await getDoc(doc(db, "usernames", handle));
    if (!snapshot.exists()) {
      result.innerHTML = `<p>No profile was found for @${escapeHtml(handle)}.</p>`;
      return;
    }
    const profile = publicProfile(snapshot);
    if (profile.uid === currentUser.uid) {
      result.innerHTML = `<p>That is your own username.</p>`;
      return;
    }
    const [connectionSnapshot, requestSnapshot] = await Promise.all([
      getDocs(query(socialCollections.connections, where("memberIds", "array-contains", currentUser.uid))),
      getDocs(query(socialCollections.requests, where("participantIds", "array-contains", currentUser.uid)))
    ]);
    const alreadyConnected = connectionSnapshot.docs.some(item=>item.data().memberIds.includes(profile.uid));
    const requests=requestSnapshot.docs.map(item=>item.data());
    const request=requests.find(item=>item.senderId===currentUser.uid&&item.recipientId===profile.uid)||null;
    const incoming=requests.find(item=>item.senderId===profile.uid&&item.recipientId===currentUser.uid)||null;
    result.innerHTML = `<article class="public-profile"><p class="eyebrow">Public profile</p><h3>${escapeHtml(profile.displayName)}</h3><p class="profile-handle">@${escapeHtml(profile.handle)}</p>${profile.bio?`<p>${escapeHtml(profile.bio)}</p>`:""}${alreadyConnected?`<p class="field-note">You are already connected.</p>`:request?.state==="pending"?`<p class="field-note">Your request is pending.</p>`:request?.state==="accepted"?`<p class="field-note">This person is already connected.</p>`:request?.state==="declined"?`<p class="field-note">Your previous request was declined.</p>`:incoming?.state==="pending"?`<p class="field-note">This person has already sent you a request. Review it in Connection requests.</p>`:`<button id="sendConnectionRequestBtn" class="primary-button" type="button">Send connection request</button>`}</article>`;
    $("sendConnectionRequestBtn")?.addEventListener("click",()=>sendConnectionRequest(profile));
  } catch (error) {
    result.innerHTML = `<p class="form-error">Could not look up that profile: ${escapeHtml(error.message)}</p>`;
  } finally {
    submitButton.disabled=false;
  }
}

async function sendConnectionRequest(profile) {
  const sender = {
    uid: currentUser.uid,
    handle: state.profile.publicHandle,
    displayName: state.profile.displayName || currentUser.displayName || "Mawaysu member",
    bio: state.profile.publicBio || ""
  };
  const recipient = socialProfile(profile);
  const requestId = `${sender.uid}_${recipient.uid}`;
  const request = {
    senderId: sender.uid,
    recipientId: recipient.uid,
    participantIds: [sender.uid, recipient.uid],
    senderProfile: sender,
    recipientProfile: recipient,
    state: "pending",
    createdAt: serverTimestamp()
  };
  try {
    await setDoc(doc(db, "connectionRequests", requestId), request);
    toast("Connection request sent");
    $("connectionSearchResult").innerHTML = `<p class="field-note">Your request to @${escapeHtml(recipient.handle)} was sent.</p>`;
    await refreshConnections();
  } catch (error) {
    toast("Could not send request: " + error.message);
  }
}

function renderConnectionRequests(requests) {
  const incoming = requests.filter(item=>item.recipientId===currentUser.uid && item.state==="pending");
  const outgoing = requests.filter(item=>item.senderId===currentUser.uid && item.state==="pending");
  $("connectionRequestsList").innerHTML = incoming.length || outgoing.length
    ? `${incoming.map(item=>`<article class="social-item"><h3>${escapeHtml(item.senderProfile.displayName)}</h3><p>@${escapeHtml(item.senderProfile.handle)}</p>${item.senderProfile.bio?`<p>${escapeHtml(item.senderProfile.bio)}</p>`:""}<div class="social-actions"><button class="primary-button" data-accept-request="${item.id}">Accept</button><button class="secondary-button" data-decline-request="${item.id}">Decline</button></div></article>`).join("")}${outgoing.map(item=>`<p class="field-note">Request sent to @${escapeHtml(item.recipientProfile.handle)} · awaiting response</p>`).join("")}`
    : `<p class="field-note">No connection requests yet.</p>`;
  document.querySelectorAll("[data-accept-request]").forEach(button=>button.addEventListener("click",()=>respondToConnectionRequest(button.dataset.acceptRequest,true)));
  document.querySelectorAll("[data-decline-request]").forEach(button=>button.addEventListener("click",()=>respondToConnectionRequest(button.dataset.declineRequest,false)));
}

async function respondToConnectionRequest(requestId, accept) {
  try {
    const reference = doc(db, "connectionRequests", requestId);
    const snapshot = await getDoc(reference);
    if (!snapshot.exists() || snapshot.data().recipientId !== currentUser.uid || snapshot.data().state !== "pending") {
      throw new Error("This request is no longer available.");
    }
    const request = snapshot.data();
    const batch = writeBatch(db);
    batch.update(reference, {state:accept?"accepted":"declined", updatedAt:serverTimestamp()});
    if (accept) {
      const connectionId = requestId;
      batch.set(doc(db, "connections", connectionId), {
        requestId,
        memberIds: request.participantIds,
        memberProfiles: [request.senderProfile, request.recipientProfile],
        createdAt: serverTimestamp()
      });
    }
    await batch.commit();
    toast(accept?"Connection accepted":"Request declined");
    await refreshConnections();
  } catch (error) {
    toast("Could not update request: " + error.message);
  }
}

function renderConnectionList(connections) {
  $("connectionsList").innerHTML = connections.length
    ? connections.map(connection=>{
      const friend = connection.memberProfiles.find(profile=>profile.uid!==currentUser.uid);
      return `<article class="social-item"><h3>${escapeHtml(friend?.displayName||"Mawaysu member")}</h3><p>@${escapeHtml(friend?.handle||"")}</p>${friend?.bio?`<p>${escapeHtml(friend.bio)}</p>`:""}<div class="social-actions"><button class="secondary-button" data-send-affirmation="${escapeHtml(friend?.uid||"")}" data-connection-id="${connection.id}">Send today's affirmation</button><button class="text-button" data-remove-connection="${connection.id}" data-request-id="${connection.requestId}">Remove connection</button></div></article>`;
    }).join("")
    : `<p class="field-note">Accepted connections will appear here. You can share only curated affirmations with them.</p>`;
  document.querySelectorAll("[data-send-affirmation]").forEach(button=>button.addEventListener("click",()=>sendAffirmation(button.dataset.connectionId,button.dataset.sendAffirmation)));
  document.querySelectorAll("[data-remove-connection]").forEach(button=>button.addEventListener("click",()=>removeConnection(button.dataset.connectionId,button.dataset.requestId)));
}

async function removeConnection(connectionId, requestId) {
  if (!confirm("Remove this connection? You will no longer be able to send affirmations to each other; previously received affirmations remain in your inbox.")) return;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db,"connections",connectionId));
    batch.delete(doc(db,"connectionRequests",requestId));
    await batch.commit();
    toast("Connection removed");
    await refreshConnections();
  } catch(error) {
    toast("Could not remove connection: " + error.message);
  }
}

async function sendAffirmation(connectionId, recipientId) {
  const affirmation = todayAffirmation();
  const sentOn=localDateKey();
  const share = {
    senderId: currentUser.uid,
    recipientId,
    participantIds: [currentUser.uid, recipientId],
    connectionId,
    affirmationId: affirmation.id,
    sentOn,
    createdAt: serverTimestamp()
  };
  try {
    const shareId = `${connectionId}_${currentUser.uid}_${recipientId}_${sentOn}`;
    const shareRef=doc(db,"affirmationShares",shareId);
    if(connectionShares.some(item=>item.senderId===currentUser.uid&&item.recipientId===recipientId&&item.sentOn===sentOn)){
      toast("You have already sent today's affirmation to this connection.");
      return;
    }
    await setDoc(shareRef, share);
    toast("Affirmation sent");
    await refreshConnections();
  } catch (error) {
    toast("Could not send affirmation: " + error.message);
  }
}

function renderAffirmationInbox(shares) {
  const received = shares.filter(item=>item.recipientId===currentUser.uid)
    .sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0)).slice(0,8);
  $("affirmationInbox").innerHTML = `<h3>Affirmations sent to you</h3>${received.length?received.map(item=>{
    const affirmation = socialAffirmations.find(value=>value.id===item.affirmationId);
    const dismiss=`<button type="button" class="text-button" data-dismiss-affirmation="${escapeHtml(item.id)}">Dismiss</button>`;
    return affirmation?`<article class="affirmation-inbox-item"><blockquote class="inbox-affirmation">“${escapeHtml(affirmation.text)}”<cite>From a connection · ${escapeHtml(item.sentOn||"")}</cite></blockquote>${dismiss}</article>`:`<article class="affirmation-inbox-item"><p class="field-note">An affirmation from a connection is unavailable.</p>${dismiss}</article>`;
  }).join(""):`<p class="field-note">Affirmations from your connections will appear here.</p>`}`;
  document.querySelectorAll("[data-dismiss-affirmation]").forEach(button=>button.addEventListener("click",async()=>{
    button.disabled=true;
    try{
      await deleteDoc(doc(db,"affirmationShares",button.dataset.dismissAffirmation));
      toast("Affirmation dismissed");
      await refreshConnections();
    }catch(error){
      button.disabled=false;
      toast("Could not dismiss this affirmation: "+error.message);
    }
  }));
}

function renderCommunityAffirmations(publications) {
  $("communityAffirmations").innerHTML = publications.length
    ? publications.map(item=>{
      const affirmation = socialAffirmations.find(value=>value.id===item.affirmationId);
      return affirmation?`<article class="community-item"><p class="eyebrow">@${escapeHtml(item.username||"member")} · ${escapeHtml(item.displayName||"Mawaysu member")}</p><blockquote>“${escapeHtml(affirmation.text)}”</blockquote>${item.authorId===currentUser.uid?`<button class="text-button" data-delete-publication="${item.id}">Remove my publication</button>`:""}</article>`:"";
    }).join("")
    : `<p class="field-note">No affirmations have been published yet.</p>`;
  document.querySelectorAll("[data-delete-publication]").forEach(button=>button.addEventListener("click",async()=>{
    try { await deleteDoc(doc(db,"publicAffirmations",button.dataset.deletePublication)); toast("Publication removed"); await refreshConnections(); }
    catch(error) { toast("Could not remove publication: " + error.message); }
  }));
}

async function publishAffirmation() {
  if (!state.profile.publicHandle) {
    toast("Set your username in Profile & settings before publishing");
    return;
  }
  const affirmation = todayAffirmation();
  try {
    await setDoc(doc(db,"publicAffirmations",currentUser.uid),{
      authorId:currentUser.uid,
      username:state.profile.publicHandle,
      displayName:state.profile.displayName||currentUser.displayName||"Mawaysu member",
      affirmationId:affirmation.id,
      updatedAt:serverTimestamp()
    });
    toast("Affirmation published to the community");
    await refreshConnections();
  } catch(error) {
    toast("Could not publish affirmation: " + error.message);
  }
}

function appAnalysisRoute(view) {
  const appRoutes = {
    resultPage:"#archetype",
    colorAnalysisPage:"#color-analysis",
    roomAnalysisPage:"#room-analysis"
  };
  return appRoutes[view] || "#assessment";
}

function renderAssessment() {
  let progress={};
  try{
    const stored=JSON.parse(readPrivateLocalData("quizProgress")||"{}");
    if(stored&&typeof stored==="object"&&!Array.isArray(stored))progress=stored;
  }catch{}
  const hasProgress=progress.route==="quiz"&&Number.isInteger(progress.index)
    &&progress.index>0&&progress.index<assessmentQuestions.length&&Array.isArray(progress.answers);
  routeContent.innerHTML=`${pageHeading("45 questions · about 2 minutes","To know you, take this test.","This reflective activity connects your answers to an archetype, a colour palette, and room suggestions. It is not a clinical assessment or a permanent identity.")}
    <section class="assessment-start panel">
      <p>There are no right or wrong answers. Choose the response that feels closest to you today; you can retake the quiz whenever you like.</p>
      <button id="startAssessmentBtn" class="primary-button">${hasProgress?"Continue the quiz":"Start the quiz"}</button>
      ${hasProgress?`<button id="restartAssessmentBtn" class="secondary-button" type="button">Start over</button>`:""}
      ${state.profile.archetypeTopThree?.length?`<a class="secondary-button" href="#profile">Return to Profile</a>`:""}
    </section>`;
  $("startAssessmentBtn").addEventListener("click",()=>{
    if(!hasProgress){
      quizIndex=0;
      quizScore=0;
      quizAnswers=[];
      removePrivateLocalData("quizProgress");
    }
    location.hash="quiz";
  });
  $("restartAssessmentBtn")?.addEventListener("click",()=>{
    quizIndex=0;quizScore=0;quizAnswers=[];
    removePrivateLocalData("quizProgress");
    location.hash="quiz";
  });
}

function renderQuiz() {
  let savedProgress={};
  try{
    const stored=JSON.parse(readPrivateLocalData("quizProgress")||"{}");
    if(stored&&typeof stored==="object"&&!Array.isArray(stored))savedProgress=stored;
  }catch{}
  if(savedProgress.route==="quiz"&&Number.isInteger(savedProgress.index)&&savedProgress.index>=0&&savedProgress.index<assessmentQuestions.length){
    quizIndex=savedProgress.index;
    quizAnswers=Array.isArray(savedProgress.answers)
      ?savedProgress.answers.slice(0,assessmentQuestions.length)
      :[];
  }
  if(!Number.isInteger(quizIndex)||quizIndex<0||quizIndex>=assessmentQuestions.length){
    quizIndex=0;
    quizAnswers=[];
  }
  const progress=Math.round((quizIndex/assessmentQuestions.length)*100);
  routeContent.innerHTML=`${pageHeading("Self-discovery","Archetype Quiz","Choose one response for each question. Your answers are used to calculate your reflective result.")}
    <section class="panel quiz-panel">
      <div class="quiz-progress" role="progressbar" aria-label="Quiz progress" aria-valuenow="${quizIndex}" aria-valuemin="0" aria-valuemax="${assessmentQuestions.length}"><span style="width:${progress}%"></span></div>
      <p class="field-note">Question ${quizIndex+1} of ${assessmentQuestions.length}</p>
      <h2 id="assessmentQuestion">${escapeHtml(assessmentQuestions[quizIndex])}</h2>
      <div class="assessment-choices">${assessmentAnswerOptions[quizIndex].map((label,index)=>`<button type="button" class="assessment-choice" data-assessment-choice="${index}">${escapeHtml(label)}</button>`).join("")}</div>
      <div class="quiz-controls"><button id="previousQuestionBtn" class="secondary-button" type="button" ${quizIndex===0?"disabled":""}>Previous</button><button id="leaveQuizBtn" class="text-button" type="button">Save and leave</button></div>
    </section>`;
  document.querySelectorAll("[data-assessment-choice]").forEach(button=>button.addEventListener("click",()=>{
    quizAnswers[quizIndex]=assessmentChoiceScores[Number(button.dataset.assessmentChoice)];
    quizIndex+=1;
    if(quizIndex>=assessmentQuestions.length){completeAssessment();return;}
    storePrivateLocalData("quizProgress",JSON.stringify({route:"quiz",index:quizIndex,answers:quizAnswers}));
    renderQuiz();
  }));
  $("previousQuestionBtn").addEventListener("click",()=>{
    if(quizIndex===0)return;
    quizIndex-=1;
    storePrivateLocalData("quizProgress",JSON.stringify({route:"quiz",index:quizIndex,answers:quizAnswers}));
    renderQuiz();
  });
  $("leaveQuizBtn").addEventListener("click",()=>location.hash="assessment");
}

async function completeAssessment() {
  const firstUnanswered=assessmentQuestions.findIndex((_,index)=>
    !Number.isInteger(quizAnswers[index])||quizAnswers[index]<0||quizAnswers[index]>3
  );
  if(firstUnanswered>=0){
    quizIndex=firstUnanswered;
    toast("Please answer every question before viewing your result.");
    renderQuiz();
    return;
  }
  const userId=currentUser.uid;
  quizScore=quizAnswers.reduce((total,value)=>total+(Number.isInteger(value)?value:0),0);
  const score=Math.round(quizScore/(assessmentQuestions.length*3)*100);
  const archetype=assessmentArchetypes.reduce((closest,item,index)=>{
    return Math.abs(score-(index*5+2.5))<Math.abs(score-(closest.index*5+2.5))?{...item,index}:closest;
  },{...assessmentArchetypes[0],index:0});
  const result={name:archetype[0],desc:archetype[1]};
  const archetypeTopThree=[result];
  state.profile={...state.profile,archetypeTopThree,archetypeScore:String(score),onboardingComplete:true};
  storePrivateLocalData("archetypeTopThree",JSON.stringify(archetypeTopThree));
  storePrivateLocalData("archetypeScore",String(score));
  removePrivateLocalData("quizProgress");
  quizIndex=0;
  quizAnswers=[];
  quizScore=0;
  let resultSaved=false;
  try{
    await setDoc(doc(db,"users",userId),{
      archetypeTopThree,archetypeScore:String(score),onboardingComplete:true,updatedAt:serverTimestamp()
    },{merge:true});
    resultSaved=true;
  }catch(error){
    toast("Your result is ready, but could not be saved to your account: "+error.message);
  }
  if(resultSaved){
    try { await recordDailyWritingActivity(userId); }
    catch(error) { console.error("Your assessment result was saved, but the daily writing streak could not be updated.",error); }
  }
  location.hash="archetype";
}

function renderArchetypeResult() {
  let saved=state.profile.archetypeTopThree;
  if(!Array.isArray(saved)||!saved.length){
    try{saved=JSON.parse(readPrivateLocalData("archetypeTopThree")||"[]");}catch{saved=[];}
  }
  const archetype=saved[0];
  if(!archetype){routeContent.innerHTML=`${pageHeading("Self-discovery","Your archetype","Take the reflection quiz to see your result.")}<a class="primary-button" href="#assessment">Start the quiz</a>`;return;}
  const details=(archetype.desc||"").split("\n").map(line=>line.split(": "));
  const scoreValue=state.profile.archetypeScore??readPrivateLocalData("archetypeScore");
  const score=scoreValue===null||scoreValue===""?null:Number(scoreValue);
  const palette=score===null?null:savedColorProfiles.find(item=>score>=item.range[0]&&score<=item.range[1]);
  const colors=palette?.core||["#173d32","#b7c8a9","#f2c14e","#65445f","#df8165"];
  const mantra=(details.find(item=>item[0]==="Mantra")?.[1]||"").replace(/^['"]|['"]$/g,"");
  const profileDetails=details.filter(item=>item.length>1&&item[0]!=="Mantra");
  const symbol=archetype.name.trim().split(/\s+/)[0];
  routeContent.innerHTML=`${pageHeading("Your reflection","Meet your archetype","A thoughtful snapshot of patterns in your answers—an invitation to reflect, not a diagnosis or a fixed identity.")}
    <section class="archetype-experience">
      <article class="archetype-reveal-card" style="--archetype-a:${colors[0]};--archetype-b:${colors[1]};--archetype-c:${colors[2]};--archetype-d:${colors[3]};--archetype-e:${colors[4]}">
        <div class="archetype-reveal-orb" aria-hidden="true"><span>${escapeHtml(symbol)}</span></div>
        <p class="eyebrow">A reflection to carry with you</p>
        <h2>${escapeHtml(archetype.name)}</h2>
        ${mantra?`<blockquote>“${escapeHtml(mantra)}”</blockquote>`:""}
        <div class="archetype-reveal-swatches" aria-label="Colours from your reflection">${colors.map(color=>`<span style="--swatch-color:${color}" aria-label="${color}"></span>`).join("")}</div>
      </article>
      <section class="archetype-result-details panel" aria-labelledby="archetypeDetailsHeading">
        <p class="eyebrow">A few things to notice</p><h2 id="archetypeDetailsHeading">${escapeHtml(archetype.name)}</h2>
        <dl>${profileDetails.map(item=>`<div><dt>${escapeHtml(item[0])}</dt><dd>${escapeHtml(item.slice(1).join(": "))}</dd></div>`).join("")}</dl>
        <p class="field-note">Your result is private to your account. It is not a clinical assessment, a prediction, or a label you have to keep.</p>
      </section>
      <section class="archetype-share-section panel">
        <div><p class="eyebrow">Keep or share your reflection</p><h2>Your archetype share card</h2><p>Create a card with your archetype and mantra. Sharing is optional; the card does not include your answers or account details.</p></div>
        <article class="archetype-share-card" id="archetypeShareCard" style="--archetype-a:${colors[0]};--archetype-b:${colors[1]};--archetype-c:${colors[2]};--archetype-d:${colors[3]};--archetype-e:${colors[4]}" aria-label="Preview of your archetype share card">
          <div class="share-card-brand"><span class="share-card-mark">M</span><span>Mawaysu</span><small>KNOW YOURSELF</small></div>
          <div class="share-card-orb" aria-hidden="true">${escapeHtml(symbol)}</div>
          <p class="share-card-label">MY REFLECTION</p><h3>${escapeHtml(archetype.name)}</h3>
          ${mantra?`<blockquote>“${escapeHtml(mantra)}”</blockquote>`:""}
          <div class="share-card-colors" aria-label="Palette">${colors.map(color=>`<span style="--swatch-color:${color}"></span>`).join("")}</div>
          <small class="share-card-footer">A starting point for reflection · mawaysu.web.app</small>
        </article>
        <div class="share-card-actions"><button id="downloadArchetypeCardBtn" class="secondary-button" type="button">Download share card</button><button id="shareArchetypeCardBtn" class="primary-button" type="button">Share reflection</button></div>
      </section>
      <nav class="profile-tool-links archetype-route-actions" aria-label="Continue exploring">
        <a class="primary-button" href="#color-analysis">Explore your colours</a><a class="secondary-button" href="#room-analysis">Explore your space</a><a class="text-button" href="#assessment">Retake the quiz</a><a class="text-button" href="#profile">Return to Profile</a>
      </nav>
    </section>`;
  $("downloadArchetypeCardBtn").addEventListener("click",()=>downloadArchetypeShareCard(archetype,mantra,colors));
  $("shareArchetypeCardBtn").addEventListener("click",()=>shareArchetypeShareCard(archetype,mantra,colors));
}

function renderColorAnalysisPage() {
  const scoreValue=state.profile.archetypeScore??readPrivateLocalData("archetypeScore");
  const score=scoreValue===null||scoreValue===""?NaN:Number(scoreValue);
  const palette=savedColorProfiles.find(item=>Number.isFinite(score)&&score>=item.range[0]&&score<=item.range[1]);
  const archetype=state.profile.archetypeTopThree?.[0];
  if(!palette){routeContent.innerHTML=`${pageHeading("Colour psychology","Colour Analysis","Explore a personal design palette. Colour preferences and associations vary with culture, context, lighting, and individual experience.")}<section class="analysis-empty panel"><p>Take the reflection quiz first to create your palette.</p><a class="primary-button" href="#assessment">Take the quiz</a></section>`;return;}
  const paletteColors=[...palette.core,...palette.support];
  const colorDNA=analyzePalette(paletteColors);
  const designIdentity=getArchitecturalIdentity(archetype?.name);
  const colourStory=getColourStory(archetype?.name);
  const galaxyMarkup=paletteColors.map((color,index)=>{
    const hue=rgbToHsl(parseHexColor(color)).hue;
    const angle=(hue-90+index*17)*Math.PI/180;
    const radius=index<5?130:184;
    const x=250+Math.cos(angle)*radius,y=250+Math.sin(angle)*radius;
    return `<button type="button" class="galaxy-colour ${index<5?"primary-planet":"support-satellite"}" data-galaxy-color="${color}" data-galaxy-index="${index}" style="--planet-color:${color};--planet-x:${x/5}%;--planet-y:${y/5}%" aria-label="${index<5?"Core colour":"Supporting colour"} ${index%5+1}, ${color}"></button>`;
  }).join("");
  const compatibilitySources=[
    {title:`Current palette · ${palette.title}`,colors:paletteColors},
    ...state.archive
      .filter(item=>Array.isArray(item.colors)&&item.colors.length>=3&&item.colors.every(color=>parseHexColor(color)))
      .map(item=>({title:`${item.title||"Saved palette"} · ${item.kind||"archive"}`,colors:item.colors})),
    ...state.rooms
      .filter(item=>Array.isArray(item.colors)&&item.colors.length>=3&&item.colors.every(color=>parseHexColor(color)))
      .map(item=>({title:`${item.title||item.type||"Room palette"} · room`,colors:item.colors}))
  ];
  routeContent.innerHTML=`${pageHeading("Colour psychology","Colour Analysis","A palette inspired by your reflection. Use these colours as creative prompts—not as guaranteed mood or health effects.")}
    <section class="color-analysis-experience">
      <article class="color-analysis-hero panel" style="--palette-a:${palette.core[0]};--palette-b:${palette.core[1]};--palette-c:${palette.core[2]};--palette-d:${palette.core[3]};--palette-e:${palette.core[4]}">
        <div class="color-hero-copy"><p class="eyebrow">Your palette · ${escapeHtml(archetype?.name||"Personal reflection")}</p><h2>${escapeHtml(palette.title)}</h2><p>${escapeHtml(palette.note)}</p><span class="color-hero-note">A starting point for spaces, projects, and self-expression</span></div>
        <div class="color-hero-ribbon" aria-label="Five core palette colours">${palette.core.map((color,index)=>`<span style="--swatch-color:${color}" aria-label="Core colour ${index+1}: ${color}"></span>`).join("")}</div>
      </article>
      <section class="color-palette-section panel" aria-labelledby="corePaletteHeading">
        <div class="analysis-section-heading"><div><p class="eyebrow">The foundation</p><h2 id="corePaletteHeading">Core colours</h2><p>Tap a colour to explore its tone and copy its HEX value.</p></div><button id="copyPaletteBtn" class="text-button" type="button">Copy core palette</button></div>
        ${renderAnalysisSwatches(palette.core,"Core")}
      </section>
      <section class="color-palette-section panel" aria-labelledby="supportPaletteHeading">
        <div class="analysis-section-heading"><div><p class="eyebrow">The accents</p><h2 id="supportPaletteHeading">Supporting colours</h2><p>Use these as small accents, contrasts, or alternatives to suit your own taste.</p></div></div>
        ${renderAnalysisSwatches(palette.support,"Supporting")}
      </section>
      <details class="colour-intelligence panel">
        <summary><span><p class="eyebrow">Measured colour relationships</p><strong>Colour DNA</strong></span><span class="field-note">Calculated from all ten HEX values</span></summary>
        <p>These are mathematical properties of this palette, not claims about personality or emotional state.</p>
        <div class="colour-dna-metrics"><article><strong>${Math.round(colorDNA.averageLightness*100)}%</strong><span>mean lightness</span></article><article><strong>${Math.round(colorDNA.averageSaturation*100)}%</strong><span>mean saturation</span></article><article><strong>${colorDNA.warm} warm · ${colorDNA.cool} cool · ${colorDNA.neutral} neutral · ${colorDNA.other} other</strong><span>hue-family counts</span></article><article><strong>${Math.round(colorDNA.hueSpread)}°</strong><span>hue spread</span></article><article><strong>${colorDNA.contrastRange.min.toFixed(2)}–${colorDNA.contrastRange.max.toFixed(2)}:1</strong><span>pair contrast range</span></article><article><strong>${colorDNA.harmony.analogousPairs} analogous · ${colorDNA.harmony.complementaryPairs} complementary · ${colorDNA.harmony.triadicTriples} triadic</strong><span>calculated hue relationships</span></article></div>
        <div class="colour-family-bars">${Object.entries(colorDNA.families).map(([family,count])=>`<div><span>${escapeHtml(family)}</span><meter min="0" max="${paletteColors.length}" value="${count}" aria-label="${escapeHtml(family)}: ${count} colours"></meter><strong>${count}</strong></div>`).join("")}</div>
        <div class="colour-dna-swatches">${colorDNA.colors.map((item,index)=>`<button type="button" data-galaxy-color="${item.hex}" aria-label="Explore ${item.family} ${item.hex}"><i style="--swatch-color:${item.hex}"></i><span>${index<5?"Core":"Support"} · ${item.family}</span><small>${item.hex}</small></button>`).join("")}</div>
      </details>
      <details class="colour-intelligence panel">
        <summary><span><p class="eyebrow">A generative visualization</p><strong>Colour Galaxy</strong></span><span class="field-note">The five core colours orbit with five supporting tones</span></summary>
        <p>Planet positions are generated from each colour's calculated hue. This is a visual exploration, not a scientific model.</p>
        <div class="colour-galaxy" role="group" aria-label="Interactive palette constellation">${galaxyMarkup}<div class="galaxy-core" aria-hidden="true">MAWAESU</div></div>
        <div id="galaxyColourDetail" class="galaxy-colour-detail" aria-live="polite">Choose a colour to see its HEX value and calculated family.</div>
      </details>
      <details class="colour-intelligence panel">
        <summary><span><p class="eyebrow">Editorial palette narrative</p><strong>Colour Story · ${escapeHtml(palette.title)}</strong></span><span class="field-note">Original palette name retained</span></summary>
        <h3>${escapeHtml(colourStory?.title||palette.title)}</h3><p>${escapeHtml(palette.note)}</p><p>${escapeHtml(colourStory?.description||designIdentity?.philosophy||"Explore these colours as a flexible visual language; your preferences and context lead.")}</p>
        <div class="colour-story-ribbon" aria-label="Palette visual direction" style="background:linear-gradient(110deg,${palette.core[0]},${palette.core[2]},${palette.support[0]})">${paletteColors.map(color=>`<span style="--swatch-color:${color}"></span>`).join("")}</div>
        <p><strong>Material vocabulary:</strong> ${escapeHtml((designIdentity?.materials||["paint","textile","wood","ceramic"]).join(" · "))}</p>
        <p><strong>Texture vocabulary:</strong> ${escapeHtml((colourStory?.textures||["matte","woven","natural grain"]).join(" · "))}</p>
        <p><strong>Visual direction:</strong> ${escapeHtml(colourStory?.strategy||designIdentity?.language||"Use the core colours as a base and supporting colours as replaceable accents.")}</p>
      </details>
      <details class="colour-intelligence panel">
        <summary><span><p class="eyebrow">Colour in physical context</p><strong>Material Alchemy</strong></span><span class="field-note">Same HEX, different surface and light</span></summary>
        <label for="materialAlchemyColor">Choose a palette colour<select id="materialAlchemyColor">${paletteColors.map((color,index)=>`<option value="${color}">${index<5?"Core":"Supporting"} ${index%5+1} · ${color.toUpperCase()}</option>`).join("")}</select></label>
        <div class="material-alchemy-controls"><label for="materialAlchemyFinish">Finish<select id="materialAlchemyFinish"><option value="matte">Matte</option><option value="satin">Satin</option><option value="gloss">Gloss</option><option value="textured">Textured</option></select></label><label for="materialAlchemyLight">Viewing light<select id="materialAlchemyLight"><option value="daylight">Neutral daylight</option><option value="warm">Warm indoor light</option><option value="cool">Cool indoor light</option></select></label></div>
        <div id="materialAlchemyBoard" class="material-alchemy-board"></div><p id="materialAlchemyExplanation" class="field-note" aria-live="polite"></p><p class="field-note">Surface texture, sheen, substrate, surrounding colours, and illumination all change perceived appearance. Samples in the intended room are more reliable than an on-screen preview.</p>
      </details>
      <details class="colour-intelligence panel">
        <summary><span><p class="eyebrow">Five calculated variations</p><strong>Colour Time Machine</strong></span><span class="field-note">Original palette stays unchanged</span></summary>
        <div class="time-machine-grid">${availableTimeOfDayPalettes.map(period=>{
          const variation=createTimeOfDayPalette(paletteColors,period);
          return `<article class="time-machine-period"><h3>${escapeHtml(period)}</h3><div class="time-machine-swatches">${variation.map(color=>`<span style="--swatch-color:${color}" aria-label="${color}"></span>`).join("")}</div><button type="button" class="text-button" data-save-time-palette="${escapeHtml(period)}">Save ${escapeHtml(period)} palette</button></article>`;
        }).join("")}</div>
      </details>
      <details class="colour-intelligence panel">
        <summary><span><p class="eyebrow">Build from your colours</p><strong>Colour Composer</strong></span><span class="field-note">Calculated HSL harmony experiments</span></summary>
        <div class="composer-controls"><label for="composerBaseColor">Starting colour<select id="composerBaseColor">${paletteColors.map(color=>`<option value="${color}">${color.toUpperCase()}</option>`).join("")}</select></label><label for="composerHarmony">Harmony<select id="composerHarmony"><option value="complementary">Complementary</option><option value="analogous">Analogous</option><option value="triadic">Triadic</option><option value="monochromatic">Monochromatic</option></select></label><label for="composerSaturation">Saturation <output id="composerSaturationValue">100%</output><input id="composerSaturation" type="range" min="0" max="200" value="100"></label><label for="composerLightness">Lightness adjustment <output id="composerLightnessValue">0%</output><input id="composerLightness" type="range" min="-20" max="20" value="0"></label></div>
        <label for="composerPaletteName">Name your palette<input id="composerPaletteName" maxlength="80" placeholder="A name for this colour experiment"></label>
        <div id="composerPalettePreview" class="composer-palette-preview" aria-live="polite"></div><div id="composerGradientPreview" class="composer-gradient-preview" role="img" aria-label="Generated custom palette gradient"></div><div class="composer-actions"><button id="saveComposedPalette" class="secondary-button" type="button">Save palette to My Archive</button><button id="exportComposedPalette" class="text-button" type="button">Export palette JSON</button></div>
      </details>
      <details class="colour-intelligence panel">
        <summary><span><p class="eyebrow">Combine visual references</p><strong>Palette Compatibility</strong></span><span class="field-note">Colour relationships only</span></summary>
        <div class="compatibility-source-grid"><label for="compatibilitySourceOne">First palette source<select id="compatibilitySourceOne"><option value="0">${escapeHtml(compatibilitySources[0].title)}</option>${compatibilitySources.slice(1).map((item,index)=>`<option value="${index+1}">${escapeHtml(item.title)}</option>`).join("")}<option value="-1">Enter HEX values manually</option></select><input id="compatibilityColorsOne" maxlength="100" value="${paletteColors.join(", ")}" aria-label="First palette HEX values"></label><label for="compatibilitySourceTwo">Second palette source<select id="compatibilitySourceTwo"><option value="-1">Enter HEX values manually</option>${compatibilitySources.map((item,index)=>`<option value="${index}">${escapeHtml(item.title)}</option>`).join("")}</select><input id="compatibilityColorsTwo" maxlength="100" placeholder="#123456, #ABCDEF, #FEDCBA" aria-label="Second palette HEX values"></label></div>
        <label for="compatibilityPaletteName">Name the combined palette<input id="compatibilityPaletteName" maxlength="80" placeholder="A name for this combination"></label>
        <div class="composer-actions"><button id="analyzePaletteCompatibility" class="secondary-button" type="button">Compare palettes</button><button id="savePaletteCompatibility" class="text-button" type="button" disabled>Save combined palette</button></div><div id="paletteCompatibilityResult" class="compatibility-result" aria-live="polite"></div>
        <p class="field-note">Use a friend's palette only with their permission. This comparison concerns colour combinations—not people, relationships, or psychological compatibility.</p>
      </details>
      <details class="colour-intelligence panel">
        <summary><span><p class="eyebrow">Algorithmic composition</p><strong>Generative Colour Artwork</strong></span><span class="field-note">Uses the actual ten-colour palette</span></summary>
        <div class="composer-controls artwork-controls">
          <label for="artworkStyle">Composition style<select id="artworkStyle"><option>Geometric</option><option>Organic</option><option>Abstract</option><option>Minimalist</option><option>Fluid</option><option>Layered</option><option>Architectural</option></select></label>
          <label for="artworkShape">Artwork shape<select id="artworkShape"><option>Circle</option><option>Oval</option><option>Rounded square</option><option>Diamond</option><option>Hexagon</option><option>Arch</option><option>Star</option></select></label>
          <label for="artworkGradientStart">Background gradient · start<input id="artworkGradientStart" type="color" value="${paletteColors[0]}"></label>
          <label for="artworkGradientEnd">Background gradient · end<input id="artworkGradientEnd" type="color" value="${paletteColors[1]}"></label>
          <label for="artworkGradientAngle">Gradient direction<select id="artworkGradientAngle"><option value="110" selected>Diagonal · 110°</option><option value="0">Vertical</option><option value="45">Diagonal · 45°</option><option value="90">Horizontal</option><option value="135">Diagonal · 135°</option></select></label>
        </div>
        <div id="artworkGradientPreview" class="composer-gradient-preview artwork-gradient-preview" role="img" aria-label="Artwork background gradient preview"></div>
        <p class="field-note">The composition is clipped to your chosen shape. Pick gradient colours from your palette or choose any colours.</p>
        <button id="generatePaletteArtwork" class="secondary-button" type="button">Generate another composition</button><div id="paletteArtworkPreview" class="palette-artwork-preview"></div>
        <div class="composer-actions"><button id="savePaletteArtwork" class="secondary-button" type="button">Save artwork to My Archive</button><button id="downloadPaletteArtwork" class="text-button" type="button">Download SVG</button><button id="setArtworkProfileBackground" class="text-button" type="button">Use as profile background</button></div>
        <p class="field-note">Compositions are generated locally in your browser. Profile artwork is private and can be changed or cleared from Profile.</p>
      </details>
      <section class="color-palette-section panel color-contrast-tool" aria-labelledby="colorContrastHeading">
        <p class="eyebrow">A practical colour tool</p><h2 id="colorContrastHeading">Try a text and background pairing</h2>
        <p>Contrast is calculated in your browser. This check is a useful starting point, not a complete accessibility review.</p>
        <div class="color-pair-controls"><label for="pairForeground">Text colour<input id="pairForeground" type="color" value="${escapeHtml(palette.core[0])}"></label><label for="pairBackground">Background colour<input id="pairBackground" type="color" value="${escapeHtml(palette.core[4])}"></label></div>
        <div id="colorPairPreview" class="color-pair-preview">A sample of your text pairing</div>
        <p id="colorPairResult" class="field-note" role="status" aria-live="polite"></p>
        <div class="color-pair-actions"><button id="copyColorPair" class="secondary-button" type="button">Copy colours</button><button id="saveColorPair" class="text-button" type="button">Save pairing to My Archive</button></div>
      </section>
      <article id="analysisColorDetail" class="color-detail-panel panel" aria-live="polite">
        <div class="color-detail-placeholder"><span class="color-detail-mark" aria-hidden="true">✦</span><div><h2>Choose a colour</h2><p>Select any swatch above to see its HEX value, colour family, and a short design note.</p></div></div>
      </article>
      <p class="color-science-note">These are design associations, not scientific predictions. A colour's appearance changes with screens, lighting, surrounding colours, and personal or cultural context.</p>
      <nav class="profile-tool-links analysis-route-actions" aria-label="Continue exploring"><a class="secondary-button" href="#archetype">Back to archetype</a><a class="primary-button" href="#room-analysis">Next: room analysis</a><a class="text-button" href="#profile">Return to Profile</a></nav>
    </section>`;
  document.querySelectorAll("[data-analysis-color]").forEach(button=>button.addEventListener("click",()=>{
    const color=button.dataset.analysisColor;
    const description=describeAnalysisColor(color);
    document.querySelectorAll("[data-analysis-color]").forEach(swatch=>swatch.setAttribute("aria-pressed",String(swatch===button)));
    $("analysisColorDetail").innerHTML=`<div class="color-detail-swatch" style="--swatch-color:${escapeHtml(color)}" aria-hidden="true"></div><div class="color-detail-copy"><p class="eyebrow">${escapeHtml(button.dataset.colorGroup)} colour · ${escapeHtml(description.family)}</p><h2>${escapeHtml(description.name)}</h2><p class="color-detail-hex">${escapeHtml(color.toUpperCase())}</p><p>${escapeHtml(description.note)}</p><button class="secondary-button" type="button" data-copy-analysis-color="${escapeHtml(color)}">Copy HEX</button><details class="colour-museum-form"><summary>Save as a Colour Museum exhibit</summary><label for="museumAssociation">Your personal association<input id="museumAssociation" maxlength="240" placeholder="What does this colour bring to mind?"></label><label for="museumContext">Associated artwork or room<input id="museumContext" maxlength="160" placeholder="Optional"></label><label for="museumNotes">Your notes<textarea id="museumNotes" maxlength="500" placeholder="An observation about this colour or where you might use it"></textarea></label><button class="secondary-button" type="button" data-save-colour-exhibit="${escapeHtml(color)}">Save exhibit to My Archive</button></details></div>`;
    $("analysisColorDetail").querySelector("[data-copy-analysis-color]").addEventListener("click",async()=>{
      try{await navigator.clipboard.writeText(color);toast(`${color} copied`);}catch(error){toast("Could not copy the colour code: "+error.message);}
    });
    $("analysisColorDetail").querySelector("[data-save-colour-exhibit]").addEventListener("click",async()=>{
      const item={id:`colour-exhibit-${crypto.randomUUID()}`,title:$("museumAssociation").value.trim()||description.name,kind:"colour-exhibit",color:color.toUpperCase(),family:description.family,association:$("museumAssociation").value.trim(),context:$("museumContext").value.trim(),notes:$("museumNotes").value.trim(),createdAt:Date.now(),body:`${color.toUpperCase()} · ${description.family}${$("museumAssociation").value.trim()?` · ${$("museumAssociation").value.trim()}`:""}`};
      try{await saveDocument("archive",item.id,item);upsertArchiveItem(item);toast("Colour exhibit saved to My Archive");}
      catch(error){toast("Could not save this colour exhibit: "+error.message);}
    });
  }));
  $("copyPaletteBtn").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(palette.core.join(", "));toast("Core palette copied");}
    catch(error){toast("Could not copy the palette: "+error.message);}
  });
  document.querySelectorAll("[data-galaxy-color]").forEach(button=>button.addEventListener("click",()=>{
    const color=button.dataset.galaxyColor;
    const description=describeAnalysisColor(color);
    const relationships=describeColorRelationships(color,paletteColors);
    const relationText=[
      relationships.complementary.length?`complementary to ${relationships.complementary.map(item=>item.hex).join(", ")}`:"",
      relationships.analogous.length?`analogous to ${relationships.analogous.map(item=>item.hex).join(", ")}`:"",
      relationships.triadic.length?`triadic with ${relationships.triadic.map(item=>item.hex).join(", ")}`:""
    ].filter(Boolean).join(" · ")||"no close harmony match in this palette";
    $("galaxyColourDetail").textContent=`${color.toUpperCase()} · ${description.family} · hue ${Math.round(rgbToHsl(parseHexColor(color)).hue)}° · ${relationText} · ${description.note}`;
    $("materialAlchemyColor").value=color;
    renderMaterialBoard();
    const swatch=document.querySelector(`[data-analysis-color="${color}"]`);
    if(swatch)swatch.click();
  }));
  const materials=[
    ["Natural stone","A stone surface can show the colour through mineral variation and a matte or polished finish."],
    ["Terracotta","Clay bodies and glazes shift the colour through firing, porosity, and glaze thickness."],
    ["Ceramic","A glazed tile can make the same hue appear smoother and more reflective."],
    ["Wood","Grain, stain, and the underlying wood tone influence the colour more than a flat HEX chip suggests."],
    ["Glass","Tinted or translucent glass changes with what lies behind it and the direction of light."],
    ["Metal","Painted, brushed, and polished metal produce different reflections and edge highlights."],
    ["Fabric","Weave, pile, dye, and viewing angle can make textile colour vary across one surface."],
    ["Paint and plaster","The substrate, sheen, and application texture affect how a wall colour reads."]
  ];
  function renderMaterialBoard(){
    const color=$("materialAlchemyColor").value;
    const finish=$("materialAlchemyFinish").value;
    const light=$("materialAlchemyLight").value;
    $("materialAlchemyBoard").innerHTML=materials.map(([name,description],index)=>`<article class="material-alchemy-sample material-surface-${index%4} material-finish-${finish} material-light-${light}"><span style="--material-color:${escapeHtml(color)}"></span><h3>${escapeHtml(name)}</h3><p>${escapeHtml(description)}</p></article>`).join("");
    const lightDescription={daylight:"neutral daylight",warm:"warm indoor light",cool:"cool indoor light"}[light];
    const finishDescription={matte:"A matte surface scatters more light and usually reduces sharp reflections.",satin:"A satin surface adds a soft sheen that can make the colour look brighter from some angles.",gloss:"A gloss surface reflects its surroundings and may create glare; check placement and cleaning needs.",textured:"A textured surface creates small light-and-shadow changes that can make one colour look uneven."}[finish];
    $("materialAlchemyExplanation").textContent=`Previewing ${color.toUpperCase()} with a ${finish} finish under ${lightDescription}. ${finishDescription} This illustration is not a physical sample.`;
  }
  ["materialAlchemyColor","materialAlchemyFinish","materialAlchemyLight"].forEach(id=>$(id).addEventListener("change",renderMaterialBoard));
  renderMaterialBoard();
  document.querySelectorAll("[data-save-time-palette]").forEach(button=>button.addEventListener("click",async()=>{
    const period=button.dataset.saveTimePalette;
    const variation=createTimeOfDayPalette(paletteColors,period);
    const item={id:`time-palette-${crypto.randomUUID()}`,title:`${palette.title} · ${period}`,kind:"time-palette",period,sourcePalette:palette.title,colors:variation,createdAt:Date.now(),body:`${period} variation of ${palette.title} · ${variation.join(", ")}`};
    try{await saveDocument("archive",item.id,item);upsertArchiveItem(item);toast(`${period} palette saved to My Archive`);}
    catch(error){toast("Could not save this palette variation: "+error.message);}
  }));
  const composedPalette=()=>composeColorHarmony(
    $("composerBaseColor").value,
    $("composerHarmony").value,
    Number($("composerSaturation").value)/100,
    Number($("composerLightness").value)/100
  );
  const renderComposedPalette=()=>{
    const colors=composedPalette();
    $("composerSaturationValue").value=`${$("composerSaturation").value}%`;
    $("composerSaturationValue").textContent=$("composerSaturationValue").value;
    $("composerLightnessValue").value=`${$("composerLightness").value}%`;
    $("composerLightnessValue").textContent=$("composerLightnessValue").value;
    $("composerGradientPreview").style.backgroundImage=`linear-gradient(110deg,${colors.map((color,index)=>`${color} ${Math.round(index/(colors.length-1)*100)}%`).join(",")})`;
    $("composerPalettePreview").innerHTML=colors.map(color=>`<button type="button" data-composer-color="${color}" style="--swatch-color:${color}" aria-label="Select ${color}"><span>${color.toUpperCase()}</span></button>`).join("");
    $("composerPalettePreview").querySelectorAll("[data-composer-color]").forEach(button=>button.addEventListener("click",()=>{
      const baseColor=$("composerBaseColor");
      const color=button.dataset.composerColor;
      if(!Array.from(baseColor.options).some(option=>option.value===color)){
        const option=document.createElement("option");
        option.value=color;
        option.textContent=color.toUpperCase();
        baseColor.add(option);
      }
      baseColor.value=color;
      renderComposedPalette();
    }));
  };
  ["composerBaseColor","composerHarmony","composerSaturation","composerLightness"].forEach(id=>$(id).addEventListener("input",renderComposedPalette));
  ["composerBaseColor","composerHarmony"].forEach(id=>$(id).addEventListener("change",renderComposedPalette));
  renderComposedPalette();
  $("saveComposedPalette").addEventListener("click",async()=>{
    const colors=composedPalette(),title=$("composerPaletteName").value.trim();
    if(!title){toast("Name your palette before saving.");$("composerPaletteName").focus();return;}
    const gradient=`linear-gradient(110deg,${colors.map((color,index)=>`${color} ${Math.round(index/(colors.length-1)*100)}%`).join(",")})`;
    const item={id:`custom-palette-${crypto.randomUUID()}`,title,kind:"custom-palette",colors,gradient,createdAt:Date.now(),body:`${$("composerHarmony").value} palette from ${$("composerBaseColor").value.toUpperCase()} · ${colors.join(", ")}`};
    try{await saveDocument("archive",item.id,item);upsertArchiveItem(item);toast("Custom palette saved to My Archive");}
    catch(error){toast("Could not save your palette: "+error.message);}
  });
  $("exportComposedPalette").addEventListener("click",()=>{
    const colors=composedPalette();
    const item={title:$("composerPaletteName").value.trim()||"Mawaysu colour experiment",harmony:$("composerHarmony").value,colors,gradient:`linear-gradient(110deg,${colors.map((color,index)=>`${color} ${Math.round(index/(colors.length-1)*100)}%`).join(",")})`,source:palette.title};
    const blob=new Blob([JSON.stringify(item,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download="mawaysu-colour-palette.json";link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  let comparisonPalette=null;
  const setCompatibilitySource=(selectId,inputId)=>{
    const selected=Number($(selectId).value);
    const input=$(inputId);
    if(selected>=0&&compatibilitySources[selected]){
      input.value=compatibilitySources[selected].colors.join(", ");
      input.disabled=true;
    }else input.disabled=false;
    comparisonPalette=null;
    $("savePaletteCompatibility").disabled=true;
  };
  [["compatibilitySourceOne","compatibilityColorsOne"],["compatibilitySourceTwo","compatibilityColorsTwo"]].forEach(([selectId,inputId])=>{
    $(selectId).addEventListener("change",()=>setCompatibilitySource(selectId,inputId));
    $(inputId).addEventListener("input",()=>{comparisonPalette=null;$("savePaletteCompatibility").disabled=true;});
    setCompatibilitySource(selectId,inputId);
  });
  const readCompatibilityPalette=(selectId,inputId)=>{
    const selected=Number($(selectId).value);
    if(selected>=0&&compatibilitySources[selected])return [...compatibilitySources[selected].colors];
    return $(inputId).value.split(/[,\s]+/).filter(Boolean);
  };
  $("analyzePaletteCompatibility").addEventListener("click",()=>{
    const first=readCompatibilityPalette("compatibilitySourceOne","compatibilityColorsOne");
    const second=readCompatibilityPalette("compatibilitySourceTwo","compatibilityColorsTwo");
    if(first.length<3||first.length>10||second.length<3||second.length>10||[...first,...second].some(color=>!parseHexColor(color))){
      comparisonPalette=null;
      $("savePaletteCompatibility").disabled=true;
      $("paletteCompatibilityResult").textContent="Choose or enter 3–10 valid six-digit HEX colours for each palette.";
      return;
    }
    const common=first.filter(color=>second.some(other=>other.toLowerCase()===color.toLowerCase()));
    const complementary=second.slice(0,5).map(color=>{
      const hsl=rgbToHsl(parseHexColor(color));
      return hslToHex({...hsl,hue:hsl.hue+180});
    });
    const combined=[...new Set([...first,...second].map(color=>color.toUpperCase()))].slice(0,10);
    const relationshipProfile=analyzePalette(combined);
    comparisonPalette=combined;
    $("savePaletteCompatibility").disabled=false;
    $("paletteCompatibilityResult").innerHTML=`<p><strong>Shared exact HEX colours:</strong> ${common.length?common.map(color=>escapeHtml(color.toUpperCase())).join(", "):"None; complementary or contrasting colours can still work together."}</p><p><strong>Calculated complementary accents:</strong> ${complementary.map(color=>escapeHtml(color.toUpperCase())).join(", ")}</p><p><strong>Combined palette:</strong> ${relationshipProfile.harmony.analogousPairs} analogous pairs, ${relationshipProfile.harmony.complementaryPairs} complementary pairs, and ${relationshipProfile.harmony.triadicTriples} triadic groups. Internal contrast ranges from ${relationshipProfile.contrastRange.min.toFixed(2)}:1 to ${relationshipProfile.contrastRange.max.toFixed(2)}:1.</p><p>Try the combined set in a small artwork, a textile, or a reversible room accent before committing to a large surface.</p><div class="compatibility-swatches">${combined.map(color=>`<span style="--swatch-color:${escapeHtml(color)}"></span>`).join("")}</div>`;
  });
  $("savePaletteCompatibility").addEventListener("click",async()=>{
    if(!comparisonPalette?.length){toast("Compare two palettes before saving their combination.");return;}
    const title=$("compatibilityPaletteName").value.trim()||"Palette combination";
    const item={id:`compatible-palette-${crypto.randomUUID()}`,title,kind:"compatible-palette",colors:comparisonPalette,createdAt:Date.now(),body:`A creative colour combination · ${comparisonPalette.join(", ")}`};
    try{await saveDocument("archive",item.id,item);upsertArchiveItem(item);toast("Combined palette saved to My Archive");}
    catch(error){toast("Could not save the combined palette: "+error.message);}
  });
  let artworkSequence=0,artworkSvg="",artworkId="";
  const renderArtwork=()=>{
    artworkSequence++;
    const shape=$("artworkShape").value;
    const gradient={
      start:$("artworkGradientStart").value,
      end:$("artworkGradientEnd").value,
      angle:Number($("artworkGradientAngle").value)
    };
    artworkSvg=makePaletteArtwork(paletteColors,$("artworkStyle").value,shape,artworkSequence,gradient);
    artworkId=`palette-artwork-${crypto.randomUUID()}`;
    $("artworkGradientPreview").style.backgroundImage=`linear-gradient(${gradient.angle}deg,${gradient.start},${gradient.end})`;
    $("artworkGradientPreview").setAttribute("aria-label",`Artwork background gradient from ${gradient.start} to ${gradient.end}`);
    $("paletteArtworkPreview").innerHTML=artworkSvg;
  };
  const createArtworkItem=()=>({
    id:artworkId,
    title:`${palette.title} · ${$("artworkStyle").value} ${$("artworkShape").value} composition`,
    kind:"palette-artwork",
    style:$("artworkStyle").value,
    shape:$("artworkShape").value,
    backgroundGradient:{
      start:$("artworkGradientStart").value,
      end:$("artworkGradientEnd").value,
      angle:Number($("artworkGradientAngle").value)
    },
    colors:paletteColors,
    svg:artworkSvg,
    createdAt:Date.now(),
    body:`Locally generated ${$("artworkStyle").value.toLowerCase()} artwork clipped to a ${$("artworkShape").value.toLowerCase()} shape, using the ${palette.title} palette.`
  });
  $("generatePaletteArtwork").addEventListener("click",renderArtwork);
  ["artworkGradientStart","artworkGradientEnd"].forEach(id=>$(id).addEventListener("input",renderArtwork));
  ["artworkStyle","artworkShape","artworkGradientAngle"].forEach(id=>$(id).addEventListener("change",renderArtwork));
  renderArtwork();
  $("savePaletteArtwork").addEventListener("click",async()=>{
    const item=createArtworkItem();
    try{await saveDocument("archive",item.id,item);upsertArchiveItem(item);toast("Artwork saved to My Archive");}
    catch(error){toast("Could not save the artwork: "+error.message);}
  });
  $("setArtworkProfileBackground").addEventListener("click",async()=>{
    const item=createArtworkItem();
    try{
      await saveDocument("archive",item.id,item);
      upsertArchiveItem(item);
      await saveDocument("profile","main",{profileBackgroundArtworkId:item.id});
      state.profile={...state.profile,profileBackgroundArtworkId:item.id};
      toast("Artwork saved and set as your profile background");
    }catch(error){toast("Artwork was not set as your profile background: "+error.message);}
  });
  $("downloadPaletteArtwork").addEventListener("click",()=>{
    const blob=new Blob([artworkSvg],{type:"image/svg+xml"});
    const url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download="mawaysu-palette-artwork.svg";link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  });
  const updateColorPair=()=>{
    const foreground=$("pairForeground").value;
    const background=$("pairBackground").value;
    const ratio=colorContrastRatio(foreground,background);
    $("colorPairPreview").style.color=foreground;
    $("colorPairPreview").style.backgroundColor=background;
    $("colorPairResult").textContent=ratio===null
      ?"Choose two valid six-digit colours."
      :`${ratio.toFixed(2)}:1 contrast · ${ratio>=4.5?"Meets":"Does not meet"} the 4.5:1 normal-text guideline · ${ratio>=3?"Meets":"Does not meet"} the 3:1 large-text guideline`;
  };
  $("pairForeground").addEventListener("input",updateColorPair);
  $("pairBackground").addEventListener("input",updateColorPair);
  $("copyColorPair").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(`${$("pairForeground").value.toUpperCase()} on ${$("pairBackground").value.toUpperCase()}`);toast("Colour pairing copied");}
    catch(error){toast("Could not copy the colour pairing: "+error.message);}
  });
  $("saveColorPair").addEventListener("click",async()=>{
    const foreground=$("pairForeground").value.toUpperCase();
    const background=$("pairBackground").value.toUpperCase();
    const ratio=colorContrastRatio(foreground,background);
    if(ratio===null){toast("Choose two valid colours before saving.");return;}
    const item={id:`color-pair-${crypto.randomUUID()}`,title:"Custom colour pairing",kind:"color-pair",foreground,background,contrastRatio:Number(ratio.toFixed(2)),body:`Text ${foreground} on background ${background} · ${ratio.toFixed(2)}:1 contrast`,savedAt:Date.now()};
    try{await saveDocument("archive",item.id,item);upsertArchiveItem(item);toast("Colour pairing saved to My Archive");}
    catch(error){toast("Could not save this colour pairing: "+error.message);}
  });
  updateColorPair();
}

function renderRoomAnalysisPage() {
  const archetype=state.profile.archetypeTopThree?.[0];
  const scoreValue=state.profile.archetypeScore??readPrivateLocalData("archetypeScore");
  const score=scoreValue===null||scoreValue===""?NaN:Number(scoreValue);
  const palette=savedColorProfiles.find(item=>Number.isFinite(score)&&score>=item.range[0]&&score<=item.range[1]);
  const colors=palette?.core||["#a3bfa8","#7fb7b7","#b2d4e1","#f5f1e3","#d8a7a7"];
  const room=state.rooms[state.rooms.length-1];
  const designIdentity=getArchitecturalIdentity(archetype?.name);
  const hybridIdentities=getArchitecturalIdentities();
  const currentIdentityName=designIdentity?`The ${designIdentity.name}`:"";
  const roomPaletteColors=palette?[...palette.core,...palette.support]:colors;
  const personalProfile=roomArchetypeProfiles[archetype?.name];
  const defaultProfile=[["Stimulation","Notice whether you prefer a quieter setting, lively detail, or different options at different times."],["Layout","Choose a layout that makes movement and everyday tasks workable for you."],["Window and light","Consider daylight, privacy, shade, and adjustable task lighting."],["Personal touches","Choose objects, colours, and textures that feel meaningful to you."]];
  const sensoryPreferenceFields=[
    {key:"stimulation",label:"Stimulation",options:["A quieter, visually simpler setting","More layered or lively details","A flexible mix that changes by activity","No preference recorded"]},
    {key:"layout",label:"Layout",options:["Open routes and easy reach","Zones for different activities","A more private or sheltered area","A flexible mix of open and private areas","No preference recorded"]},
    {key:"windowLight",label:"Window and light",options:["Bright daylight when available","Diffused light and reduced glare","Adjustable light for different activities","More privacy or lower light","No preference recorded"]},
    {key:"personalTouches",label:"Personal touches",options:["A few selected objects","Collections or displays","Changeable artwork and projects","Mostly private or minimal details","No preference recorded"]}
  ];
  const savedSensoryPreferences=state.profile.roomSensoryPreferences||{};
  const sensoryMapMarkup=()=>sensoryPreferenceFields.map(field=>{
    const preference=$(`sensoryPreference${field.key}`)?.value||savedSensoryPreferences[field.key]||"No preference recorded";
    return `<article class="sensory-map-point"><span class="sensory-map-mark" aria-hidden="true">${field.key==="stimulation"?"◌":field.key==="layout"?"⌂":field.key==="windowLight"?"☼":"✧"}</span><div><h3>${escapeHtml(field.label)}</h3><strong>${escapeHtml(preference)}</strong><small>${field.key==="stimulation"?"Visual detail, colour, and texture":field.key==="layout"?"Movement, privacy, and activity zones":field.key==="windowLight"?"Daylight, glare, and adjustable illumination":"Objects, artwork, and personal displays"}</small></div></article>`;
  }).join("");
  const elementDimensionDetails=(element,item)=>{
    const sensoryLabel={Walls:"Stimulation",Flooring:"Layout",Furniture:"Layout",Lighting:"Window and light"}[element];
    const sensoryText=(personalProfile||defaultProfile).find(([label])=>label===sensoryLabel)?.[1]||defaultProfile.find(([label])=>label===sensoryLabel)[1];
    const sensoryCheck={
      Walls:"Try a small finish sample in daylight and evening light; choose the texture and visual contrast you prefer.",
      Flooring:"Compare a physical sample for grip, sound, cleaning, and comfort underfoot before deciding.",
      Furniture:"Check reach, support, firmness, and clear paths in the actual room; no silhouette suits everyone.",
      Lighting:"Test brightness, direction, glare, and colour temperature for the activities and times you use the room."
    }[element];
    const functionalCheck={
      Walls:"Check cleanability, moisture, rental permissions, and the condition of the existing surface.",
      Flooring:"Check slip resistance, transitions, climate, maintenance, budget, and mobility needs.",
      Furniture:"Keep everyday objects within comfortable reach and leave routes that work for the people sharing the room.",
      Lighting:"Pair useful task lighting with ambient options; keep glare and electrical changes in mind."
    }[element];
    const adaptability={
      Walls:"Start with a swatch, removable art, or a limited accent area before changing a whole surface.",
      Flooring:"Test a sample or a securely placed, movable covering before replacing the floor.",
      Furniture:"Try rearranging existing pieces or a repairable second-hand option before purchasing new furniture.",
      Lighting:"Begin with a movable lamp and adjustable bulb before considering permanent electrical work."
    }[element];
    return [
      ["Aesthetic identity",item[0]],
      ["Sensory experience",`${sensoryText} ${sensoryCheck}`],
      ["Functional considerations",`${item[1]} ${functionalCheck}`],
      ["Personal expression",`${item[2]} Let your own preferences decide which details stay visible.`],
      ["Adaptability",`${designIdentity?.language||"Keep the design flexible and led by your needs."} ${adaptability}`]
    ];
  };
  const sensoryProfileMarkup=(personalProfile||defaultProfile).map(([label,text])=>`<div><strong>${escapeHtml(label)}</strong><span>${escapeHtml(text)}</span></div>`).join("");
  routeContent.innerHTML=`${pageHeading("Environmental design","Room Analysis","Explore four room elements and a personal sensory profile inspired by your archetype. These are flexible design ideas, not predictions or clinical advice.")}
    <section class="room-analysis-experience">
      <article class="room-analysis-intro panel"><div><p class="eyebrow">A room shaped around you</p><h2>${archetype?escapeHtml(archetype.name):"Begin with what feels useful"}</h2><p>${archetype?"These ideas are tailored to your reflection as a starting point. Keep what feels useful and adapt it to your preferences, access needs, culture, budget, and living situation.":"You can explore the room ideas now, then take the reflection quiz whenever you are ready."}</p></div><div class="room-intro-swatches" aria-label="Room colour suggestions">${colors.slice(0,4).map(color=>`<span style="--swatch-color:${color}"></span>`).join("")}</div></article>
      <section class="room-visual-section panel" aria-labelledby="roomVisualHeading">
        <div class="analysis-section-heading"><div><p class="eyebrow">Explore the details</p><h2 id="roomVisualHeading">Your room</h2><p>Choose the walls, flooring, furniture, or lighting to see practical ideas.</p></div></div>
        <div class="room-visual-host">${renderRoomAnalysisIllustration(colors)}</div>
        <p class="room-visual-hint">Select a room element in the illustration or use the buttons below it.</p>
        <div class="room-element-controls" role="group" aria-label="Explore room elements">${["Walls","Flooring","Furniture","Lighting"].map((item,index)=>`<button type="button" data-room-element="${item}" aria-pressed="${index===0}">${item}</button>`).join("")}</div>
      </section>
      <article id="roomElementDetail" class="room-element-detail panel" aria-live="polite">
        <p class="eyebrow">Walls</p><h2>Make the room feel like yours</h2><p>Choose a room element to see ideas inspired by your archetype.</p>
      </article>
      <section class="room-needs-grid" aria-label="Useful room considerations">
        <article class="room-needs-card panel"><span class="room-needs-icon" aria-hidden="true">☼</span><p class="eyebrow">Light</p><h3>Give yourself options</h3><p>Use task lighting where you need it and adjust brightness or glare to suit your comfort and activity.</p></article>
        <article class="room-needs-card panel"><span class="room-needs-icon" aria-hidden="true">↗</span><p class="eyebrow">Movement</p><h3>Keep paths workable</h3><p>Arrange frequently used items within comfortable reach and leave a clear route that works for your body and mobility.</p></article>
        <article class="room-needs-card panel"><span class="room-needs-icon" aria-hidden="true">◌</span><p class="eyebrow">Personal choice</p><h3>Start with your needs</h3><p>Consider noise, privacy, shared use, sensory preferences, culture, climate, access needs, and budget.</p></article>
      </section>
      <section class="room-sensory-profile panel"><p class="eyebrow">A personal sensory profile${archetype?` · ${escapeHtml(archetype.name)}`:""}</p><h2>Four ways to shape the space</h2><p class="room-profile-note">These are optional starting points from your archetype profile. Your own preferences come first.</p><div class="room-sensory-list">${sensoryProfileMarkup}</div><p class="field-note">Design associations are personal and vary between people; they are not validated treatments or guaranteed effects.</p></section>
      <details class="sensory-space-map panel"><summary><span><p class="eyebrow">Your choices lead</p><strong>Sensory Space Map</strong></span><span class="field-note">Optional preferences · private to your account</span></summary>
        <p>Record what suits you today. These preferences can vary by room, activity, culture, access needs, or circumstance; change or clear them whenever you like.</p>
        <div id="sensorySpaceMap" class="sensory-map-grid" aria-live="polite">${sensoryMapMarkup()}</div>
        <div class="sensory-preference-controls">${sensoryPreferenceFields.map(field=>`<label for="sensoryPreference${field.key}">${escapeHtml(field.label)}<select id="sensoryPreference${field.key}" data-sensory-preference="${field.key}">${field.options.map(option=>`<option value="${escapeHtml(option)}" ${(savedSensoryPreferences[field.key]||"No preference recorded")===option?"selected":""}>${escapeHtml(option)}</option>`).join("")}</select></label>`).join("")}</div>
        <button id="saveSensoryPreferences" class="secondary-button" type="button">Save my sensory preferences</button>
      </details>
      ${designIdentity?`<details class="architecture-identity panel"><summary><span><p class="eyebrow">Archetype-specific architecture</p><strong>${escapeHtml(designIdentity.concept)}</strong></span><span class="field-note">Explore the design language</span></summary>
        <p>${escapeHtml(designIdentity.philosophy)}</p><p class="field-note">A creative design direction inspired by your result, not a validated personality-to-architecture rule. Keep what fits; change or ignore the rest.</p>
        <div class="architecture-language-grid"><article><h3>Visual language</h3><p>${escapeHtml(designIdentity.language)}</p></article><article><h3>Material vocabulary</h3><div class="architecture-materials">${designIdentity.materials.map(material=>`<span>${escapeHtml(material)}</span>`).join("")}</div></article></div>
        <article class="signature-object-card"><div><p class="eyebrow">Signature architectural object</p><h3>${escapeHtml(designIdentity.object)}</h3><p>${escapeHtml(designIdentity.reason)}</p><p><strong>Affordable alternative:</strong> ${escapeHtml(designIdentity.alternative)}</p></div><div class="signature-object-swatch" style="--object-color:${escapeHtml(colors[2])}" aria-hidden="true"></div></article>
        <h3>Four room elements · five ways to consider each</h3><div class="architecture-elements">${["Walls","Flooring","Furniture","Lighting"].map(element=>{
          const item=roomArchetypeDesigns[archetype.name]?.[element];
          if(!item)return "";
          const details=elementDimensionDetails(element,item);
          return `<article class="architecture-element-card"><p class="eyebrow">${element}</p><h4>${escapeHtml(item[0])}</h4><p>${escapeHtml(item[1])}</p><div class="element-dimensions">${details.map(([label,text])=>`<details><summary>${escapeHtml(label)}</summary><p>${escapeHtml(text)}</p></details>`).join("")}</div></article>`;
        }).join("")}</div>
      </details>`:""}
      <details class="hybrid-design-explorer panel"><summary><span><p class="eyebrow">A user-curated exploration</p><strong>Blend three design identities</strong></span><span class="field-note">You choose the roles · no inferred quiz weights</span></summary>
        <p>Choose three archetypes to explore one integrated room concept. The first sets the spatial anchor, the second guides materials and practical details, and the third contributes a small, changeable accent. This is a creative design exercise—not a score-derived result or a psychological compatibility test.</p>
        <div class="hybrid-design-controls">${["Primary spatial anchor","Secondary material influence","Tertiary accent influence"].map((label,index)=>`<label for="hybridArchetype${index+1}">${label}<select id="hybridArchetype${index+1}"><option value="">Choose an archetype</option>${hybridIdentities.map(identity=>`<option value="${escapeHtml(`The ${identity.name}`)}" ${index===0&&currentIdentityName===`The ${identity.name}`?"selected":""}>${escapeHtml(`The ${identity.name}`)}</option>`).join("")}</select></label>`).join("")}</div>
        <div class="composer-actions"><button id="generateHybridDesign" class="secondary-button" type="button">Create integrated design</button><button id="saveHybridDesign" class="text-button" type="button" disabled>Save this design to My Archive</button></div><div id="hybridDesignResult" class="hybrid-design-result" aria-live="polite"></div>
      </details>
      <details class="spatial-harmony panel"><summary><span><p class="eyebrow">Integrated room concept</p><strong>Spatial Harmony</strong></span><span class="field-note">Explore colour and material relationships</span></summary>
        <p>Compare the four existing room elements together. The calculation describes colour relationships; material notes are practical prompts, not a guarantee of visual or functional fit.</p>
        <div class="harmony-controls">${["Walls","Flooring","Furniture","Lighting"].map((element,index)=>`<label for="harmony${element}">${element} colour<select id="harmony${element}" data-harmony-element="${element}">${[...palette?.core||colors,...palette?.support||[]].map((color,colorIndex)=>`<option value="${color}" ${colorIndex===index?"selected":""}>${color.toUpperCase()}</option>`).join("")}</select></label>`).join("")}
        ${["Walls","Flooring","Furniture","Lighting"].map((element,index)=>`<label for="harmonyMaterial${element}">${element} material<select id="harmonyMaterial${element}" data-harmony-material="${element}">${["paint / plaster","wood","stone / ceramic","textile","glass / metal"].map((material,materialIndex)=>`<option value="${material}" ${materialIndex===(index%5)?"selected":""}>${material}</option>`).join("")}</select></label>`).join("")}
        </div><div class="harmony-context-controls"><label><input id="harmonyClearPath" type="checkbox"> Prioritize a clear movement route</label><label><input id="harmonyLowGlare" type="checkbox"> Prioritize reduced glare</label><label><input id="harmonyEasyCare" type="checkbox"> Prioritize easy-care finishes</label></div>
        <div id="harmonyResult" class="harmony-result" aria-live="polite"></div><button id="saveHarmonyBtn" class="secondary-button" type="button">Save Spatial Harmony to My Archive</button>
      </details>
      ${designIdentity?`<section class="signature-space panel"><p class="eyebrow">A personal environmental-design concept</p><h2>MAWAESU Signature Space</h2><p>One adaptable direction combining your saved archetype, existing palette, and the four room elements. This is a starting point, not a fixed profile.</p><div id="signatureSpaceElements" class="signature-space-elements"></div><label for="signaturePreferences">Your preferences or practical constraints <span class="field-note">(optional)</span></label><textarea id="signaturePreferences" maxlength="500" placeholder="For example: renter-friendly, humid climate, shared room, low-maintenance, or a colour you want to avoid"></textarea><p class="field-note">Your own stated preferences and access needs take priority over archetype-inspired suggestions. The existing quiz currently stores one overall-result archetype, not three weighted scores, so no hybrid result is fabricated.</p><button id="saveSignatureSpaceBtn" class="primary-button" type="button">Save Signature Space to My Archive</button></section>`:""}
      <section class="room-plan-card panel"><div><p class="eyebrow">Put it into practice</p><h2>Your space, in your words</h2>${room?`<p class="room-plan-saved">Latest saved plan: <strong>${escapeHtml(room.type||"Room")}</strong>${room.atmosphere?` · ${escapeHtml(room.atmosphere)} atmosphere`:""}${room.need?` · Focus: ${escapeHtml(room.need)}`:""}</p>`:`<p>Describe the room, what you would like to feel or do there, and any limits you want to work within. You can save your plan privately.</p>`}<a class="primary-button" href="#spaces">Open room description planner</a></section>
      <nav class="profile-tool-links analysis-route-actions" aria-label="Continue exploring"><a class="secondary-button" href="#color-analysis">Back to colour analysis</a><a class="text-button" href="#profile">Return to Profile</a></nav>
    </section>`;
  const roomAdvice={
    Walls:["Walls","Make the room feel like yours","Try colours, artwork, or a small display that feels meaningful to you. If you share or rent, consider changes you can comfortably reverse."],
    Flooring:["Flooring","Make movement comfortable","Keep walkways clear and choose a surface or rug that works with your mobility, climate, cleaning needs, and budget. Secure loose rugs if needed."],
    Furniture:["Furniture","Make everyday actions easier","Place frequently used items within comfortable reach. Leave enough room to move, and choose flexible pieces that suit the way you use the space."],
    Lighting:["Lighting","Layer light around your activities","Pair adjustable task lighting with comfortable ambient light. Consider glare, daylight, accessibility, and whether you share the room."]
  };
  const showRoomElement=key=>{
    const [label,title,text]=roomAdvice[key]||roomAdvice.Walls;
    const personalized=roomArchetypeDesigns[archetype?.name]?.[key];
    const guidance=personalized?`<div class="room-personalized-detail"><p><strong>Design idea</strong><span>${escapeHtml(personalized[0])}</span></p><p><strong>Why it may suit this reflection</strong><span>${escapeHtml(personalized[1])}</span></p><p><strong>What it could invite</strong><span>${escapeHtml(personalized[2])}</span></p></div>`:`<p>${escapeHtml(text)}</p>`;
    document.querySelectorAll("[data-room-element]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.roomElement===key)));
    document.querySelectorAll("[data-room-part]").forEach(part=>part.classList.toggle("active",part.dataset.roomPart===key));
    $("roomElementDetail").innerHTML=`<p class="eyebrow">${label}${archetype?` · ${escapeHtml(archetype.name)}`:""}</p><h2>${title}</h2>${guidance}<p class="room-personalization-caveat">These are design associations, not predictions or guaranteed psychological effects. Adapt or skip anything that does not suit you.</p>`;
  };
  document.querySelectorAll("[data-room-element]").forEach(button=>button.addEventListener("click",()=>showRoomElement(button.dataset.roomElement)));
  document.querySelectorAll("[data-room-part]").forEach(part=>{
    part.addEventListener("click",()=>showRoomElement(part.dataset.roomPart));
    part.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();showRoomElement(part.dataset.roomPart);}});
  });
  showRoomElement("Walls");
  let currentHybridDesign=null;
  const hybridControls=[1,2,3].map(index=>$(`hybridArchetype${index}`));
  const renderHybridDesign=()=>{
    const names=hybridControls.map(control=>control.value);
    const identities=names.map(getArchitecturalIdentity);
    if(names.some(name=>!name)||new Set(names).size!==3||identities.some(identity=>!identity)){
      currentHybridDesign=null;
      $("saveHybridDesign").disabled=true;
      $("hybridDesignResult").textContent="Choose three different archetypes to create a design blend.";
      return;
    }
    const keys=identities.map(identity=>assessmentArchetypes.find(([name])=>name.endsWith(`The ${identity.name}`))?.[0]);
    if(keys.some(key=>!key)){
      currentHybridDesign=null;
      $("saveHybridDesign").disabled=true;
      $("hybridDesignResult").textContent="One of the selected design profiles is unavailable.";
      return;
    }
    const [primary,secondary,tertiary]=identities;
    const [primaryKey,secondaryKey,tertiaryKey]=keys;
    const palettes=keys.map(key=>{
      const index=assessmentArchetypes.findIndex(([name])=>name===key);
      return savedColorProfiles[index];
    });
    const blendedColors=[
      ...palettes[0].core.slice(0,3),
      ...palettes[1].core.slice(0,3),
      ...palettes[2].support.slice(0,3)
    ];
    const elements=Object.fromEntries(["Walls","Flooring","Furniture","Lighting"].map(element=>{
      const primaryRec=roomArchetypeDesigns[primaryKey][element];
      const secondaryRec=roomArchetypeDesigns[secondaryKey][element];
      const tertiaryRec=roomArchetypeDesigns[tertiaryKey][element];
      const details={
        Walls:`Set the main surface with ${primaryRec[0].toLowerCase()}; echo it with ${secondary.materials[0]} as a limited, reversible detail, then use ${tertiary.object.toLowerCase()} to hold a small personal accent.`,
        Flooring:`Begin with ${primaryRec[0].toLowerCase()}; compare ${secondary.materials[0]} as a practical finish note and reserve ${tertiaryRec[2].toLowerCase()} for a secure, replaceable textile detail.`,
        Furniture:`Anchor the arrangement with ${primaryRec[0].toLowerCase()}; bring in ${secondary.materials[0]} through repairable surfaces and keep ${tertiary.object.toLowerCase()} as a changeable focal detail.`,
        Lighting:`Use ${primaryRec[0].toLowerCase()} as the activity-led lighting direction; add ${secondary.materials[0]} through a shade or fitting and treat ${tertiary.object.toLowerCase()} as a small optional accent.`
      }[element];
      return [element,{recommendation:details,primary:primaryRec[0],secondary:secondaryRec[0],tertiary:tertiaryRec[2]}];
    }));
    const materials=[...new Set([...primary.materials.slice(0,2),...secondary.materials.slice(0,2),...tertiary.materials.slice(0,2)])];
    currentHybridDesign={
      id:`hybrid-design-${crypto.randomUUID()}`,
      title:`${primary.concept} · Curated design blend`,
      kind:"hybrid-design",
      archetypes:names,
      identity:`${primary.concept} with material details from ${secondary.concept} and accents from ${tertiary.concept}`,
      colors:blendedColors,
      materials,
      elements,
      createdAt:Date.now(),
      body:`User-curated design roles: ${primary.name} as spatial anchor, ${secondary.name} as material influence, and ${tertiary.name} as accent influence.`
    };
    $("saveHybridDesign").disabled=false;
    $("hybridDesignResult").innerHTML=`<h3>${escapeHtml(currentHybridDesign.identity)}</h3><p class="field-note">Role contributions follow your selected order; they are not assessment scores or claims about a person's preferences.</p><div class="hybrid-palette" aria-label="Combined existing archetype colours">${blendedColors.map(color=>`<span style="--swatch-color:${escapeHtml(color)}" aria-label="${color}"></span>`).join("")}</div><p><strong>Material vocabulary:</strong> ${materials.map(escapeHtml).join(" · ")}</p><p><strong>Signature objects:</strong> ${escapeHtml(primary.object)}, with ${escapeHtml(secondary.object)} and ${escapeHtml(tertiary.object)} available as alternatives or small details.</p><div class="hybrid-element-grid">${Object.entries(elements).map(([element,item])=>`<article><h4>${escapeHtml(element)}</h4><p>${escapeHtml(item.recommendation)}</p><small>Primary: ${escapeHtml(primary.name)} · Secondary: ${escapeHtml(secondary.name)} · Accent: ${escapeHtml(tertiary.name)}</small></article>`).join("")}</div><p>Change any role above to explore a different integrated direction. Adapt the materials, colors, and layout to your actual room, budget, culture, access needs, and taste.</p>`;
  };
  hybridControls.forEach(control=>control.addEventListener("change",()=>{
    currentHybridDesign=null;
    $("saveHybridDesign").disabled=true;
  }));
  $("generateHybridDesign").addEventListener("click",renderHybridDesign);
  $("saveHybridDesign").addEventListener("click",async()=>{
    if(!currentHybridDesign){toast("Create a design blend before saving it.");return;}
    try{await saveDocument("archive",currentHybridDesign.id,currentHybridDesign);upsertArchiveItem(currentHybridDesign);toast("Curated design blend saved to My Archive");}
    catch(error){toast("Could not save this design blend: "+error.message);}
  });
  const renderSensoryMap=()=>{$("sensorySpaceMap").innerHTML=sensoryMapMarkup();};
  sensoryPreferenceFields.forEach(field=>$(`sensoryPreference${field.key}`).addEventListener("change",renderSensoryMap));
  $("saveSensoryPreferences").addEventListener("click",async()=>{
    const preferences=Object.fromEntries(sensoryPreferenceFields.map(field=>[field.key,$(`sensoryPreference${field.key}`).value]));
    try{
      await saveDocument("profile","main",{roomSensoryPreferences:preferences});
      Object.assign(savedSensoryPreferences,preferences);
      state.profile={...state.profile,roomSensoryPreferences:preferences};
      renderSensoryMap();
      toast("Sensory preferences saved privately to your profile");
    }catch(error){toast("Could not save your sensory preferences: "+error.message);}
  });
  const harmonyElements=["Walls","Flooring","Furniture","Lighting"];
  const readHarmonyElements=()=>Object.fromEntries(harmonyElements.map(element=>[
    element,
    {
      color:$(`harmony${element}`).value,
      material:$(`harmonyMaterial${element}`).value
    }
  ]));
  const readHarmonyContext=()=>({
    clearPath:$("harmonyClearPath").checked,
    lowGlare:$("harmonyLowGlare").checked,
    easyCare:$("harmonyEasyCare").checked
  });
  const renderHarmony=()=>{
    const result=analyzeSpatialHarmony(readHarmonyElements(),readHarmonyContext());
    const priorities=[
      readHarmonyContext().clearPath?"Keep the main movement route clear.":"Check the movement route against the room's actual use.",
      readHarmonyContext().lowGlare?"Test reflective finishes and lamp angles to reduce unwanted glare.":"",
      readHarmonyContext().easyCare?"Compare cleaning, repair, and replacement needs before choosing finishes.":""
    ].filter(Boolean);
    $("harmonyResult").innerHTML=`<div class="harmony-score"><strong>${result.coherence}</strong><span>colour relationship index</span></div><p class="field-note">A descriptive hue-relationship summary, not a validated measure of room quality. Accessibility, material compatibility, climate, maintenance, and function require your context.</p><div class="harmony-dimension-grid">${result.dimensions.map(item=>`<article><h3>${escapeHtml(item.label)}</h3><p>${escapeHtml(item.summary)}</p></article>`).join("")}</div><h3>Cross-element relationships</h3><div class="harmony-relationship-grid">${result.relationships.map(item=>`<article><p class="eyebrow">${item.kind==="whole room"?"Whole room":item.kind}</p><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.summary)}</p></article>`).join("")}</div><ul class="harmony-priorities">${priorities.map(item=>`<li>${escapeHtml(item)}</li>`).join("")}</ul><p><strong>Potential conflict:</strong> ${result.dimensions.find(item=>item.label==="Functional conflicts").summary}</p><p><strong>Alternative:</strong> Keep the two largest surfaces in related hues, then move stronger contrast to a smaller furniture or lighting accent. Try samples in the actual room before buying materials.</p>`;
  };
  harmonyElements.forEach(element=>{
    $(`harmony${element}`).addEventListener("change",renderHarmony);
    $(`harmonyMaterial${element}`).addEventListener("change",renderHarmony);
  });
  ["harmonyClearPath","harmonyLowGlare","harmonyEasyCare"].forEach(id=>$(id).addEventListener("change",renderHarmony));
  renderHarmony();
  $("saveHarmonyBtn").addEventListener("click",async()=>{
    const elements=readHarmonyElements(),context=readHarmonyContext();
    const result=analyzeSpatialHarmony(elements,context);
    const item={id:`spatial-harmony-${crypto.randomUUID()}`,title:"Spatial Harmony",kind:"spatial-harmony",elements,context,coherence:result.coherence,dimensions:result.dimensions,relationships:result.relationships,createdAt:Date.now(),body:`${result.coherence} colour relationship index · ${result.relationships.length} cross-element comparisons`};
    try{await saveDocument("archive",item.id,item);upsertArchiveItem(item);toast("Spatial Harmony saved to My Archive");}
    catch(error){toast("Could not save Spatial Harmony: "+error.message);}
  });
  if(designIdentity){
    const elementNames=["Walls","Flooring","Furniture","Lighting"];
    const selectedColors=Object.fromEntries(elementNames.map((element,index)=>[element,colors[index%colors.length]]));
    const selectedDimensions=Object.fromEntries(elementNames.map(element=>[element,"Aesthetic identity"]));
    const renderSignatureSpace=()=>{
      $("signatureSpaceElements").innerHTML=elementNames.map(element=>{
        const recommendation=roomArchetypeDesigns[archetype.name][element];
        const color=selectedColors[element];
        const [focus,detail]=elementDimensionDetails(element,recommendation).find(([label])=>label===selectedDimensions[element]);
        return `<article class="signature-space-element"><span class="signature-colour-dot" style="--swatch-color:${escapeHtml(color)}"></span><div><h3>${element}</h3><p><strong>${escapeHtml(focus)}:</strong> ${escapeHtml(detail)}</p><small>${escapeHtml(color.toUpperCase())} · ${escapeHtml(recommendation[0])}</small></div><div class="signature-space-actions"><button class="text-button" type="button" data-signature-refresh="${element}">Try another palette colour</button><button class="text-button" type="button" data-signature-regenerate="${element}">Refresh this element</button></div></article>`;
      }).join("");
      document.querySelectorAll("[data-signature-refresh]").forEach(button=>button.addEventListener("click",()=>{
        const element=button.dataset.signatureRefresh;
        const currentIndex=roomPaletteColors.indexOf(selectedColors[element]);
        selectedColors[element]=roomPaletteColors[(currentIndex+1)%roomPaletteColors.length];
        renderSignatureSpace();
      }));
      document.querySelectorAll("[data-signature-regenerate]").forEach(button=>button.addEventListener("click",()=>{
        const element=button.dataset.signatureRegenerate;
        const dimensions=elementDimensionDetails(element,roomArchetypeDesigns[archetype.name][element]);
        const currentIndex=dimensions.findIndex(([label])=>label===selectedDimensions[element]);
        selectedDimensions[element]=dimensions[(currentIndex+1)%dimensions.length][0];
        renderSignatureSpace();
      }));
    };
    renderSignatureSpace();
    $("saveSignatureSpaceBtn").addEventListener("click",async()=>{
      const sensoryPreferences=Object.fromEntries(sensoryPreferenceFields.map(field=>[field.key,$(`sensoryPreference${field.key}`).value]));
      const signature={id:`signature-space-${crypto.randomUUID()}`,title:`${designIdentity.concept} · Signature Space`,kind:"signature-space",archetype:archetype.name,identity:designIdentity.concept,philosophy:designIdentity.philosophy,signatureObject:designIdentity.object,materials:designIdentity.materials,sensoryPreferences,elements:Object.fromEntries(elementNames.map(element=>[element,{recommendation:roomArchetypeDesigns[archetype.name][element][0],focus:selectedDimensions[element],detail:elementDimensionDetails(element,roomArchetypeDesigns[archetype.name][element]).find(([label])=>label===selectedDimensions[element])[1],color:selectedColors[element]}])),preferences:$("signaturePreferences").value.trim(),savedAt:Date.now(),body:`${designIdentity.concept} · ${designIdentity.object} · Built from your archetype reflection, sensory preferences, and existing colour palette.`};
      try{await saveDocument("archive",signature.id,signature);upsertArchiveItem(signature);toast("Signature Space saved to My Archive");}
      catch(error){toast("Could not save Signature Space: "+error.message);}
    });
  }
}

const roomArchetypeProfiles={
  "🌫️ The Silent Ache":[["Stimulation","Try a quieter palette with generous open space, then add sensory detail only where it feels welcome."],["Layout","Keep the arrangement simple, with a few comfortable places to pause or reflect."],["Window and light","Consider indirect daylight and adjustable soft lighting."],["Personal touches","Choose a small number of gentle, personally meaningful objects; add more only if you want to."]],
  "🌙 The Wounded Dreamer":[["Stimulation","Muted, expressive colours can offer atmosphere without requiring a highly busy room."],["Layout","A semi-enclosed reading or daydreaming nook can coexist with an open, practical area."],["Window and light","Try filtered daylight or a warm dimmable lamp, with brighter task light available when needed."],["Personal touches","Books, art, or story-related objects can make the room feel like your own imaginative place."]],
  "🫧 The Fragile Survivor":[["Stimulation","Keep the sensory level adjustable: soft textures and familiar colours are options, not rules."],["Layout","A protected-feeling corner may be useful while keeping exits and pathways clear and comfortable."],["Window and light","Try gentle, adjustable light and window coverings that give you control over privacy."],["Personal touches","Use familiar objects or comforting reminders only if they feel supportive to you."]],
  "🌧️ The Quiet Keeper":[["Stimulation","A restrained palette and a few personal details can leave room for quiet reflection."],["Layout","Consider a private place to sit, write, or remember alongside shared-use space."],["Window and light","Diffused daylight and adjustable warm lighting are options for a softer atmosphere."],["Personal touches","Photographs, keepsakes, or memory objects may be meaningful if and when you choose them."]],
  "🧭 The Searching Soul":[["Stimulation","A calm base with a few rotating points of interest can make room for curiosity."],["Layout","Flexible zones can support switching between reading, making, planning, and relaxing."],["Window and light","Use adjustable task lighting and make the most of a view or daylight if available."],["Personal touches","Maps, books, or objects connected to interests can make learning visible in the space."]],
  "🌪️ The Restless Heart":[["Stimulation","Try balancing expressive details with a quieter base so you can change the room's energy."],["Layout","Leave a clear, flexible area for movement and make furniture easy to rearrange when practical."],["Window and light","Adjustable light and ventilation may make it easier to adapt the room to different activities."],["Personal touches","Creative materials or movement-friendly objects can give changing interests a place to land."]],
  "🔥 The Hidden Flame":[["Stimulation","A grounded palette with a chosen bold accent can offer contrast without making the whole room intense."],["Layout","A clear, sturdy arrangement with a distinct work or reset area can support different intentions."],["Window and light","Directional task light can help with focused activities; softer options can remain available."],["Personal touches","Choose symbols, art, or objects that reflect what matters to you, without needing to make the room perform an identity."]],
  "🌿 The Gentle Healer":[["Stimulation","Natural textures and gentle colour are options for a restorative-feeling environment."],["Layout","Create comfortable places for care, rest, and your own everyday needs."],["Window and light","Daylight, plants where practical, and adjustable task lighting can add useful variety."],["Personal touches","Ritual objects or greenery may feel grounding if they fit your routine and care capacity."]],
  "🏔️ The Resilient Wanderer":[["Stimulation","A practical, natural palette can be balanced with details that mark progress or possibility."],["Layout","Clear zones for everyday tasks and rest can make the room easy to navigate."],["Window and light","A clear view or brighter task lighting can be useful where available; comfort and privacy matter too."],["Personal touches","Travel mementos or milestones can be displayed selectively, if they feel encouraging."]],
  "🫀 The Shattered Light":[["Stimulation","Soft colours and tactile options may create a gentler visual impression; choose what feels comfortable."],["Layout","A cozy seating area can be paired with open routes and a layout that feels safe to move through."],["Window and light","Try diffused daylight or adjustable lamps, while keeping control over brightness and privacy."],["Personal touches","Art, photos, or keepsakes can reflect your story at your pace; there is no need to display anything."]],
  "🌞 The Quiet Fighter":[["Stimulation","A calm base with one or two energising accents can keep the room focused but personal."],["Layout","Separate work and rest zones where possible, and keep frequently used items within easy reach."],["Window and light","Task lighting can help you see your work clearly; adjustable ambient light supports other uses."],["Personal touches","A progress board or meaningful reminder can mark effort without turning the room into a demand."]],
  "🌤️ The Gentle Dreamer":[["Stimulation","Light, soft colours can be paired with a few expressive details you enjoy."],["Layout","An airy arrangement with a comfortable reading or resting nook may suit multiple moods."],["Window and light","Use daylight where comfortable and add a warm adjustable lamp for evening activities."],["Personal touches","Dream journals, art, or imaginative objects can make a small corner feel personal."]],
  "🌈 The Radiant Spirit":[["Stimulation","Use colour and pattern where you enjoy them, with quieter areas available for contrast."],["Layout","Flexible seating can make room for both social activities and time alone."],["Window and light","Daylight and adjustable accent lighting can offer different looks across the day."],["Personal touches","Celebration objects, art, or shared memories can bring personality without requiring a particular style."]],
  "🦁 The Brave Heart":[["Stimulation","A confident accent colour can sit alongside a steady base and a comfortable amount of visual detail."],["Layout","Arrange a clear focal point for the activities that matter to you, while keeping movement easy."],["Window and light","A view or task light can support activities when available; choose privacy and glare control as needed."],["Personal touches","Display achievements only if they feel affirming; meaningful objects need not be trophies."]],
  "🔥 The Inner Flame":[["Stimulation","A strong colour or creative display can be balanced with calmer surfaces for flexibility."],["Layout","A small studio-like zone can help keep creative materials accessible and the rest of the room usable."],["Window and light","Adjustable task or studio lighting can make detailed work easier to see."],["Personal touches","Artwork, tools, or works in progress can express your interests in whatever way feels right."]],
  "🕯️ The Guiding Light":[["Stimulation","A warm, quiet palette may suit a space used for reading or thoughtful conversation."],["Layout","Combine a comfortable reading or work spot with seating that can support conversation if wanted."],["Window and light","Balanced daylight and a movable reading lamp can make it easier to use the space at different times."],["Personal touches","Books, notes, and knowledge-related objects can be arranged to suit your interests and available space."]],
  "🌠 The Boundless Dreamer":[["Stimulation","Cosmic or expansive motifs can be accents against a flexible base, if that aesthetic appeals to you."],["Layout","Open floor area and modular furniture can leave room for changing projects and ideas."],["Window and light","A view of the sky is optional; adjustable lighting can create different atmospheres without special equipment."],["Personal touches","Future plans, sketches, or concept objects can make inspiration visible without needing a themed room."]],
  "🎙️ The Brave Creator":[["Stimulation","Expressive colours can be balanced with a simpler background for recording, making, or resting."],["Layout","A compact performance or creation zone can coexist with practical storage and clear pathways."],["Window and light","Adjustable lighting can help with creating or recording; consider glare and shared-room needs."],["Personal touches","Creative tools or finished work can be displayed in a way that feels affirming and private enough."]],
  "❤️‍🔥 The Compassionate Flame":[["Stimulation","Warm colours and comfortable textures can be used in ways that feel inviting to you."],["Layout","Flexible seating can support conversation while preserving a place to rest or spend time alone."],["Window and light","Soft ambient light with task options can suit both shared and individual activities."],["Personal touches","Shared memories or relationship objects may feel meaningful when they reflect your boundaries and preferences."]],
  "🌟 The Luminous Soul":[["Stimulation","A simple palette and open surfaces can be balanced with any colours or textures you personally enjoy."],["Layout","An uncluttered path and a comfortable place to pause can make the room easier to use."],["Window and light","Soft daylight or adjustable ambient light are options; keep task lighting available when useful."],["Personal touches","Reflective objects or meaningful symbols are entirely optional; let your own beliefs and tastes lead."]]
};

const roomArchetypeDesigns={
  "🌫️ The Silent Ache":{Walls:["Matte fog greys and limewash texture","A muted surface may offer a visually quieter backdrop for this reflective archetype.","A gentle invitation to reconnect with personally meaningful details."],Flooring:["Pale washed natural wood","A light, natural-looking surface can create a simple visual base.","An unhurried, grounded feeling, if that material suits your space."],Furniture:["Light, minimal furniture with open space","Fewer visual obstacles can make a small room feel more open.","Room to re-enter activities or add objects gradually."],Lighting:["Diffused daylight with sheer curtains","Filtered light gives you an option between direct sun and a dim room.","A softer transition between daylight and indoor activities."]},
  "🌙 The Wounded Dreamer":{Walls:["Muted plum, dusk violet, or twilight-inspired textures","A personal colour story can give imaginative reflection a visual place.","An invitation to daydream, write, or explore ideas."],Flooring:["Soft layered rugs or a comfortable, easy-care surface","A soft area can distinguish a rest or reading nook.","A sense of comfort underfoot where it is safe and practical."],Furniture:["Curved lounge seating or a cozy reading chair","A defined nook can make room for quiet creative activity.","A comfortable place for reading, imagining, or making."],Lighting:["A dimmable warm pendant or a gentle accent lamp","Adjustable light lets you choose the atmosphere for different tasks.","A flexible setting for evening reflection or creative work."]},
  "🫧 The Fragile Survivor":{Walls:["Soft mist blue with warm neutral accents","Gentle contrast can create a less visually demanding option.","A familiar, comfortable backdrop that you can change to suit yourself."],Flooring:["Textured cork or a cushioned, secure rug","Tactile materials can be explored as a comfort preference.","A more comfortable place to stand or sit, if it works for your access needs."],Furniture:["Soft-edged furniture with clear walkways","Rounded shapes and visible routes can be chosen to fit personal comfort.","An approachable layout that remains easy to navigate."],Lighting:["Layered, adjustable warm lighting","Multiple light sources allow brightness to change with the task.","More control over brightness and glare throughout the day."]},
  "🌧️ The Quiet Keeper":{Walls:["Rainstone greys with subtle vertical texture","A restrained natural palette offers a quiet setting for reflection.","A personal space for writing, remembering, or simply resting."],Flooring:["Weathered oak tones or matte stone-look flooring","A subdued floor can complement a reflective room without dominating it.","A steady visual base for everyday movement."],Furniture:["A comfortable reflective chair with a writing surface","A dedicated spot can make journaling or quiet time easier to begin.","A place to reflect at your own pace."],Lighting:["Diffused daylight or adjustable soft lamps","Layered options give you control over how bright the room feels.","A comfortable setting for reading, writing, or rest."]},
  "🧭 The Searching Soul":{Walls:["Cartographic details or neutral explorer tones","Maps and neutral surfaces can make interests visible without prescribing them.","A prompt for curiosity and exploration."],Flooring:["Distinct flooring or rugs to mark flexible zones","Small visual boundaries can help distinguish different activities.","A clearer transition between work, learning, and rest."],Furniture:["Modular, adaptable furniture","Movable pieces let the room change as your interests or needs do.","Room to experiment with different arrangements."],Lighting:["Directional, adjustable task lighting","A movable task light can follow different projects and reading needs.","A clear work area for exploring one interest at a time."]},
  "🌪️ The Restless Heart":{Walls:["Warm neutral gradients with a chosen energetic accent","A base-and-accent approach allows expression without making every surface busy.","A visual outlet for energy that remains easy to adapt."],Flooring:["A movable patterned rug in a clear activity area","A rug can define a zone while leaving other floor space open.","A visible place for movement or changing activities."],Furniture:["Swivel seating or movable ottomans","Flexible furniture can be rearranged for different uses.","More choice in how you sit, move, or use the room."],Lighting:["Adjustable lamps with more than one brightness level","Independent light sources let you adjust the room to the task.","Options for changing the atmosphere without redesigning the space."]},
  "🔥 The Hidden Flame":{Walls:["A deep ember accent with a softer neutral base","A limited accent can express intensity without overwhelming the whole room.","A personal signal of what matters to you."],Flooring:["Dark wood tones or a durable matte surface","A durable, low-glare surface may fit a practical design preference.","A room that feels sturdy and straightforward to maintain."],Furniture:["Structured, durable furniture with clear purposes","Defined work and rest pieces can make activities easier to distinguish.","A practical setting for focused projects or downtime."],Lighting:["Focused task lighting with softer ambient options","Task and ambient lights give you a choice between focus and general use.","A clear work area and a calmer option for other moments."]},
  "🌿 The Gentle Healer":{Walls:["Soft sage greens or botanical details","Nature-inspired colours and imagery can reflect an interest in natural forms.","A personal reminder of care, renewal, or the outdoors."],Flooring:["Natural-looking bamboo, cork, or easy-care alternatives","Natural textures can be selected to suit comfort, cleaning, and budget.","A connection to materials or textures you enjoy."],Furniture:["Soft, organic shapes with comfortable support","Comfortable seating can serve both everyday tasks and rest.","A place to pause and care for your own needs."],Lighting:["Daylight with adjustable lamps and optional greenery","Daylight and plants can be incorporated when practical and welcome.","A brighter, more personal environment without adding a care burden."]},
  "🏔️ The Resilient Wanderer":{Walls:["Stone-grey or mountain-inspired textures","A natural motif can reflect an interest in landscapes and journeys.","A visual reminder of places or goals meaningful to you."],Flooring:["Durable natural textures or a secure low-pile rug","Durability and grip can be prioritized for the room's actual use.","A practical surface that fits your mobility and maintenance needs."],Furniture:["Functional, adaptable pieces with useful storage","Purposeful storage can keep important objects accessible.","A more workable setup for everyday tasks."],Lighting:["Bright task light with a comfortable ambient option","Different light sources can serve focused tasks and general use.","A useful balance for projects and rest."]},
  "🫀 The Shattered Light":{Walls:["Blush tones or softly reflective accents","A gentle colour or reflective detail can be tested on a small surface first.","A personal expression of change, if that symbolism resonates with you."],Flooring:["A soft, secure rug over a practical floor","A rug can add texture while being chosen for safe placement and upkeep.","A comfortable place to sit or stand, where practical."],Furniture:["Comfortable lounge seating with supportive cushions","A supportive seat can be selected for how you like to rest or reflect.","A welcoming place to pause or express yourself."],Lighting:["Soft ambient lamps with adjustable brightness","Adjustability lets you choose a level that feels comfortable.","A gentler option for quiet activities, with brighter task lighting available."]},
  "🌞 The Quiet Fighter":{Walls:["Muted sunrise amber with a calm base colour","A warm accent can mark a purposeful area without dominating the room.","A visual reminder of a small goal or next step."],Flooring:["Stable warm wood tones or a secure easy-care surface","A practical, stable surface supports the room's everyday function.","A dependable base suited to your movement and cleaning needs."],Furniture:["A functional desk and a separate place to rest","Distinct zones can make it easier to switch between tasks and breaks.","A room that makes both effort and rest visible."],Lighting:["Focused task lighting with adjustable ambient light","Good task lighting can make reading or work easier to see.","A more usable workspace and flexibility for winding down."]},
  "🌤️ The Gentle Dreamer":{Walls:["Soft pastel sky tones with a favourite accent","A soft base leaves room for colours or images you enjoy.","A hopeful, personal backdrop for creative thought."],Flooring:["Light-coloured carpet or a soft, secure rug","A soft surface can define a comfortable corner where it suits the home.","A cozy place for reading or resting."],Furniture:["A comfortable canopy-style nook or flexible lounge seat","A cozy zone can be created with simple furniture rather than special pieces.","A private spot for reading, relaxing, or imagining."],Lighting:["Warm, adjustable ambient lighting","A warm lamp can add an option beyond overhead lighting.","A welcoming setting for evening activities."]},
  "🌈 The Radiant Spirit":{Walls:["A few joyful colours or layered colour accents","Colour can express personal taste when used in amounts that feel comfortable.","A lively visual point chosen by you."],Flooring:["Playful patterns in a small rug or defined zone","A small pattern is easy to change if your preference shifts.","A playful detail without committing the whole floor."],Furniture:["Flexible multi-purpose seating","Movable seating can work for company, hobbies, or solo use.","A room that adapts to different social and personal activities."],Lighting:["Bright task light plus optional colour accents","Task lighting and decorative lighting serve different purposes.","A choice between practical visibility and a more expressive mood."]},
  "🦁 The Brave Heart":{Walls:["A chosen golden or bold accent with a neutral base","A single focal accent can express confidence while leaving other surfaces flexible.","A visible reminder of a value or goal that matters to you."],Flooring:["Durable wood tones or a practical easy-care surface","A durable surface can suit a high-use room when it fits your budget.","A dependable floor for everyday use."],Furniture:["Supportive seating and a clear focal work or display area","Furniture can be selected for comfort, task, and available space rather than status.","A setup that makes important activities easier to begin."],Lighting:["A focused lamp for tasks with optional accent lighting","Lighting can make a work area clear without relying on dramatic effects.","Better visibility for activities you choose."]},
  "🔥 The Inner Flame":{Walls:["Deep crimson or plum accents against a calm base","A controlled accent can express creative intensity while keeping the room adaptable.","A distinctive background for making or displaying work."],Flooring:["Dark wood tones or a practical studio-friendly surface","An easy-to-clean surface may be useful for messy creative activities.","A more workable area for creative projects."],Furniture:["A multi-purpose creative desk with accessible storage","A compact workstation can keep tools reachable and surfaces usable.","A place to start and pause projects more easily."],Lighting:["Adjustable task or studio lighting","A movable lamp can bring light to detailed work.","More control over visibility during creative activities."]},
  "🕯️ The Guiding Light":{Walls:["Warm ivory with books, art, or a meaningful display","Warm neutrals can provide a simple setting for reading or conversation.","A personal place for learning or sharing ideas."],Flooring:["A woven rug or warm neutral flooring","A rug can define a reading or conversation area if it suits the room.","A softer boundary between activities."],Furniture:["Comfortable reading and conversation seating","Seating arranged for reading or conversation can be changed to fit the room.","A useful place for quiet learning or welcoming others."],Lighting:["A reading lamp with warm ambient lighting","A dedicated reading light can reduce reliance on one overhead source.","More comfortable visibility for reading and conversation."]},
  "🌠 The Boundless Dreamer":{Walls:["Cosmic blues or star-inspired details as optional accents","A motif can reflect an interest in space or possibility without requiring a themed room.","A visual prompt for future ideas and creative projects."],Flooring:["A light, practical surface with a small reflective accent","A light surface or subtle accent can keep the overall design flexible.","A brighter visual base if that suits your room."],Furniture:["Modular seating that can shift between activities","Modular pieces can adapt as projects or uses change.","Room to brainstorm, relax, or work on different projects."],Lighting:["Adjustable ambient lighting rather than specialized projections","A flexible lamp can change the room's atmosphere without expensive equipment.","More choice across creative and everyday activities."]},
  "🎙️ The Brave Creator":{Walls:["Coral or expressive accents against a simple backdrop","A distinct accent can bring personality while keeping a useful background for creative work.","A personal setting for making or sharing work."],Flooring:["A durable, darker rug or practical creative-work surface","A defined, easy-care area can help separate creative work from other activities.","A contained place for projects, where practical."],Furniture:["A desk or seating arrangement for recording, making, or performing","A dedicated workstation can support the activity without taking over the whole room.","A clearer start point for creative work."],Lighting:["Adjustable task lighting with optional decorative accents","A movable lamp can improve task visibility without requiring stage equipment.","A useful workspace that still reflects your style."]},
  "❤️‍🔥 The Compassionate Flame":{Walls:["Warm terracotta or blush accents with a neutral base","Warm colours can express a preference for welcoming spaces without defining how anyone should feel.","A personal touch in a shared or private room."],Flooring:["A comfortable woven rug in an easy-to-maintain area","A rug can define a conversation space if it is secure and practical.","A softer-feeling area for sitting together."],Furniture:["Flexible seating that can be arranged for conversation","A movable arrangement lets you choose between gathering and personal space.","More options for social time and quiet time."],Lighting:["Warm ambient light with separate task lighting","Separate lights can support conversation, reading, or practical tasks.","A welcoming option without sacrificing useful visibility."]},
  "🌟 The Luminous Soul":{Walls:["Pearl, soft neutral, or iridescent accents if you enjoy them","A light palette can create visual simplicity, while personal accents keep it individual.","A reflective space shaped by your own preferences or beliefs."],Flooring:["A light, easy-care surface or a secure soft rug","Practical texture and maintenance can guide the choice more than appearance alone.","A clear, comfortable surface for your daily routines."],Furniture:["Simple, comfortable seating with open pathways","Keeping pathways clear can make a room easier to use while maintaining a calm look.","A comfortable place to pause or reflect."],Lighting:["Soft ambient light with a separate task lamp","Layered lighting gives you a choice between general and focused light.","A flexible setting for reflection and everyday tasks."]}
};

const savedColorProfiles = [
  {range:[0,5],title:"Muted Earth",note:"Soft grounding tones for sensitivity and quiet reflection.",core:["#B2BEB5","#C4AEAD","#E5E5E5","#A9B3BC","#C7D3C4"],support:["#FFF5E1","#F6D1D1","#FFD9B3","#A3C4F3","#D3F0E1"]},
  {range:[6,10],title:"Twilight Bloom",note:"Dusky violet and dreamy tones for an imaginative palette.",core:["#7B5E87","#C68FA7","#2E3A59","#708090","#BFA0C9"],support:["#D6C3E0","#A3C4F3","#FFF9C4","#BFF0D4","#FFBFA3"]},
  {range:[11,15],title:"Gentle Shelter",note:"Cool protective hues with soft warmth and steady neutrals.",core:["#8C9BA5","#2E5266","#B1A7A6","#5A6A7B","#4B4B4B"],support:["#E6D7B9","#CDE7F0","#FFD6C2","#A8C1A3","#F7D594"]},
  {range:[16,20],title:"Rainwater Calm",note:"Reflective greys and softened neutrals.",core:["#4F5B66","#6B7B8C","#A9A49B","#5C5C5C","#B4A7B1"],support:["#FFE4B2","#F7D1D1","#BDE0EB","#D6C3E0","#D8E3D0"]},
  {range:[21,25],title:"Explorer Map",note:"Cartographic and curiosity-led tones.",core:["#BCC0C0","#609EA2","#D3C5A9","#4E6E8E","#A3988A"],support:["#A7E6AF","#A3C4F3","#FFF9B3","#FFAB91","#E6D0F0"]},
  {range:[26,30],title:"Motion Ember",note:"Energetic warm neutrals with contrasting cool accents.",core:["#D98E50","#C75D5D","#607D8B","#5C5C5C","#B1A7A6"],support:["#FF7F50","#FFE066","#A3E4C6","#A3C4F3","#F7D594"]},
  {range:[31,35],title:"Controlled Fire",note:"Deep reds and grounded darks with bright accents.",core:["#D33F49","#800020","#4B4B4B","#D98352","#8B3A3A"],support:["#FFC069","#3EC1CD","#F7D594","#8ABF8C","#A3C4F3"]},
  {range:[36,40],title:"Healing Grove",note:"Botanical greens, soft blues, and warm neutrals.",core:["#A3BFA8","#7FB7B7","#B2D4E1","#F5F1E3","#D8A7A7"],support:["#FFDAB3","#FFF9B3","#E6D0F0","#A3C4F3","#B7D3B3"]},
  {range:[41,45],title:"Mountain Path",note:"Stone-inspired hues with deep teal and warm brown.",core:["#7A7A7A","#356B6B","#8C5E4F","#BFC1C2","#2E3A59"],support:["#FFD966","#B3E0C3","#A3C4F3","#FFB6A3","#D6C3E0"]},
  {range:[46,50],title:"Broken Prism",note:"Soft blush and reflective tones.",core:["#F3C6C6","#C5C5C5","#D7C7E1","#EDE0D4","#BFDCE7"],support:["#FFBFA3","#FFE066","#BDE0D4","#A3C4F3","#FFDAB3"]},
  {range:[51,55],title:"Sunrise Discipline",note:"Amber and oak tones with deep charcoal and navy.",core:["#B65A4C","#4B4B4B","#2E3A59","#A89F91","#708238"],support:["#FFD966","#A3C4F3","#FF7F50","#FFDAB3","#F7D594"]},
  {range:[56,60],title:"Cloudlight Hope",note:"Pastel sky tones with soft warm accents.",core:["#A3C4F3","#D6C3E0","#FFDAB3","#B3E0C3","#F5F1E3"],support:["#FFF066","#FFB6A3","#BDE0D4","#EADCF7","#F7D1D1"]},
  {range:[61,65],title:"Joy Horizon",note:"Bright colours for a lively, expressive palette.",core:["#FFE066","#FF7F50","#A3C4F3","#E6D0F0","#FFF5E1"],support:["#FFD966","#B3E0C3","#FFDAB3","#F7D1D1","#BDE0D4"]},
  {range:[66,70],title:"Bravery Gold",note:"Warm gold and red paired with grounded neutrals.",core:["#E1A93C","#C75D5D","#4B4B4B","#B89F91","#356B6B"],support:["#A3C4F3","#FF7F50","#BDE0D4","#F7D594","#FFE066"]},
  {range:[71,75],title:"Creative Inferno",note:"High-energy reds and warm accents with deep plum.",core:["#D33F49","#9B2C60","#D98352","#4B4B4B","#6F2B6F"],support:["#FF7F50","#FFF066","#B3E0C3","#E6D0F0","#FFDAB3"]},
  {range:[76,80],title:"Wisdom Candle",note:"Warm parchment and calm neutrals.",core:["#356B6B","#A3BFA8","#7B8C99","#4B4B4B","#F5F1E3"],support:["#A3C4F3","#FFD966","#FFDAB3","#E6D0F0","#B3E0C3"]},
  {range:[81,85],title:"Cosmic Vision",note:"Expansive blue-violet shades with bright highlights.",core:["#4A90E2","#9B59B6","#7FD8D8","#FFF5B3","#C5C5C5"],support:["#FF7F50","#B3E0C3","#A3C4F3","#FFD966","#E6D0F0"]},
  {range:[86,90],title:"Visible Voice",note:"Expressive coral and red paired with teal and soft neutrals.",core:["#FF7F50","#D33F49","#356B6B","#4B4B4B","#FFDAB3"],support:["#A3C4F3","#B3E0C3","#FFE066","#E6D0F0","#FFF5E1"]},
  {range:[91,95],title:"Loving Flame",note:"Warm reds and apricot balanced by gentle complementary shades.",core:["#E74C3C","#FF7F50","#F7D1D1","#FFDAB3","#BDE0D4"],support:["#A3C4F3","#FFE066","#E6D0F0","#B3E0C3","#F7D594"]},
  {range:[96,100],title:"Luminous Peace",note:"Bright soft neutrals with sky, lilac, and green accents.",core:["#FFE4B2","#FFF5E1","#CDE7F0","#E6D0F0","#B3E0C3"],support:["#FFB6A3","#FFD966","#A3C4F3","#FFDAB3","#F7D1D1"]}
];

function describeAnalysisColor(hex) {
  const channels=hex.match(/[a-f\d]{2}/gi).map(value=>parseInt(value,16)/255);
  const [red,green,blue]=channels;
  const max=Math.max(...channels),min=Math.min(...channels),delta=max-min;
  const lightness=(max+min)/2;
  const saturation=delta===0?0:delta/(1-Math.abs(2*lightness-1));
  let hue=0;
  if(delta){
    if(max===red)hue=60*(((green-blue)/delta)%6);
    else if(max===green)hue=60*((blue-red)/delta+2);
    else hue=60*((red-green)/delta+4);
    if(hue<0)hue+=360;
  }
  const family=saturation<.12
    ?lightness>.82?"soft white":lightness<.18?"deep neutral":"neutral"
    :hue<18||hue>=345?"red":hue<42?"orange":hue<68?"yellow":hue<155?"green":hue<195?"teal":hue<250?"blue":hue<290?"violet":"pink";
  const intensity=saturation<.22?"muted":saturation<.55?"soft":"vivid";
  const tone=lightness<.28?"deep":lightness<.48?"grounded":lightness<.72?"balanced":"light";
  const notes={
    red:"A warm accent that can add contrast and visual emphasis. Try it in small areas alongside a calmer base.",
    orange:"A warm accent often used to make a palette feel welcoming. Pair it with a quieter neutral if you want balance.",
    yellow:"A bright note that can help a detail stand out. Softer versions may feel easier to combine across a larger area.",
    green:"A nature-inspired colour that pairs readily with wood tones and gentle neutrals.",
    teal:"A blue-green bridge that can add a clear accent without dominating the full palette.",
    blue:"A cool-toned option that can work as a calm visual base or a crisp contrast, depending on shade and context.",
    violet:"A distinctive accent that can bring depth and individuality to a palette.",
    pink:"A flexible accent that can read soft or bold depending on its saturation and surrounding colours.",
    "soft white":"A light neutral that gives stronger colours room to stand out.",
    "deep neutral":"A grounding dark neutral that adds contrast and visual weight.",
    neutral:"A low-chroma neutral that can help neighbouring colours share the palette."
  };
  const name=`${tone[0].toUpperCase()+tone.slice(1)} ${intensity} ${family}`;
  return {family,name,note:notes[family]};
}

function colorContrastRatio(foreground,background) {
  const luminance=hex=>{
    if(!/^#[a-f\d]{6}$/i.test(hex))return null;
    const channels=[1,3,5].map(index=>parseInt(hex.slice(index,index+2),16)/255);
    const linear=channels.map(channel=>channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4);
    return .2126*linear[0]+.7152*linear[1]+.0722*linear[2];
  };
  const first=luminance(foreground),second=luminance(background);
  if(first===null||second===null)return null;
  return (Math.max(first,second)+.05)/(Math.min(first,second)+.05);
}

function composeColorHarmony(baseColor,mode,saturationScale=1,lightnessShift=0) {
  const parsed=parseHexColor(baseColor);
  if(!parsed)throw new TypeError("Choose a valid six-digit HEX colour.");
  const base=rgbToHsl(parsed);
  const offsets={
    complementary:[0,180,180,0,180],
    analogous:[-40,-20,0,20,40],
    triadic:[0,120,240,120,240],
    monochromatic:[0,0,0,0,0]
  }[mode];
  if(!offsets)throw new RangeError("Choose a supported colour harmony.");
  const lightnessOffsets=mode==="monochromatic"?[-.24,-.12,0,.12,.24]:[0,.05,-.05,.1,-.1];
  return offsets.map((offset,index)=>hslToHex({
    hue:base.hue+offset,
    saturation:Math.max(0,Math.min(1,base.saturation*saturationScale)),
    lightness:Math.max(.06,Math.min(.94,base.lightness+lightnessShift+lightnessOffsets[index]))
  }));
}

function makePaletteArtwork(colors,style,shape,seed,background) {
  const safeColors=colors.filter(color=>parseHexColor(color));
  if(safeColors.length<3)throw new Error("Artwork needs at least three valid palette colours.");
  if(!["Geometric","Organic","Abstract","Minimalist","Fluid","Layered","Architectural"].includes(style)){
    throw new RangeError("Choose a supported artwork style.");
  }
  if(!parseHexColor(background?.start)||!parseHexColor(background?.end)||!Number.isFinite(background.angle)||background.angle<0||background.angle>360){
    throw new TypeError("Artwork backgrounds need two valid HEX colours and a supported gradient angle.");
  }
  const starPoints=Array.from({length:10},(_,index)=>{
    const angle=-Math.PI/2+index*Math.PI/5,radius=index%2===0?280:120;
    return `${420+Math.cos(angle)*radius},${300+Math.sin(angle)*radius}`;
  }).join(" ");
  const shapeMarkup={
    Circle:`<circle cx="420" cy="300" r="280"/>`,
    Oval:`<ellipse cx="420" cy="300" rx="390" ry="260"/>`,
    "Rounded square":`<rect x="140" y="20" width="560" height="560" rx="96"/>`,
    Diamond:`<polygon points="420,24 800,300 420,576 40,300"/>`,
    Hexagon:`<polygon points="420,20 760,180 760,420 420,580 80,420 80,180"/>`,
    Arch:`<path d="M120 580V300A300 300 0 0 1 720 300V580Z"/>`,
    Star:`<polygon points="${starPoints}"/>`
  }[shape];
  if(!shapeMarkup)throw new RangeError("Choose a supported artwork shape.");
  let hash=0;
  for(const char of `${style}:${seed}`)hash=(hash*31+char.charCodeAt(0))>>>0;
  const shapes=safeColors.map((color,index)=>{
    const next=(hash+index*73)%1000;
    const x=40+(next%760),y=35+((next*17)%480),size=30+((next*7)%105);
    if(style==="Organic")return `<ellipse cx="${x}" cy="${y}" rx="${size}" ry="${Math.max(18,Math.round(size*.58))}" transform="rotate(${next%360} ${x} ${y})" fill="${color}" opacity=".72"/>`;
    if(style==="Fluid")return `<path d="M${x-size} ${y}C${x-size*.6} ${y-size*1.3} ${x+size*.7} ${y+size*1.2} ${x+size} ${y-size*.1}C${x+size*.3} ${y+size*.9} ${x-size*.5} ${y+size*.7} ${x-size} ${y}Z" fill="${color}" opacity=".68"/>`;
    if(style==="Architectural")return `<path d="M${x} 560V${y+size}H${x+size}V${y}H${x+size*.55}V${y-size*.4}H${x+size*.25}V${y}H${x}Z" fill="${color}" opacity=".78"/>`;
    if(style==="Minimalist")return `<circle cx="${x}" cy="${y}" r="${Math.max(22,size*.55)}" fill="${color}" opacity=".82"/>`;
    if(style==="Layered")return `<path d="M${x-size} ${y+size*.45}L${x-size*.2} ${y-size*.5}L${x+size*.6} ${y+size*.35}L${x+size} ${y-size*.1}L${x+size} ${y+size}L${x-size} ${y+size}Z" fill="${color}" opacity=".52"/><path d="M${x-size*.6} ${y+size*.7}L${x+size*.15} ${y-size*.1}L${x+size} ${y+size*.7}Z" fill="${color}" opacity=".7"/>`;
    if(style==="Abstract")return `<rect x="${x-size}" y="${y-size*.65}" width="${size*2}" height="${size*1.3}" transform="rotate(${next%80-40} ${x} ${y})" rx="${next%18}" fill="${color}" opacity=".7"/>`;
    return `<polygon points="${x},${y-size} ${x+size},${y} ${x},${y+size} ${x-size},${y}" fill="${color}" opacity=".76"/>`;
  }).join("");
  const radians=(background.angle-90)*Math.PI/180;
  const dx=Math.cos(radians)*.5,dy=Math.sin(radians)*.5;
  const gradientId=`palette-art-bg-${seed}`,clipId=`palette-art-clip-${seed}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 600" role="img" aria-label="${escapeHtml(shape.toLowerCase())}-shaped ${escapeHtml(style.toLowerCase())} artwork generated from your palette"><defs><linearGradient id="${gradientId}" x1="${50-dx*100}%" y1="${50-dy*100}%" x2="${50+dx*100}%" y2="${50+dy*100}%"><stop stop-color="${background.start}"/><stop offset="1" stop-color="${background.end}"/></linearGradient><clipPath id="${clipId}" clipPathUnits="userSpaceOnUse">${shapeMarkup}</clipPath></defs><g clip-path="url(#${clipId})"><rect width="840" height="600" fill="url(#${gradientId})"/>${shapes}<path d="M0 500Q210 430 420 520T840 490V600H0Z" fill="${safeColors[2]}" opacity=".35"/></g></svg>`;
}

function renderAnalysisSwatches(colors,group) {
  return `<div class="color-swatch-grid" aria-label="${group} colours">${colors.map((color,index)=>{
    const description=describeAnalysisColor(color);
    return `<button class="color-swatch-card" type="button" data-analysis-color="${color}" data-color-group="${group}" aria-label="${group} colour ${index+1}: ${description.name}, ${color}" aria-pressed="false">
      <span class="color-swatch-chip" style="--swatch-color:${color}" aria-hidden="true"></span>
      <span class="color-swatch-info"><strong>${escapeHtml(description.name)}</strong><small>${color}</small></span>
      <span class="color-swatch-index">${String(index+1).padStart(2,"0")}</span>
    </button>`;
  }).join("")}</div>`;
}

function renderRoomAnalysisIllustration(colors) {
  const [wall,wallSide,furniture,accent,light]=colors;
  const id=`room-${crypto.randomUUID().replace(/-/g,"")}`;
  return `<svg class="room-analysis-illustration" viewBox="0 0 680 560" role="img" aria-labelledby="${id}-title ${id}-description" xmlns="http://www.w3.org/2000/svg">
    <title id="${id}-title">A small, flexible room in perspective</title>
    <desc id="${id}-description">An illustrated room with two walls, a window, floor, rug, bed, desk, chair, plant, and adjustable lights. Select an element to see room-planning ideas.</desc>
    <defs>
      <linearGradient id="${id}-wall-a" x2="1"><stop stop-color="${wallSide}"/><stop offset="1" stop-color="${wall}"/></linearGradient>
      <linearGradient id="${id}-wall-b" x2="1"><stop stop-color="${wall}"/><stop offset="1" stop-color="${wallSide}"/></linearGradient>
      <linearGradient id="${id}-floor" x2="1" y2="1"><stop stop-color="#d8cbb7"/><stop offset="1" stop-color="#9d8b75"/></linearGradient>
      <linearGradient id="${id}-glass" x2="0" y2="1"><stop stop-color="#d9eff5"/><stop offset="1" stop-color="#82b7ca"/></linearGradient>
      <radialGradient id="${id}-light"><stop stop-color="${light}" stop-opacity=".85"/><stop offset="1" stop-color="${light}" stop-opacity="0"/></radialGradient>
      <filter id="${id}-shadow" x="-30%" y="-30%" width="160%" height="170%"><feGaussianBlur stdDeviation="9"/></filter>
    </defs>
    <ellipse cx="340" cy="500" rx="240" ry="38" fill="#26352f" opacity=".16" filter="url(#${id}-shadow)"/>
    <g class="room-illustration-layer">
      <polygon class="room-part-shape" points="95,390 340,515 585,390 340,265" fill="url(#${id}-floor)" stroke="#fffaf0" stroke-opacity=".55" stroke-width="2"/>
      <path d="M167 404 340 493 513 404M218 379 340 442 462 379M278 348 340 380 402 348" fill="none" stroke="#766954" stroke-opacity=".22" stroke-width="3"/>
      <polygon points="250,419 340,465 430,419 340,373" fill="${accent}" opacity=".72"/>
    </g>
    <g class="room-illustration-layer">
      <polygon class="room-part-shape" points="95,390 95,150 340,30 340,265" fill="url(#${id}-wall-a)" stroke="#fffaf0" stroke-opacity=".5" stroke-width="2"/>
      <polygon class="room-part-shape" points="340,265 340,30 585,150 585,390" fill="url(#${id}-wall-b)" stroke="#fffaf0" stroke-opacity=".5" stroke-width="2"/>
      <polygon points="145,180 248,130 248,270 145,321" fill="#6c5347" opacity=".34"/>
      <polygon points="154,179 240,137 240,264 154,307" fill="url(#${id}-glass)" stroke="#f8f2e7" stroke-width="6"/>
      <path d="M197 158v128M154 243l86-42" stroke="#fffaf0" stroke-width="5" opacity=".75"/>
      <polygon points="430,111 493,142 493,207 430,176" fill="${accent}" opacity=".86"/>
      <polygon points="439,121 484,143 484,190 439,168" fill="#fffaf0" opacity=".72"/>
    </g>
    <g class="room-illustration-layer">
      <ellipse cx="228" cy="433" rx="95" ry="21" fill="#28352f" opacity=".18"/>
      <polygon points="134,364 234,414 234,447 134,397" fill="${furniture}"/>
      <polygon points="134,397 234,447 234,472 134,421" fill="#5b594f"/>
      <polygon points="134,346 234,396 234,414 134,364" fill="#f3e7d4"/>
      <polygon points="147,351 187,371 187,394 147,374" fill="#fffaf0"/>
      <polygon points="190,372 224,389 224,411 190,394" fill="#e1c9ad"/>
      <polygon points="390,355 470,396 470,411 390,370" fill="${furniture}"/>
      <polygon points="390,370 470,411 470,431 390,390" fill="#4a514b"/>
      <polygon points="470,396 493,385 493,402 470,411" fill="${accent}"/>
      <path d="M401 390v31m57-2v30m18-56v37" stroke="#3b403b" stroke-width="7"/>
      <polygon points="343,319 366,307 397,323 374,336" fill="${furniture}"/>
      <path d="M356 328v47m28-32v34" stroke="#51483e" stroke-width="6"/>
      <rect x="320" y="304" width="12" height="32" rx="3" fill="#66835f"/>
      <circle cx="326" cy="295" r="18" fill="#7f9d70"/><circle cx="310" cy="304" r="13" fill="#92aa78"/><circle cx="339" cy="307" r="14" fill="#a1b986"/>
    </g>
    <g class="room-illustration-layer">
      <circle cx="492" cy="92" r="72" fill="url(#${id}-light)"/>
      <path d="M492 28v49" stroke="#51483e" stroke-width="3"/>
      <path d="M474 80h36l-7 23h-22z" fill="${light}" stroke="#fffaf0" stroke-width="2"/>
      <path d="m492 106-54 147h108z" fill="${light}" opacity=".14"/>
      <path d="M279 354v27" stroke="#5d5041" stroke-width="5"/><path d="M264 350h30l-5 12h-20z" fill="${light}"/>
    </g>
    <g class="room-hit-areas">
      <g class="room-part" data-room-part="Walls" tabindex="0" role="button" aria-label="Explore wall and window ideas">
        <path class="room-part-shape" d="M95 390V150L340 30 585 150V390L340 265Z" fill="transparent" pointer-events="all"/>
      </g>
      <g class="room-part" data-room-part="Flooring" tabindex="0" role="button" aria-label="Explore flooring ideas">
        <polygon class="room-part-shape" points="95,390 340,515 585,390 340,265" fill="transparent" pointer-events="all"/>
      </g>
      <g class="room-part" data-room-part="Furniture" tabindex="0" role="button" aria-label="Explore furniture and layout ideas">
        <polygon class="room-part-shape" points="125,335 246,396 246,480 125,420" fill="transparent" pointer-events="all"/>
        <polygon class="room-part-shape" points="376,343 503,382 503,457 376,398" fill="transparent" pointer-events="all"/>
        <polygon class="room-part-shape" points="315,280 405,314 405,380 315,345" fill="transparent" pointer-events="all"/>
      </g>
      <g class="room-part" data-room-part="Lighting" tabindex="0" role="button" aria-label="Explore adjustable lighting ideas">
        <circle class="room-part-shape" cx="492" cy="90" r="52" fill="transparent" pointer-events="all"/>
        <ellipse class="room-part-shape" cx="279" cy="361" rx="26" ry="25" fill="transparent" pointer-events="all"/>
      </g>
    </g>
  </svg>`;
}

async function createArchetypeShareCardBlob(archetype,mantra,colors) {
  const canvas=document.createElement("canvas");
  canvas.width=1080;canvas.height=1350;
  const context=canvas.getContext("2d");
  if(!context)throw new Error("Your browser could not prepare the share card.");
  const background=context.createLinearGradient(0,0,1080,1350);
  background.addColorStop(0,"#1b0013");background.addColorStop(.58,"#390522");background.addColorStop(1,"#4a1233");
  context.fillStyle=background;context.fillRect(0,0,1080,1350);
  context.fillStyle="#ffffff0c";context.beginPath();context.arc(890,205,265,0,Math.PI*2);context.fill();
  context.fillStyle="#ffffff0a";context.beginPath();context.arc(140,1130,330,0,Math.PI*2);context.fill();
  const logo=new Image();
  logo.src=new URL("logo.png",location.href).href;
  await logo.decode();
  context.drawImage(logo,80,48,116,116);
  context.fillStyle="#d5afc1";context.font="700 30px Segoe UI, sans-serif";context.fillText("Mawaysu",222,99);
  context.fillStyle="#f3e6edb8";context.font="500 18px Segoe UI, sans-serif";context.fillText("TO KNOW YOU, BE YOU.",222,135);
  const centerX=540,centerY=365;
  for(let i=0;i<5;i++){
    context.beginPath();context.arc(centerX,centerY,156+i*21,0,Math.PI*2);context.strokeStyle=colors[i%colors.length]+"55";context.lineWidth=2;context.stroke();
  }
  const orb=context.createRadialGradient(centerX-45,centerY-55,15,centerX,centerY,150);
  orb.addColorStop(0,colors[0]);orb.addColorStop(.58,colors[1]);orb.addColorStop(1,colors[3]);
  context.beginPath();context.arc(centerX,centerY,140,0,Math.PI*2);context.fillStyle=orb;context.fill();
  context.beginPath();context.ellipse(centerX-35,centerY-70,55,26,-.5,0,Math.PI*2);context.fillStyle="#ffffff3a";context.fill();
  const symbol=archetype.name.trim().split(/\s+/)[0];
  context.textAlign="center";context.font="88px Segoe UI Emoji, Segoe UI, sans-serif";context.fillStyle="#fff";context.fillText(symbol,centerX,centerY+30);
  context.textAlign="left";  context.fillStyle="#d5afc1";context.font="700 22px Segoe UI, sans-serif";context.fillText("A REFLECTION TO CARRY WITH YOU",92,642);
  context.fillStyle="#f3e6ed";context.font="700 58px Georgia, serif";
  const nameLines=wrapShareText(context,archetype.name,890);
  nameLines.slice(0,2).forEach((line,index)=>context.fillText(line,92,724+index*70));
  if(mantra){
    context.fillStyle="#f3e6ed";context.font="italic 34px Georgia, serif";
    wrapShareText(context,`“${mantra}”`,850).slice(0,3).forEach((line,index)=>context.fillText(line,92,890+index*48));
  }
  const swatchY=1125,swatchWidth=152,gap=44;
  colors.forEach((color,index)=>{
    const x=92+index*(swatchWidth+gap);
    context.fillStyle=color;roundCanvasRect(context,x,swatchY,swatchWidth,54,18);context.fill();
  });
  context.fillStyle="#f3e6edb8";context.font="500 19px Segoe UI, sans-serif";context.fillText("A starting point for reflection · not a label or diagnosis",92,1240);
  context.fillStyle="#d5afc1";context.font="700 19px Segoe UI, sans-serif";context.fillText("Mawaysu  ·  mawaysu.web.app",92,1296);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Your browser could not create the share-card image.")),"image/png"));
}

function wrapShareText(context,text,maxWidth) {
  const words=text.split(/\s+/),lines=[];
  let line="";
  for(const word of words){
    const next=line?`${line} ${word}`:word;
    if(context.measureText(next).width>maxWidth&&line){lines.push(line);line=word;}
    else line=next;
  }
  if(line)lines.push(line);
  return lines;
}

function roundCanvasRect(context,x,y,width,height,radius) {
  context.beginPath();
  context.roundRect(x,y,width,height,radius);
}

async function downloadArchetypeShareCard(archetype,mantra,colors) {
  try{
    const blob=await createArchetypeShareCardBlob(archetype,mantra,colors);
    const url=URL.createObjectURL(blob);
    const link=document.createElement("a");
    link.href=url;
    link.download=`mawaysu-${archetype.name.normalize("NFKD").replace(/[^\w-]+/g,"-").replace(/^-|-$/g,"").toLowerCase()||"archetype"}-reflection.png`;
    document.body.append(link);link.click();link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
    toast("Archetype share card downloaded");
  }catch(error){toast("Could not create the share card: "+error.message);}
}

async function shareArchetypeShareCard(archetype,mantra,colors) {
  try{
    const blob=await createArchetypeShareCardBlob(archetype,mantra,colors);
    const file=new File([blob],"mawaysu-archetype.png",{type:"image/png"});
    const shareText=`${archetype.name}${mantra?` — “${mantra}”`:""} · A reflection, not a label.`;
    if(navigator.share&&navigator.canShare?.({files:[file]})){
      await navigator.share({files:[file],title:"My Mawaysu archetype reflection",text:shareText});
      return;
    }
    if(navigator.share){
      await navigator.share({title:"My Mawaysu archetype reflection",text:shareText,url:`https://mawaysu.web.app${location.pathname}#archetype`});
      return;
    }
    await downloadArchetypeShareCard(archetype,mantra,colors);
    toast("Sharing is unavailable here, so the card was downloaded instead.");
  }catch(error){
    if(error.name==="AbortError")return;
    toast("Could not share your reflection: "+error.message);
  }
}

function renderInlineColorAnalysis(score, archetype) {
  const numericScore = score===null||score===undefined||score==="" ? NaN : Number(score);
  const palette = Number.isFinite(numericScore)
    ? savedColorProfiles.find(item=>numericScore>=item.range[0]&&numericScore<=item.range[1])
    : null;
  if (!palette) {
    return `<article class="profile-result-card color-analysis-card"><h2>Colour Analysis</h2><p>Complete the quiz to see your colour analysis.</p><a class="text-button" href="#assessment">Take the quiz →</a></article>`;
  }
  const swatches = palette.core.map(hex=>`<span class="profile-color-swatch" style="--swatch-color:${hex}" aria-label="${hex}"></span>`).join("");
  return `<article class="profile-result-card color-analysis-card">
    <h2>Colour Analysis</h2><p><strong>${escapeHtml(palette.title)}</strong><br>${escapeHtml(palette.note)}</p>
    <div class="profile-color-palette" aria-label="Core colour palette">${swatches}</div>
    <a class="text-button" href="${appAnalysisRoute("colorAnalysisPage")}">View full colour analysis →</a>
  </article>`;
}

function renderProfile() {
  let stored = state.profile.archetypeTopThree;
  if (!Array.isArray(stored) || !stored.length) {
  try { stored = JSON.parse(readPrivateLocalData("archetypeTopThree") || "[]"); }
  catch { stored = []; }
  }
  const archetype = stored?.[0];
  const score = state.profile.archetypeScore ?? readPrivateLocalData("archetypeScore");
  const displayName=state.profile.displayName||currentUser?.displayName||currentUser?.email?.split("@")[0]||"Friend";
  const profileArtwork=state.archive.find(item=>item.id===state.profile.profileBackgroundArtworkId&&item.kind==="palette-artwork"&&typeof item.svg==="string");
  const {text:dailyAffirmation,category:affirmationCategory}=todayAffirmation();
  const profileAffirmation=archetype?.name?.includes("The Quiet Fighter")
    ? "I can make my environment support the way I want to feel. I will offer myself the understanding I deserve."
    : dailyAffirmation;
  const affirmationFor=archetype?.name||affirmationCategory;
  routeContent.innerHTML = `<a class="profile-brand" href="#home"><img src="logo.png" alt=""><span>Mawaysu</span></a>
    <header class="profile-page-heading"><h1>Your Profile</h1></header>
    <section class="profile-layout profile-video-layout">
      ${profileArtwork?`<img class="profile-artwork-backdrop" aria-hidden="true" alt="" src="data:image/svg+xml,${encodeURIComponent(profileArtwork.svg)}">`:""}
      <article class="profile-editor panel">
        <div class="profile-photo-stage" id="profileAvatar">
            <img id="profileAvatarImage" alt="" ${state.profile.avatarUrl?"":"hidden"} />
            <span id="profileAvatarPlaceholder"><span id="profileAvatarSymbol" hidden></span><span id="profileAvatarInitial" class="profile-avatar-initial">${escapeHtml(displayName[0]?.toUpperCase()||"M")}</span><span id="profileAvatarPrompt">Add a photo</span></span>
        </div>
        <div class="profile-avatar-presets" aria-label="Choose a profile illustration">${profileAvatarSymbols.map(symbol=>`<button type="button" data-profile-avatar="${symbol}" aria-label="Choose ${symbol}" aria-pressed="${state.profile.avatarSymbol===symbol}">${symbol}</button>`).join("")}</div>
        <h2 id="profileHeadingName">${escapeHtml(displayName)}</h2>
        <p id="profileHeadingHandle" class="profile-handle">${state.profile.publicHandle?`@${escapeHtml(state.profile.publicHandle)}`:""}</p>
        <form id="profilePageForm">
          <label>Display name<input id="profileDisplayName" type="text" maxlength="80" autocomplete="name" required /></label>
          <label>Username<input id="profileUsername" type="text" minlength="3" maxlength="20" pattern="[a-z0-9._-]{3,20}" autocomplete="off" /></label>
          <label>Bio or quote<textarea id="profileBio" maxlength="500" placeholder="Write your quote or bio..."></textarea></label>
          <p id="profileError" class="form-error" role="alert"></p>
          <button class="primary-button" type="submit">Save Profile</button>
        </form>
        <p id="profileUsernameNote" class="field-note"></p>
        <details class="profile-extra-settings">
          <summary>More profile settings</summary>
          <label>Short public bio (optional)<textarea id="profilePublicBio" maxlength="120" placeholder="Visible to people who look up your username"></textarea></label>
          <label>Interface theme<select id="profileTheme"><option value="light">Light</option><option value="dark">Dark</option><option value="system">System</option></select></label>
          <label class="profile-checkbox"><input id="profileLargeText" type="checkbox" /> Use larger interface text</label>
          <label class="profile-checkbox"><input id="profileHighContrast" type="checkbox" /> Increase contrast</label>
          <label class="profile-checkbox"><input id="profileReduceMotion" type="checkbox" /> Reduce motion</label>
          <p class="field-note profile-privacy-note">Your journal, goals, and personal notes remain private. Only your username, display name, and optional short public bio are shown to people who look up your username.</p>
        </details>
      </article>
      <section class="profile-results">
        <article class="profile-result-card profile-public-notes">
          <h2>Your writing</h2>
          <div class="profile-writing-tabs" role="tablist" aria-label="Your writing">
            <button type="button" role="tab" data-profile-writing-tab="My Notes" aria-selected="false">My Notes</button>
            <button type="button" role="tab" data-profile-writing-tab="Featured" aria-selected="false">Featured</button>
            <button type="button" role="tab" data-profile-writing-tab="Saved" aria-selected="false">Saved</button>
          </div>
          <div id="profileCommunityNotesStatus" class="field-note" role="status" aria-live="polite">Loading public notes…</div>
          <div id="profileCommunityNotesList" class="community-notes-list"></div>
        </article>
        <article class="profile-result-card profile-tools-card">
          <h2>Your Mawaysu tools</h2>
          <div class="profile-tool-links">
            <a class="primary-button" href="#assessment">Take the quiz</a>
            <a class="secondary-button" href="${appAnalysisRoute("resultPage")}">View your results</a>
            <a class="primary-button" href="#spaces">Room description planner</a>
            <button class="secondary-button" id="profileTodayAffirmationBtn" type="button">Today's affirmation</button>
          </div>
        </article>
        <article class="profile-result-card profile-artwork-settings">
          <h2>Profile artwork</h2>
          <p id="profileArtworkBackgroundStatus">${profileArtwork?"Your saved artwork is shown behind this profile.":"Choose a generated colour artwork to use as a private profile background."}</p>
          ${profileArtwork?`<img id="profileArtworkBackgroundPreview" class="profile-artwork-settings-preview" alt="Your current profile artwork" src="data:image/svg+xml,${encodeURIComponent(profileArtwork.svg)}">`:""}
          <button id="clearProfileBackgroundBtn" class="text-button" type="button" ${profileArtwork?"":"disabled"}>Clear profile background</button>
        </article>
        ${archetype?`<article class="profile-result-card profile-archetype-card"><h2>Archetype</h2><p><strong>${escapeHtml(archetype.name||"Archetype")}</strong><br>${escapeHtml(archetype.desc||"Explore the full interpretation and its reflective questions.")}</p>${stored.length>1?`<h3>Other patterns to reflect on</h3><div class="archetype-alternates">${stored.slice(1).map(item=>`<div><strong>${escapeHtml(item.name||"")}</strong><p>${escapeHtml(item.desc||"")}</p></div>`).join("")}</div>`:""}<a class="text-button" href="${appAnalysisRoute("resultPage")}">View full archetype reveal →</a></article>`:`<article class="profile-result-card profile-archetype-card"><h2>Archetype</h2><p>No archetype saved yet.</p><a class="text-button" href="#assessment">Take the quiz →</a></article>`}
        ${renderInlineColorAnalysis(score,archetype)}
        <article class="profile-result-card"><h2>Room Analysis</h2>${archetype?`<p><strong>${escapeHtml(archetype.name||"")}</strong><br>${escapeHtml(archetype.desc||"")}</p>`:`<p>No room guidance available yet.</p>`}<a class="text-button" href="${appAnalysisRoute("roomAnalysisPage")}">View full room analysis →</a>${state.rooms.length?`<h3>Your saved room concepts</h3><div class="saved-profile-rooms">${state.rooms.map(room=>`<p><strong>${escapeHtml(room.name||room.title||"Room concept")}</strong>${room.style?` · ${escapeHtml(room.style)}`:""}</p>`).join("")}</div>`:""}</article>
        <article class="profile-result-card profile-daily-affirmation" id="profileDailyAffirmation">
          <h2>Your daily affirmation</h2>
          <blockquote>${escapeHtml(profileAffirmation)}</blockquote>
          <p class="field-note">Chosen for ${escapeHtml(affirmationFor)}</p>
          <button class="secondary-button" id="showProfileAffirmationBtn" type="button">Show today's affirmation</button>
          <p class="field-note">This affirmation is picked for you once a day. You can send it to any of your connections from the community.</p>
        </article>
        <article class="profile-result-card profile-account-card">
          <h2>Account</h2>
          <div class="profile-actions">
            <button id="profileSignOutBtn" class="secondary-button" type="button">Sign out</button>
            <button id="profileDeactivateBtn" class="secondary-button" type="button">Deactivate account</button>
            <button id="profileRequestDeletionBtn" class="danger-button" type="button">Request account deletion</button>
            <button id="profileDeleteResultsBtn" class="secondary-button" type="button">Reset quiz results</button>
          </div>
          <details class="profile-extra-account-actions"><summary>More account actions</summary>
            <button id="profileExportBtn" class="secondary-button" type="button">Export my data</button>
            <button id="profileDeleteAccountBtn" class="danger-button" type="button">Delete account</button>
          </details>
        </article>
      </section>
    </section>`;
  applyProfilePreferences();
  $("profilePageForm").addEventListener("submit",saveProfilePage);
  $("profileSignOutBtn").addEventListener("click",signOutUser);
  $("profileDeactivateBtn").addEventListener("click",()=>requestAccountChange("deactivation"));
  $("profileRequestDeletionBtn").addEventListener("click",()=>requestAccountChange("deletion"));
  $("profileExportBtn").addEventListener("click",exportUserData);
  $("profileDeleteResultsBtn").addEventListener("click",deleteAssessmentResults);
  $("profileDeleteAccountBtn").addEventListener("click",deleteAccount);
  $("profileTodayAffirmationBtn").addEventListener("click",()=>$("profileDailyAffirmation").scrollIntoView({behavior:"smooth",block:"center"}));
  $("clearProfileBackgroundBtn").addEventListener("click",async()=>{
    try{
      await saveDocument("profile","main",{profileBackgroundArtworkId:null});
      state.profile={...state.profile,profileBackgroundArtworkId:null};
      document.querySelector(".profile-artwork-backdrop")?.remove();
      $("profileArtworkBackgroundPreview")?.remove();
      $("profileArtworkBackgroundStatus").textContent="Your profile background has been cleared.";
      $("clearProfileBackgroundBtn").disabled=true;
      toast("Profile background cleared");
    }catch(error){toast("Could not clear the profile background: "+error.message);}
  });
  $("showProfileAffirmationBtn").addEventListener("click",()=>location.hash="connections");
  renderProfileWritingTab(profileWritingTab);
  document.querySelectorAll("[data-profile-writing-tab]").forEach(button=>button.addEventListener("click",()=>renderProfileWritingTab(button.dataset.profileWritingTab)));
  document.querySelectorAll("[data-profile-avatar]").forEach(button=>button.addEventListener("click",()=>selectProfileAvatar(button.dataset.profileAvatar)));
  loadProfileCommunityNotes();
}

function renderProfileAvatar() {
  const image=$("profileAvatarImage"),placeholder=$("profileAvatarPlaceholder");
  if(!image||!placeholder)return;
  const avatar=state.profile.avatarUrl||state.profile.profileState?.avatar;
  const symbol=state.profile.avatarSymbol||"";
  if(avatar){
    image.src=avatar;
    image.hidden=false;
    placeholder.hidden=true;
  }else{
    image.removeAttribute("src");
    image.hidden=true;
    placeholder.hidden=false;
    $("profileAvatarSymbol").hidden=!symbol;
    $("profileAvatarSymbol").textContent=symbol;
    $("profileAvatarInitial").hidden=!!symbol;
    $("profileAvatarPrompt").hidden=!!symbol;
  }
  document.querySelectorAll("[data-profile-avatar]").forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.profileAvatar===symbol)));
}

async function selectProfileAvatar(symbol) {
  const profileState={...(state.profile.profileState||{}),avatar:null};
  state.profile={...state.profile,avatarUrl:"",avatarSymbol:symbol,profileState};
  renderProfileAvatar();
}

async function saveProfilePage(event) {
  event.preventDefault();
  $("profileError").textContent="";
  const displayName=$("profileDisplayName").value.trim();
  const publicHandle=$("profileUsername").value.trim().toLowerCase();
  if(!displayName){$("profileError").textContent="Enter a display name.";return;}
  if(state.profile.publicHandle&&!publicHandle){
    $("profileError").textContent="Your username cannot be blank.";
    return;
  }
  if(publicHandle&&!/^[a-z0-9._-]{3,20}$/.test(publicHandle)){
    $("profileError").textContent="Choose a username of 3–20 letters, numbers, periods, underscores, or hyphens.";
    return;
  }
  const previousHandle=state.profile.publicHandle||"";
  const changingUsername=!!previousHandle&&publicHandle!==previousHandle;
  let authoritativeProfile=state.profile;
  if(changingUsername){
    try{
      const [usernameSnapshot,profileSnapshot]=await Promise.all([
        getDoc(doc(db,"usernames",publicHandle)),
        getDoc(doc(db,"users",currentUser.uid))
      ]);
      if(usernameSnapshot.exists()&&usernameSnapshot.data().uid!==currentUser.uid){
        $("profileError").textContent="That username is already in use. Choose another one.";
        return;
      }
      authoritativeProfile=profileSnapshot.exists()?profileSnapshot.data():{};
      const savedHandle=authoritativeProfile.publicHandle||authoritativeProfile.username||authoritativeProfile.profileState?.username||"";
      if(savedHandle!==previousHandle){
        $("profileError").textContent="Your saved username changed in another session. Reload Profile before trying again.";
        return;
      }
      if(usernameChangeTimestamps(authoritativeProfile).length>=2){
        $("profileError").textContent="You have used both username changes available in the last 30 days. You can try again when your oldest recent change is more than 30 days old.";
        return;
      }
    }catch(error){
      $("profileError").textContent="Could not check username availability: "+error.message;
      return;
    }
  }
  const profileState={
    bio:$("profileBio").value.trim(),
    avatar:state.profile.avatarSymbol?null:(state.profile.avatarUrl||state.profile.profileState?.avatar||null),
    username:publicHandle
  };
  const data={
    displayName,
    publicHandle,
    username:publicHandle,
    bio:profileState.bio,
    publicBio:$("profilePublicBio").value.trim(),
    profileState,
    avatarSymbol:state.profile.avatarSymbol||"",
    avatarUrl:state.profile.avatarSymbol?null:(state.profile.avatarUrl||null),
    theme:$("profileTheme").value,
    largeText:$("profileLargeText").checked,
    highContrast:$("profileHighContrast").checked,
    reduceMotion:$("profileReduceMotion").checked
  };
  const localUsernameChangeAt=new Date();
  if(changingUsername){
    data.usernameChangeLastAt=serverTimestamp();
    data.usernameChangePreviousAt=authoritativeProfile.usernameChangeLastAt||null;
  }
  try{
    const batch=writeBatch(db);
    batch.set(doc(db,"users",currentUser.uid),{...data,updatedAt:serverTimestamp()},{merge:true});
    batch.set(doc(db,"publicProfiles",currentUser.uid),{
      uid:currentUser.uid,handle:data.publicHandle,displayName,bio:data.publicBio,
      avatarSymbol:data.avatarSymbol,updatedAt:serverTimestamp()
    });
    if(data.publicHandle){
      batch.set(doc(db,"usernames",data.publicHandle),{
        uid:currentUser.uid,username:data.publicHandle,displayName,bio:data.publicBio,updatedAt:serverTimestamp()
      });
    }
    if(changingUsername)batch.delete(doc(db,"usernames",previousHandle));
    await batch.commit();
    state.profile={
      ...state.profile,...data,
      ...(changingUsername?{
        usernameChangeLastAt:localUsernameChangeAt,
        usernameChangePreviousAt:authoritativeProfile.usernameChangeLastAt||null
      }:{})
    };
    applyProfilePreferences();
    $("profileHeadingName").textContent=displayName;
    $("profileHeadingHandle").textContent=data.publicHandle?`@${data.publicHandle}`:"Set a username to connect with people.";
    toast("Profile saved");
    try { await updateProfile(currentUser,{displayName}); }
    catch(error) { toast("Profile saved, but the sign-in display name could not be updated: "+error.message); }
  }catch(error){
    $("profileError").textContent="Could not save your profile: "+error.message;
  }
}

async function exportUserData() {
  try {
    const [likedNotes, pollVotes, accountRequests, postsByAuthor, postsByLegacyAuthor, commentsByAuthor, commentsByLegacyAuthor, connectionRequests, connections, affirmationShares, publicAffirmation, familyTreeSnapshot] = await Promise.all([
      getDocs(collection(db,"users",currentUser.uid,"likedNotes")),
      getDocs(collection(db,"users",currentUser.uid,"pollVotes")),
      getDocs(collection(db,"users",currentUser.uid,"accountRequests")),
      getDocs(query(collection(db,"publicNotes"),where("authorId","==",currentUser.uid))),
      getDocs(query(collection(db,"publicNotes"),where("authorUid","==",currentUser.uid))),
      getDocs(query(collectionGroup(db,"comments"),where("authorId","==",currentUser.uid))),
      getDocs(query(collectionGroup(db,"comments"),where("authorUid","==",currentUser.uid))),
      getDocs(query(socialCollections.requests,where("participantIds","array-contains",currentUser.uid))),
      getDocs(query(socialCollections.connections,where("memberIds","array-contains",currentUser.uid))),
      getDocs(query(socialCollections.shares,where("participantIds","array-contains",currentUser.uid))),
      getDoc(doc(db,"publicAffirmations",currentUser.uid)),
      getDocs(query(collection(db,"familyTrees"),where("memberIds","array-contains",currentUser.uid),limit(50)))
    ]);
    const familyTrees=await Promise.all(familyTreeSnapshot.docs.map(async item=>{
      const members=await getDocs(collection(db,"familyTrees",item.id,"members"));
      return {
        id:item.id,...item.data(),
        members:members.docs.map(member=>({id:member.id,...member.data()}))
      };
    }));
    const authoredNotes = [...new Map([...postsByAuthor.docs,...postsByLegacyAuthor.docs].map(item=>[item.id,item])).values()];
    const authoredComments = [...new Map([...commentsByAuthor.docs,...commentsByLegacyAuthor.docs].map(item=>[item.ref.path,item])).values()];
    const downloadable={
      profile:state.profile,
      entries:state.entries.filter(entry=>!["mood-checkin","habit-checkin"].includes(entry.kind)),
      wellbeing:{
        habits:Array.isArray(state.profile.habits)?state.profile.habits:[],
        moodCheckins:state.entries.filter(entry=>entry.kind==="mood-checkin"),
        habitCheckins:state.entries.filter(entry=>entry.kind==="habit-checkin")
      },
      intentions:state.intentions,captures:state.captured,
      goals:state.goals,drafts:state.drafts,books:state.books,rooms:state.rooms,archive:state.archive,
      accountRequests:accountRequests.docs.map(item=>({id:item.id,...item.data()})),
      social:{
        connectionRequests:connectionRequests.docs.map(item=>({id:item.id,...item.data()})),
        connections:connections.docs.map(item=>({id:item.id,...item.data()})),
        affirmationShares:affirmationShares.docs.map(item=>({id:item.id,...item.data()})),
        publicAffirmation:publicAffirmation.exists()?publicAffirmation.data():null
      },
      familyTrees,
      community:{
        authoredNotes:authoredNotes.map(item=>({id:item.id,...item.data()})),
        comments:authoredComments.map(item=>({id:item.id,noteId:item.ref.parent.parent?.id,...item.data()})),
        likedNotes:likedNotes.docs.map(item=>({noteId:item.id,...item.data()})),
        pollVotes:pollVotes.docs.map(item=>({noteId:item.id,...item.data()}))
      }
    };
    const blob=new Blob([JSON.stringify(downloadable,null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob),link=document.createElement("a");
    link.href=url;link.download="mawaysu-data.json";link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  } catch(error) {
    toast("Could not export your data: " + error.message);
  }
}

async function requestAccountChange(type) {
  const action=type==="deactivation"?"deactivation":"account deletion";
  if(!confirm(`Submit a request for ${action}? Your account will remain active until a Mawaysu administrator processes the request.`))return;
  try{
    await setDoc(doc(db,"users",currentUser.uid,"accountRequests",type),{
      type,status:"requested",requestedAt:serverTimestamp()
    });
    toast(`Your ${action} request has been recorded.`);
  }catch(error){
    toast(`Could not record your ${action} request: `+error.message);
  }
}

function reauthenticateForAccountDeletion() {
  if(!currentUser?.email){
    toast("This account cannot be reverified with an email password. Contact support before deleting it.");
    return Promise.resolve(false);
  }
  const dialog=$("deleteAccountReauthDialog");
  const form=$("deleteAccountReauthForm");
  const passwordInput=$("deleteAccountPassword");
  const errorMessage=$("deleteAccountReauthError");
  const submitButton=$("confirmDeleteAccountReauth");
  const cancelButton=$("cancelDeleteAccountReauth");
  dialog.returnValue="";
  passwordInput.value="";
  errorMessage.textContent="";
  return new Promise(resolve=>{
    const onClose=()=>{
      form.removeEventListener("submit",onSubmit);
      cancelButton.removeEventListener("click",onCancel);
      resolve(dialog.returnValue==="verified");
    };
    const onCancel=()=>dialog.close("cancel");
    const onSubmit=async event=>{
      event.preventDefault();
      errorMessage.textContent="";
      submitButton.disabled=true;
      try{
        const credential=EmailAuthProvider.credential(currentUser.email,passwordInput.value);
        await reauthenticateWithCredential(currentUser,credential);
        dialog.close("verified");
      }catch(error){
        errorMessage.textContent=friendlyAuthError(error);
        passwordInput.focus();
      }finally{
        submitButton.disabled=false;
      }
    };
    dialog.addEventListener("close",onClose,{once:true});
    form.addEventListener("submit",onSubmit);
    cancelButton.addEventListener("click",onCancel);
    dialog.showModal();
    passwordInput.focus();
  });
}

async function deleteAssessmentResults() {
  if(!confirm("Delete your saved archetype, colour and room results? Your account, profile, and other data will remain. You can retake the assessment later."))return;
  try{
    await setDoc(doc(db,"users",currentUser.uid),{
      archetypeTopThree:null,archetypeScore:null,onboardingComplete:false,updatedAt:serverTimestamp()
    },{merge:true});
    state.profile={...state.profile,archetypeTopThree:null,archetypeScore:null,onboardingComplete:false};
    removePrivateLocalData("archetypeTopThree");
    removePrivateLocalData("archetypeScore");
    toast("Assessment results deleted");
    location.hash="assessment";
  }catch(error){
    toast("Could not delete assessment results: "+error.message);
  }
}

async function deleteAccount() {
  if(!confirm("Delete your Mawaysu account? This cannot be undone."))return;
  const verified=await reauthenticateForAccountDeletion();
  if(!verified)return;
  const deletedUserId=currentUser.uid;
  const deleteButton=$("profileDeleteAccountBtn");
  if(deleteButton)deleteButton.disabled=true;
  try{
    clearPrivateLocalStorage(deletedUserId);
    await deleteOwnCommunityData();
    const accountRequests=await getDocs(collection(db,"users",currentUser.uid,"accountRequests"));
    await Promise.all(accountRequests.docs.map(item=>deleteDoc(item.ref)));
    for(const type of ["entries","intentions","captures","goals","drafts","books","rooms","archive"]){
      const items=await loadCollection(type);
      await Promise.all(items.map(item=>deleteDoc(pathFor(type,item.id))));
    }
    const [connectionRequests,connections,affirmationShares]=await Promise.all([
      getDocs(query(socialCollections.requests,where("participantIds","array-contains",currentUser.uid))),
      getDocs(query(socialCollections.connections,where("memberIds","array-contains",currentUser.uid))),
      getDocs(query(socialCollections.shares,where("participantIds","array-contains",currentUser.uid)))
    ]);
    await Promise.all([...connectionRequests.docs,...connections.docs,...affirmationShares.docs].map(item=>deleteDoc(item.ref)));
    await deleteDoc(doc(db,"publicAffirmations",currentUser.uid));
    const accountBatch=writeBatch(db);
    accountBatch.delete(doc(db,"publicProfiles",currentUser.uid));
    if(state.profile.publicHandle)accountBatch.delete(doc(db,"usernames",state.profile.publicHandle));
    accountBatch.delete(doc(db,"users",currentUser.uid));
    await accountBatch.commit();
    await deleteUser(currentUser);
    toast("Account deleted");
  }catch(error){
    toast("Account deletion could not be completed: "+error.message);
  }finally{
    if(deleteButton&&currentUser)deleteButton.disabled=false;
  }
}

async function deleteOwnCommunityData() {
  const uid = currentUser.uid;
  const [likedNotes, pollVotes, postsByAuthor, postsByLegacyAuthor, commentsByAuthor, commentsByLegacyAuthor] = await Promise.all([
    getDocs(collection(db,"users",uid,"likedNotes")),
    getDocs(collection(db,"users",uid,"pollVotes")),
    getDocs(query(collection(db,"publicNotes"),where("authorId","==",uid))),
    getDocs(query(collection(db,"publicNotes"),where("authorUid","==",uid))),
    getDocs(query(collectionGroup(db,"comments"),where("authorId","==",uid))),
    getDocs(query(collectionGroup(db,"comments"),where("authorUid","==",uid)))
  ]);
  const posts = [...new Map([...postsByAuthor.docs,...postsByLegacyAuthor.docs].map(item=>[item.id,item])).values()];
  const comments = [...new Map([...commentsByAuthor.docs,...commentsByLegacyAuthor.docs].map(item=>[item.ref.path,item])).values()];
  for (const marker of likedNotes.docs) {
    const likeId = marker.data().likeId;
    const batch = writeBatch(db);
    if (likeId) batch.delete(doc(db,"publicNotes",marker.id,"likes",likeId));
    batch.delete(marker.ref);
    await batch.commit();
  }
  for (const marker of pollVotes.docs) {
    const voteId = marker.data().voteId;
    const batch = writeBatch(db);
    if (voteId) batch.delete(doc(db,"publicNotes",marker.id,"votes",voteId));
    batch.delete(marker.ref);
    await batch.commit();
  }
  const authoredNoteIds = new Set(posts.map(item=>item.id));
  const commentsOnOtherNotes = comments
    .filter(item=>!authoredNoteIds.has(item.ref.parent.parent?.id))
    .map(item=>item.ref);
  await deleteRefsInBatches(commentsOnOtherNotes);
  for (const post of posts) {
    await deleteCommunityNoteChildren(post.id);
    await deleteDoc(post.ref);
  }
}

function renderLearn() {
  const categories=["Psychology and Human Behaviour","Philosophy and Critical Thinking","History and Civilizations","Literature and Language","Science and the Natural World","Mathematics, Logic and Economics","Architecture, Design and Environmental Psychology","Sociology, Anthropology and Society","Law, Justice and Human Rights","Politics, Government and International Relations","Art, Aesthetics and Visual Culture","Music, Sound and Performing Arts","Medicine, Health and Human Well-being","Technology, Computing and Artificial Intelligence","Geography, Earth and Environment","Education, Learning and Intellectual Development","Business, Entrepreneurship and Finance","Communication, Media and Journalism","Culture, Religion, Mythology and Civilization","Mathematics, Statistics and Applied Logic","Astronomy, Space and Cosmology","Relationships, Family and Everyday Life","Practical Life Skills and Personal Development","Philosophy of Life, Creativity and Future Thinking"];
  routeContent.innerHTML=`${pageHeading("Explore the world","Learn","An expanding knowledge universe. Each published module is a starting point for inquiry, not a substitute for expert or academic guidance.")}
    <section class="learn-intro"><div><p class="eyebrow">Knowledge Universe</p><h2>Follow a question<br>wherever it leads.</h2><p>Search a subject, explore a lesson, and keep the topics you want to return to.</p><p>The first 20 Psychology and Human Behaviour lessons are now written with references. The 1,000-topic curriculum is being published category by category; a listed topic is not presented as a completed lesson.</p></div><div class="orbit-art" aria-hidden="true"><i></i><i></i><i></i><b>LEARN</b></div></section>
    <details class="panel reading-shelf"><summary>My reading shelf <span>${state.books.length} saved</span></summary><p>Keep a private list of books and your own reading notes. No catalogue or paid lookup service is used.</p>
      <form id="readingBookForm" class="reading-book-form"><label for="readingBookTitle">Book title</label><input id="readingBookTitle" maxlength="160" required placeholder="Add a book you want to explore"><label for="readingBookAuthor">Author <span class="field-note">(optional)</span></label><input id="readingBookAuthor" maxlength="120"><p id="readingBookError" class="form-error" role="alert"></p><button class="secondary-button" type="submit">Add to my shelf</button></form>
      <div id="readingShelfList" class="reading-shelf-list"></div>
    </details>
    <div class="toolbar"><input id="learnSearch" type="search" placeholder="Search topics" aria-label="Search learning topics" /><select id="learnFilter" aria-label="Filter by subject"><option value="">All subjects</option>${categories.map(category=>`<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("")}</select><select id="learnLevel" aria-label="Filter by difficulty"><option value="">All levels</option><option>Beginner</option><option>Intermediate</option></select></div>
    <p id="learnCount" class="learn-count"></p><section id="learnList" class="feature-grid"></section>`;
  const articles=[
    {category:categories[0],title:"Introduction to Psychology",level:"Beginner",minutes:6,intro:"Psychology is the scientific study of behaviour and mental processes. It includes many perspectives and methods; no single theory explains every person or situation.",lesson:"Psychologists investigate questions with observations, experiments, surveys, interviews, and other methods. Findings describe patterns across groups and must be interpreted with attention to the sample, context, and limits of a study. A correlation between two things does not by itself show that one caused the other.",concepts:["Behaviour","Mental processes","Research methods","Correlation and causation"],example:"A student notices they remember vocabulary better after short practice sessions. A careful investigation would compare methods and account for time spent studying, not assume a single cause from one experience.",source:"American Psychological Association: Psychology topics",url:"https://www.apa.org/topics",related:["How Human Memory Works","The Science of Emotions","Cognitive Biases and Their Influence"]},
    {category:categories[0],title:"How Human Memory Works",level:"Beginner",minutes:7,intro:"Memory is not a perfect recording. It involves encoding, retaining, and retrieving information, and each stage can be affected by context and attention.",lesson:"Researchers distinguish processes such as working memory and long-term memory. Retrieval is constructive: remembering can be influenced by cues, later information, and expectations. Repeated practice with spacing can support learning, while confidence alone is not proof that a memory is accurate.",concepts:["Encoding","Storage","Retrieval","Working memory"],example:"When revising a subject, trying to recall key ideas before checking notes can reveal what is accessible and what needs another learning pass.",source:"National Institute of Neurological Disorders and Stroke",url:"https://www.ninds.nih.gov/health-information/disorders/memory-disorders",related:["The Science of Attention","Active Recall","Spaced Repetition"]},
    {category:categories[0],title:"The Science of Emotions",level:"Beginner",minutes:6,intro:"Emotions are experiences involving interacting bodily, cognitive, and social processes. People can experience and describe the same situation differently.",lesson:"Emotion research uses multiple theories and measurement methods. Naming an emotion may help a person reflect on a situation, but emotion labels are not diagnoses and do not determine what someone should do. Cultural context, personal history, and immediate circumstances can all matter.",concepts:["Emotion","Affect","Appraisal","Emotional vocabulary"],example:"Before responding to a difficult conversation, a person might identify whether they feel hurt, worried, or frustrated and consider what information they still need.",source:"American Psychological Association: Emotions",url:"https://www.apa.org/topics/emotions",related:["Emotional Intelligence","Understanding Empathy","Self-compassion"]},
    {category:categories[0],title:"Cognitive Biases and Their Influence",level:"Intermediate",minutes:8,intro:"A cognitive bias is a systematic pattern that can influence judgment. Learning about biases is useful, but it does not make anyone immune to them.",lesson:"People use mental shortcuts because attention and information are limited. A shortcut can be helpful in one setting and misleading in another. Critical thinking means checking evidence, considering alternative explanations, and noticing when a conclusion is stronger than the available information.",concepts:["Heuristic","Confirmation bias","Availability","Evidence quality"],example:"When comparing two news claims, look for the original source and independent corroboration rather than relying only on whichever claim is easiest to recall.",source:"Stanford Encyclopedia of Philosophy: Bias",url:"https://plato.stanford.edu/",related:["Critical Thinking and Logical Fallacies","Media Literacy","The Psychology of Decision-Making"]},
    {category:categories[0],title:"How Habits Are Formed",level:"Beginner",minutes:6,intro:"A habit is a learned pattern that can become more automatic in a recurring context. Habits differ between people and are influenced by environments and resources.",lesson:"Repeated actions in similar situations can strengthen a cue-response pattern. Changing a routine may involve adjusting the context, making a desired action easier, and planning for obstacles. There is no universal number of days in which a habit forms.",concepts:["Cue","Routine","Context","Repetition"],example:"Leaving a book beside a usual resting place can make reading easier to remember, while keeping the plan small can make it more practical on busy days.",source:"National Institute of Mental Health",url:"https://www.nimh.nih.gov/health",related:["The Psychology of Motivation","Sustainable Habits","Personal Organization"]},
    {category:categories[0],title:"Understanding Personality",level:"Beginner",minutes:8,intro:"Personality describes patterns in how people tend to think, feel, and act. These patterns are not complete descriptions of a person and can vary with relationships, culture, roles, and circumstances.",lesson:"Psychologists study personality using different theories and measurement approaches. Trait models describe dimensions rather than fixed boxes; a score is an estimate based on a particular tool, not a diagnosis or a prediction of every future choice. Self-report can be useful, but it is affected by context and how questions are understood. Personality language is most helpful when it invites reflection without limiting someone's possibilities.",concepts:["Traits","Personality measures","Context","Individual differences"],example:"Someone who describes themself as reserved may speak readily with trusted friends, showing why a tendency should not be mistaken for an unchanging rule.",source:"OpenStax Psychology 2e: Personality",url:"https://openstax.org/books/psychology-2e/pages/11-introduction",related:["Nature versus Nurture","The Psychology of First Impressions","Understanding Human Behaviour"]},
    {category:categories[0],title:"The Psychology of First Impressions",level:"Beginner",minutes:7,intro:"People form quick impressions using limited information, such as a first conversation or a brief introduction. Those impressions can be useful starting guesses, but they are incomplete and sometimes inaccurate.",lesson:"Social judgments are influenced by the setting, expectations, previous experiences, and visible cues. A first impression is not reliable proof of someone's character, intentions, or ability. People can also update their judgments when they learn more. Taking time, seeking context, and separating observation from interpretation can reduce the risk of treating a snap judgment as fact.",concepts:["Thin-slice judgments","Attribution","Context","Updating beliefs"],example:"Notice the difference between 'They arrived late today' (an observation) and 'They are careless' (a conclusion that needs more evidence).",source:"OpenStax Psychology 2e: Social Psychology",url:"https://openstax.org/books/psychology-2e/pages/12-introduction",related:["Social Psychology and Group Behaviour","Cognitive Biases and Their Influence","Understanding Human Behaviour"]},
    {category:categories[0],title:"Emotional Intelligence",level:"Beginner",minutes:8,intro:"Emotional intelligence is a term used in several models for perceiving, understanding, and responding to emotion. Researchers do not use one universally accepted definition or measure.",lesson:"Some approaches emphasize recognizing emotions in oneself and others; others include skills such as regulating a response or using emotional information when reasoning. These abilities are not a guarantee of good judgment, and reading another person's feelings is uncertain. Curiosity, listening, and checking an interpretation directly are more respectful than assuming that a facial expression reveals exactly what someone feels.",concepts:["Emotion recognition","Emotional vocabulary","Regulation","Perspective-taking"],example:"In a tense conversation, you might say, 'I may have misunderstood—would you tell me what matters most to you here?' rather than claiming to know the other person's feelings.",source:"American Psychological Association: Emotion",url:"https://www.apa.org/topics/emotions",related:["The Science of Emotions","Understanding Empathy","Active Listening in Relationships"]},
    {category:categories[0],title:"The Psychology of Motivation",level:"Beginner",minutes:8,intro:"Motivation refers to processes that energize and direct action. It can involve interests, needs, goals, expectations, social conditions, and practical constraints.",lesson:"Motivation is not simply a matter of willpower. Different theories examine incentives, expectations of success, personal values, and autonomy. A goal can feel important but still be hard to act on when time, money, health, safety, or support are limited. A useful plan connects an action to a reason that matters to the person and makes room for changing circumstances.",concepts:["Intrinsic motivation","Extrinsic motivation","Goals","Autonomy and context"],example:"If learning a language matters to you, choose a manageable activity that fits your day and access to resources instead of treating missed practice as a character flaw.",source:"American Psychological Association: Motivation",url:"https://www.apa.org/topics/motivation",related:["How Habits Are Formed","Why People Procrastinate","Setting Realistic Goals"]},
    {category:categories[0],title:"Understanding Human Behaviour",level:"Beginner",minutes:8,intro:"Human behaviour is shaped by many interacting influences, including individual learning, relationships, culture, institutions, physical environments, and chance events.",lesson:"A single action rarely reveals a complete motive. Psychologists use observations and research methods to test explanations, while considering alternative causes and the limits of available evidence. Behaviour can differ across situations, and patterns observed in one group or context may not apply to everyone. Asking what conditions were present is often more informative than assigning a fixed label to a person.",concepts:["Behaviour","Learning","Situation and context","Multiple causes"],example:"If someone is quiet in a meeting, possible explanations include the group dynamic, language confidence, fatigue, or a preference to listen; more information is needed before drawing a conclusion.",source:"American Psychological Association: Psychology topics",url:"https://www.apa.org/topics",related:["Social Psychology and Group Behaviour","The Psychology of First Impressions","Understanding Personality"]},
    {category:categories[0],title:"How Childhood Experiences Influence Development",level:"Beginner",minutes:9,intro:"Child development reflects an ongoing interaction between biology, relationships, culture, and the environments children grow up in. Experiences matter, but no single event determines a person's whole future.",lesson:"Developmental research studies change across physical, cognitive, emotional, and social domains. Supportive relationships and safe, responsive environments can contribute to well-being; stressors and resources vary across families and communities. Development is not identical for every child, and observations should not be used to diagnose a child or blame a caregiver. When there are concerns, qualified local health or education professionals can provide individualized guidance.",concepts:["Developmental domains","Caregiving relationships","Protective factors","Variation in development"],example:"Two children may respond differently to the same transition. Listening to each child and considering their needs, supports, and context is more useful than comparing them against a rigid timetable.",source:"Harvard Center on the Developing Child",url:"https://developingchild.harvard.edu/science/key-concepts/",related:["Attachment Theory","Understanding Human Behaviour","The Science of Emotions"]},
    {category:categories[0],title:"Attachment Theory",level:"Intermediate",minutes:9,intro:"Attachment theory began as a framework for understanding children's relationships with caregivers and has since been applied in several research areas. Attachment concepts are not a simple test of someone's worth or a permanent label.",lesson:"Researchers study how early relationships can contribute to expectations about support and closeness, while recognizing that development is shaped by many relationships and circumstances. Popular descriptions of adult 'attachment styles' can oversimplify a complex field and should not be used to diagnose a partner or explain every conflict. People may experience relationships differently across time and contexts; respectful communication and appropriate professional support can help when needed.",concepts:["Caregiver-child relationship","Security and exploration","Relationship context","Limits of typologies"],example:"Rather than deciding that a friend has a particular attachment style, ask what they prefer when making plans and discuss how each of you can communicate clearly.",source:"American Psychological Association: Attachment",url:"https://www.apa.org/topics/parenting/attachment",related:["How Childhood Experiences Influence Development","Attachment and Adult Relationships","Understanding Healthy Relationships"]},
    {category:categories[0],title:"Social Psychology and Group Behaviour",level:"Beginner",minutes:9,intro:"Social psychology studies how people's thoughts, feelings, and actions relate to other people and social situations. Groups can offer identity and support as well as pressure and disagreement.",lesson:"Research examines influence, cooperation, roles, norms, and how people interpret one another. Group behaviour depends on membership and setting; it should not be reduced to the idea that individuals always act alike. Social psychology has also faced important questions about research ethics, sampling, and whether findings from one population generalize to others. Considering who was studied and under what conditions is part of reading evidence responsibly.",concepts:["Social influence","Group norms","Roles","Research generalizability"],example:"A group meeting can make one option seem unanimous even when members have reservations; inviting each person to respond independently can reveal views that were not yet voiced.",source:"OpenStax Psychology 2e: Social Psychology",url:"https://openstax.org/books/psychology-2e/pages/12-introduction",related:["Social Conformity","Groupthink and Its Consequences","The Psychology of First Impressions"]},
    {category:categories[0],title:"The Psychology of Decision-Making",level:"Beginner",minutes:9,intro:"Decision-making includes identifying a choice, considering information, and selecting a course of action. People use both deliberate reasoning and quick judgments, depending on the situation.",lesson:"Choices are shaped by available options, uncertainty, time, values, emotion, and the way information is presented. A decision process can be improved by clarifying what matters, identifying what is known and unknown, and comparing realistic alternatives. There is no single framework that makes every decision correct; small everyday choices and high-stakes choices call for different amounts of research and support.",concepts:["Heuristics","Risk and uncertainty","Framing","Values and trade-offs"],example:"When choosing a course, list what you hope to learn, practical constraints such as cost and schedule, and questions you still need answered before committing.",source:"OpenStax Psychology 2e: Thinking and Intelligence",url:"https://openstax.org/books/psychology-2e/pages/7-introduction",related:["Cognitive Biases and Their Influence","The Psychology of Motivation","Introduction to Probability"]},
    {category:categories[0],title:"Why People Procrastinate",level:"Beginner",minutes:8,intro:"Procrastination is delaying an intended action despite expecting that the delay may make things harder. It can have many causes and is not, by itself, proof that someone is lazy.",lesson:"A task may feel unclear, overwhelming, unpleasant, or disconnected from immediate priorities. Stress, competing responsibilities, health, and available support can also affect starting. Helpful responses often make the next step specific and small, reduce avoidable friction, and treat setbacks as information rather than a reason for shame. Persistent distress or impairment may warrant support from a qualified professional.",concepts:["Task avoidance","Emotion and delay","Task clarity","Self-compassion"],example:"Instead of planning to 'finish the project,' identify a first action that takes a few minutes, such as opening the document and writing a question the project must answer.",source:"American Psychological Association: Procrastination",url:"https://www.apa.org/topics/procrastination",related:["The Psychology of Motivation","How Habits Are Formed","Personal Organization"]},
    {category:categories[0],title:"Understanding Empathy",level:"Beginner",minutes:7,intro:"Empathy is commonly used for understanding or responding to another person's experience. It may include perspective-taking and emotional resonance, but people do not need to feel exactly alike to care.",lesson:"An empathic response starts with listening and remains open to correction. A person's assumptions about another's experience can be wrong, even when well-intended. Compassionate action can coexist with boundaries, and understanding someone does not require agreeing with every choice. Cultural and personal differences matter, so it is often better to ask what support is wanted than to guess.",concepts:["Perspective-taking","Emotional resonance","Compassion","Boundaries"],example:"You might say, 'I want to understand—would listening help, or would you prefer practical support?' and accept the answer.",source:"Greater Good Science Center: Empathy",url:"https://greatergood.berkeley.edu/topic/empathy",related:["Emotional Intelligence","The Science of Emotions","Active Listening in Relationships"]},
    {category:categories[0],title:"The Psychology of Confidence",level:"Beginner",minutes:7,intro:"Confidence is a person's sense of trust in their ability to approach a task or situation. It can differ across areas of life and is not the same as competence or self-worth.",lesson:"Expectations are influenced by experience, feedback, resources, and how risks are understood. Confidence can grow through practice and useful support, but feeling certain does not guarantee that a judgment is accurate. It is also reasonable to seek guidance, prepare carefully, or decide that a situation is not right for you. Confidence should not be treated as a requirement to ignore real barriers or safety concerns.",concepts:["Self-efficacy","Practice","Feedback","Confidence and competence"],example:"Before a presentation, prepare one section, ask for constructive feedback from someone you trust, and identify what you want the audience to understand.",source:"American Psychological Association: Self-efficacy",url:"https://dictionary.apa.org/self-efficacy",related:["The Psychology of Motivation","Understanding Personality","Learning Through Failure"]},
    {category:categories[0],title:"How Perception Shapes Reality",level:"Beginner",minutes:8,intro:"Perception is how people organize and interpret sensory information. It is influenced by attention, context, prior experience, and the limits of our senses.",lesson:"Perception is active, not a direct copy of the outside world. Two people may notice different details or interpret an ambiguous event differently. That does not mean every account is equally accurate: evidence, measurement, and checking with others can help distinguish what was observed from what was inferred. Perception also varies with culture and personal experience, so curiosity is preferable to treating one's own view as the only possible one.",concepts:["Sensation and perception","Attention","Context","Interpretation"],example:"In a busy room, one person may focus on a conversation while another notices background music; compare what each actually heard before deciding what happened.",source:"OpenStax Psychology 2e: Sensation and Perception",url:"https://openstax.org/books/psychology-2e/pages/5-introduction",related:["The Science of Emotions","Cognitive Biases and Their Influence","The Psychology of First Impressions"]},
    {category:categories[0],title:"The Psychology of Creativity",level:"Beginner",minutes:8,intro:"Creativity can involve producing ideas or work that are both original and useful within a particular context. It appears in many fields and is not limited to people who identify as artists.",lesson:"Creative work can draw on knowledge, practice, curiosity, collaboration, and time to explore alternatives. Different tasks call for different kinds of originality, and ideas are shaped by culture and available materials. A rough draft or experiment is not a failure; it is one way to make an idea visible and learn what to try next. There is no single personality type or guaranteed technique that makes someone creative.",concepts:["Originality","Usefulness and context","Exploration","Iteration"],example:"To improve a room layout, sketch several alternatives before choosing one; comparing options can reveal possibilities that were not obvious at first.",source:"American Psychological Association: Creativity",url:"https://www.apa.org/topics/creativity",related:["Imagination and Human Progress","Design Thinking in Everyday Life","Learning Through Failure"]},
    {category:categories[0],title:"Nature versus Nurture",level:"Beginner",minutes:9,intro:"The phrase 'nature versus nurture' describes a long-running question about how biological influences and experience relate to human development. Modern research generally examines their interaction rather than treating them as competing, isolated causes.",lesson:"Genes, environments, learning, relationships, culture, and life events can influence development in complex ways. The contribution of a factor may differ between traits and populations, and genetic influence does not mean that an outcome is fixed or inevitable. Findings about groups cannot predict an individual with certainty. Care is needed not to use this debate to excuse discrimination or blame families for circumstances shaped by wider conditions.",concepts:["Genes and environment","Gene-environment interaction","Development","Limits of prediction"],example:"A person's interest in music may reflect exposure, access to instruments, encouragement, practice, and individual differences together—not a single inherited cause.",source:"National Human Genome Research Institute: Genetics",url:"https://www.genome.gov/genetics-glossary",related:["Understanding Personality","How Childhood Experiences Influence Development","The Science of Human Development"]},
    {category:categories[1],title:"What Is Philosophy?",level:"Beginner",minutes:6,intro:"Philosophy examines fundamental questions about knowledge, reality, reasoning, value, and how people should live together.",lesson:"Philosophical inquiry clarifies concepts, evaluates arguments, and considers objections. Different traditions and thinkers offer competing positions; a useful introduction presents those positions in context rather than treating one answer as universally settled.",concepts:["Argument","Premise","Conclusion","Objection"],example:"For the question 'What makes a decision fair?', first define fairness, state a reason for a proposed answer, then consider who might be disadvantaged by it.",source:"Stanford Encyclopedia of Philosophy",url:"https://plato.stanford.edu/",related:["Socrates and the Art of Questioning","The Philosophy of Justice","Critical Thinking"]},
    {category:categories[1],title:"Stoicism and Everyday Life",level:"Beginner",minutes:7,intro:"Stoicism is an ancient philosophical tradition with diverse texts and interpretations. It explores judgment, virtue, responsibility, and how to respond to circumstances.",lesson:"Stoic writers distinguish what is within a person's agency from what is not, while emphasizing ethical action and consideration of other people. This is a philosophical practice, not a promise to suppress emotions or a substitute for mental-health care.",concepts:["Virtue","Judgment","Agency","Ethical action"],example:"Before a challenging task, someone might separate the preparation they can do from an outcome they cannot fully control, then decide what responsible next step to take.",source:"Stanford Encyclopedia of Philosophy: Stoicism",url:"https://plato.stanford.edu/entries/stoicism/",related:["The Philosophy of Happiness","Emotional Awareness","Ethics of Everyday Choices"]},
    {category:categories[2],title:"The Indus Valley Civilization",level:"Beginner",minutes:7,intro:"The Indus Valley, or Harappan, civilization flourished in parts of what are now Pakistan and northwestern India during the third and early second millennium BCE.",lesson:"Archaeological sites such as Harappa and Mohenjo-daro reveal planned settlements, craft production, and long-distance connections. The Indus script remains undeciphered, so many interpretations of political and social life remain uncertain. Archaeological evidence should be distinguished from speculation.",concepts:["Archaeology","Urban planning","Material culture","Undeciphered script"],example:"A drainage feature at an excavated site can support a claim about infrastructure, but by itself cannot tell us exactly how every resident understood civic life.",source:"Harappa Archaeological Research Project",url:"https://www.harappa.com/",related:["Ancient Trade Routes","History of Mathematics","Urban Planning"]},
    {category:categories[3],title:"Understanding Poetry",level:"Beginner",minutes:6,intro:"Poetry uses sound, rhythm, imagery, line, and compression in many different cultural and literary traditions.",lesson:"A close reading begins with what is on the page: repeated sounds, word choice, images, line breaks, and shifts in voice. Interpretations can differ, but strong readings connect their claims to details in the poem and its context. No single checklist applies to every poetic form.",concepts:["Imagery","Lineation","Rhythm","Speaker"],example:"If a poem repeats a particular image, consider how its meaning changes across the poem before deciding what it represents.",source:"Poetry Foundation: Learning",url:"https://www.poetryfoundation.org/learn",related:["Literary Devices","Metaphors and Symbols","Creative Writing"]},
    {category:categories[4],title:"The Science of Sleep",level:"Beginner",minutes:7,intro:"Sleep is a recurring biological state important to health. Sleep patterns and needs vary with age, health, work, culture, and individual circumstances.",lesson:"Sleep includes multiple stages that cycle across the night. Circadian timing and accumulated sleep pressure both influence sleep. Educational information cannot diagnose sleep disorders; persistent difficulties that affect daily life are a reason to consult a qualified health professional.",concepts:["Circadian rhythm","Sleep stages","Sleep pressure","Sleep hygiene"],example:"A regular wind-down routine may be helpful for some people, but shift work, caregiving, health, and living conditions can limit what is practical.",source:"National Heart, Lung, and Blood Institute: Sleep",url:"https://www.nhlbi.nih.gov/health/sleep",related:["Human Nervous System","Science of Stress","Health Literacy"]},
    {category:categories[6],title:"Biophilic Design",level:"Beginner",minutes:7,intro:"Biophilic design explores ways to connect built environments with nature. Approaches can include daylight, views, natural materials, and plant life when suitable and accessible.",lesson:"Design strategies should respond to climate, maintenance, allergies, accessibility, cost, and the people who use a place. Research on environmental preferences does not guarantee a particular health outcome for every person or project.",concepts:["Nature connection","Daylight","Access","Context-sensitive design"],example:"A renter might add a low-maintenance plant or use a view to an outdoor area, while someone with plant allergies might choose natural imagery or simply prioritize fresh air and daylight.",source:"U.S. General Services Administration: Biophilic design",url:"https://www.gsa.gov/real-estate/design-and-construction/landscape-architecture/biophilic-design",related:["Environmental Psychology","Lighting and Human Well-being","Sustainable Architecture"]},
    {category:categories[14],title:"The Science of Climate Change",level:"Beginner",minutes:8,intro:"Earth's climate changes naturally, and human activities—especially greenhouse-gas emissions—are the dominant cause of the warming observed since the mid-20th century.",lesson:"Climate science combines observations, physical theory, and models. Scientists distinguish weather from climate and communicate uncertainty as a range, not as evidence that nothing is known. Impacts differ by region and interact with infrastructure, ecosystems, and social conditions.",concepts:["Greenhouse effect","Climate and weather","Emissions","Climate impacts"],example:"A local heat-risk plan can combine temperature records, shade access, public health information, and community knowledge rather than relying on one global average.",source:"NASA: Climate change evidence",url:"https://climate.nasa.gov/evidence/",related:["Renewable Energy","Environmental Studies","Sustainable Cities"]}
  ];
  function renderReadingShelf(){
    const books=[...state.books].sort((a,b)=>(b.updatedAt||b.createdAt||0)-(a.updatedAt||a.createdAt||0));
    $("readingShelfList").innerHTML=books.length
      ?books.map(book=>`<article class="reading-book-card" data-book-card="${escapeHtml(book.id)}"><div><h3>${escapeHtml(book.title||"Untitled book")}</h3><p>${escapeHtml(book.author||"Author not recorded")}</p></div><label>Reading status<select data-book-status><option ${book.status==="Want to read"?"selected":""}>Want to read</option><option ${book.status==="Reading"?"selected":""}>Reading</option><option ${book.status==="Paused"?"selected":""}>Paused</option><option ${book.status==="Finished"?"selected":""}>Finished</option></select></label><label>Your notes <span class="field-note">(private)</span><textarea data-book-notes maxlength="1000" placeholder="A thought, question, or passage to revisit">${escapeHtml(book.notes||"")}</textarea></label><div class="reading-book-actions"><button type="button" class="secondary-button" data-save-book>Save changes</button><button type="button" class="text-button" data-remove-book>Remove</button></div></article>`).join("")
      :`<p class="field-note">Your reading shelf is empty. Add a book whenever you are ready.</p>`;
    document.querySelectorAll("[data-save-book]").forEach(button=>button.addEventListener("click",async()=>{
      const card=button.closest("[data-book-card]");
      const book=state.books.find(item=>item.id===card?.dataset.bookCard);
      if(!book||!card)return;
      const updated={...book,status:card.querySelector("[data-book-status]").value,notes:card.querySelector("[data-book-notes]").value.trim(),updatedAt:Date.now()};
      try{
        await saveDocument("books",book.id,updated);
        const index=state.books.findIndex(item=>item.id===book.id);
        state.books[index]=updated;
        toast("Reading notes saved privately");
        renderReadingShelf();
      }catch(error){toast("Could not save reading notes: "+error.message);}
    }));
    document.querySelectorAll("[data-remove-book]").forEach(button=>button.addEventListener("click",async()=>{
      const card=button.closest("[data-book-card]");
      const book=state.books.find(item=>item.id===card?.dataset.bookCard);
      if(!book||!confirm(`Remove “${book.title}” from your reading shelf?`))return;
      try{
        await deleteDocument("books",book.id);
        state.books=state.books.filter(item=>item.id!==book.id);
        renderReadingShelf();
      }catch(error){toast("Could not remove this book: "+error.message);}
    }));
  }
  $("readingBookForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const title=$("readingBookTitle").value.trim();
    if(!title){$("readingBookError").textContent="Enter a book title.";return;}
    const now=Date.now();
    const book={id:crypto.randomUUID(),title,author:$("readingBookAuthor").value.trim(),status:"Want to read",notes:"",createdAt:now,updatedAt:now};
    try{
      await saveDocument("books",book.id,book);
      state.books.unshift(book);
      $("readingBookForm").reset();
      $("readingBookError").textContent="";
      renderReadingShelf();
    }catch(error){$("readingBookError").textContent="Could not add this book: "+error.message;}
  });
  function renderArticles(){
    const q=$("learnSearch").value.toLowerCase(),filter=$("learnFilter").value,level=$("learnLevel").value;
    const matching=articles.filter(a=>(!filter||a.category===filter)&&(!level||a.level===level)&&(!q||`${a.category} ${a.title} ${a.intro}`.toLowerCase().includes(q)));
    $("learnCount").textContent=`${matching.length} published learning modules · ${articles.length} total across ${new Set(articles.map(article=>article.category)).size} subjects`;
    $("learnList").innerHTML=matching.map(a=>`<article class="feature-card learning-card"><p class="eyebrow">${escapeHtml(a.category)}</p><h2>${escapeHtml(a.title)}</h2><p>${escapeHtml(a.intro)}</p><div class="lesson-meta"><span>${a.minutes} min</span><span>${a.level}</span></div><div class="lesson-actions"><button class="text-button" data-open-topic="${escapeHtml(a.title)}">Open module →</button><button class="text-button" data-save-topic="${escapeHtml(a.title)}" aria-label="Save ${escapeHtml(a.title)}">♡ Save</button></div></article>`).join("")||`<article class="panel"><p>No published modules match these filters yet. Try another subject or search.</p></article>`;
    document.querySelectorAll("[data-open-topic]").forEach(button=>button.addEventListener("click",()=>renderLesson(articles.find(a=>a.title===button.dataset.openTopic))));
    document.querySelectorAll("[data-save-topic]").forEach(button=>button.addEventListener("click",async()=>{
      const article=articles.find(item=>item.title===button.dataset.saveTopic);
      if(!article)return;
      const item={id:`topic-${article.title.toLowerCase().replace(/[^a-z0-9]+/g,"-")}`,title:article.title,category:article.category,kind:"learning-topic",url:article.url};
      try{await saveDocument("archive",item.id,item);upsertArchiveItem(item);toast("Topic saved to your archive");}
      catch(error){console.error("Could not save the learning topic.",error);}
    }));
  }
  function renderLesson(article){
    if(!article)return;
    routeContent.innerHTML=`<button id="backToTopics" class="text-button">← All topics</button>${pageHeading(escapeHtml(article.category),escapeHtml(article.title),`${article.minutes} minute read · ${article.level}`)}
      <article class="lesson-layout"><div class="lesson-main"><section class="lesson-section"><p class="eyebrow">Introduction</p><p>${escapeHtml(article.intro)}</p></section><section class="lesson-section"><p class="eyebrow">Explore the idea</p><p>${escapeHtml(article.lesson)}</p></section><section class="lesson-section"><p class="eyebrow">Key concepts</p><ul>${article.concepts.map(term=>`<li><strong>${escapeHtml(term)}</strong></li>`).join("")}</ul></section><section class="lesson-section"><p class="eyebrow">Everyday example</p><p>${escapeHtml(article.example)}</p></section><section class="lesson-section"><details><summary>Optional knowledge check</summary><p>Try answering these in your own words. This reflection is not graded.</p><ol><li>How would you explain ${escapeHtml(article.title)} in one or two sentences?</li><li>Which two key concepts from this lesson are most useful, and why?</li><li>What example from your own experience connects to this topic?</li><li>What evidence would help you check an assumption about this topic?</li><li>What question would you like to explore next?</li></ol></details></section><section class="lesson-section"><p class="eyebrow">Further reading</p><p>This introduction is a starting point. Consult the linked reference and related topics for deeper exploration.</p><a class="tile-link" href="${article.url}" target="_blank" rel="noopener">Reference: ${escapeHtml(article.source)} ↗</a></section></div><aside class="lesson-aside"><p class="eyebrow">Continue exploring</p>${article.related.map(title=>`<button class="related-topic" data-related="${escapeHtml(title)}">${escapeHtml(title)} →</button>`).join("")}<button id="completeTopicBtn" class="primary-button">Mark as explored</button></aside></article>`;
    $("backToTopics").addEventListener("click",renderLearn);
    $("completeTopicBtn").addEventListener("click",async()=>{
      const item={id:`learned-${article.title.toLowerCase().replace(/[^a-z0-9]+/g,"-")}`,title:article.title,category:article.category,kind:"completed-reading",completedAt:Date.now()};
      try{await saveDocument("archive",item.id,item);upsertArchiveItem(item);toast("Added to your learning history");}
      catch(error){console.error("Could not save learning progress.",error);}
    });
    document.querySelectorAll("[data-related]").forEach(button=>button.addEventListener("click",()=>{const related=articles.find(item=>item.title===button.dataset.related);if(related)renderLesson(related);else toast("That module is not published yet");}));
  }
  $("learnSearch").addEventListener("input",renderArticles);$("learnFilter").addEventListener("change",renderArticles);$("learnLevel").addEventListener("change",renderArticles);renderReadingShelf();renderArticles();
}

function renderJournal() {
  routeContent.innerHTML=`${pageHeading("Your private thoughts","Journal","Stored in your account and private by default.")}
    <div class="toolbar"><input id="journalSearch" type="search" placeholder="Search entries"><select id="journalCategory"><option value="">All categories</option><option>Reflection</option><option>Memory</option><option>Ideas</option><option>Learning</option><option>Gratitude</option></select><button id="newEntryBtn" class="primary-button">New entry</button></div>
    <section id="journalArea"></section>`;
  $("newEntryBtn").addEventListener("click",()=>openEntryEditor());
  $("journalSearch").addEventListener("input",renderEntries);$("journalCategory").addEventListener("change",renderEntries);renderEntries();
  function renderEntries(){
    const q=$("journalSearch").value.toLowerCase(),category=$("journalCategory").value;
    const filtered=state.entries.filter(e=>!["mood-checkin","habit-checkin"].includes(e.kind)&&(!category||e.category===category)&&(!q||`${e.title} ${e.body}`.toLowerCase().includes(q))).sort((a,b)=>(b.updated||0)-(a.updated||0));
    $("journalArea").innerHTML=filtered.length?`<div class="entry-list">${filtered.map(e=>`<article class="entry-card" data-entry="${e.id}"><h3>${escapeHtml(e.title||"Untitled")}</h3><p>${escapeHtml((e.body||"").slice(0,180))}</p><small>${escapeHtml(e.category||"Reflection")}</small></article>`).join("")}</div>`:`<article class="panel"><h2>A quiet page</h2><p>Create a journal entry when you are ready.</p></article>`;
    document.querySelectorAll("[data-entry]").forEach(card=>card.addEventListener("click",()=>openEntryEditor(state.entries.find(e=>e.id===card.dataset.entry))));
  }
  function openEntryEditor(entry={}) {
    $("journalArea").innerHTML=`<section class="editor"><label>Title<input id="entryTitle" value="${escapeHtml(entry.title||"")}"></label><label>Category<select id="entryCategory"><option ${entry.category==="Reflection"?"selected":""}>Reflection</option><option ${entry.category==="Memory"?"selected":""}>Memory</option><option ${entry.category==="Ideas"?"selected":""}>Ideas</option><option ${entry.category==="Learning"?"selected":""}>Learning</option><option ${entry.category==="Gratitude"?"selected":""}>Gratitude</option></select></label><textarea id="entryBody" aria-label="Journal entry">${escapeHtml(entry.body||"")}</textarea><div class="dialog-actions"><button id="deleteEntryBtn" class="danger-button" ${entry.id?"":"hidden"}>Delete</button><button id="cancelEntryBtn" class="secondary-button">Back</button><button id="saveEntryBtn" class="primary-button">Save entry</button></div></section>`;
    const titleField=$("entryTitle"),categoryField=$("entryCategory"),bodyField=$("entryBody");
    let timer;
    bodyField.addEventListener("input",()=>{clearTimeout(timer);timer=setTimeout(()=>saveEntry(false),900)});
    $("saveEntryBtn").addEventListener("click",()=>{clearTimeout(timer);saveEntry(true);});
    $("cancelEntryBtn").addEventListener("click",renderEntries);
    $("deleteEntryBtn").addEventListener("click",async()=>{
      if(!confirm("Delete this private entry?"))return;
      clearTimeout(timer);
      try{
        await deleteDocument("entries",entry.id);
        state.entries=state.entries.filter(item=>item.id!==entry.id);
        renderEntries();
      }catch(error){toast("Could not delete the journal entry: "+error.message);}
    });
    async function saveEntry(show){
      const data={id:entry.id||crypto.randomUUID(),title:titleField.value.trim(),category:categoryField.value,body:bodyField.value,updated:Date.now(),created:entry.created||Date.now()};
      try{await saveDocument("entries",data.id,data);}
      catch(error){return;}
      const index=state.entries.findIndex(item=>item.id===data.id);
      index>=0?state.entries[index]=data:state.entries.push(data);
      entry=data;
      if(show){toast("Entry saved");renderEntries();}
    }
  }
}

function renderCreate() {
  routeContent.innerHTML=`${pageHeading("Your creative workspace","Create","Give unfinished ideas somewhere to live.")}
    <div class="toolbar"><input id="draftSearch" type="search" placeholder="Search drafts"><button id="newDraftBtn" class="primary-button">New project</button></div><section id="draftArea" class="entry-list"></section>`;
  $("newDraftBtn").addEventListener("click",()=>openDraft({}));
  $("draftSearch").addEventListener("input",()=>renderDrafts());renderDrafts();
  function renderDrafts(){const q=$("draftSearch").value.toLowerCase();const filtered=state.drafts.filter(d=>`${d.title} ${d.body}`.toLowerCase().includes(q));$("draftArea").innerHTML=filtered.length?filtered.map(d=>`<article class="entry-card" data-draft="${d.id}"><h3>${escapeHtml(d.title||"Untitled project")}</h3><p>${escapeHtml((d.body||"").slice(0,180))}</p></article>`).join(""):`<article class="panel"><h2>Start with a shape</h2><p>A poem, story, essay, or collection of ideas can begin with a few lines.</p></article>`;document.querySelectorAll("[data-draft]").forEach(card=>card.addEventListener("click",()=>openDraft(state.drafts.find(d=>d.id===card.dataset.draft))));}
  function openDraft(draft){
    $("draftArea").innerHTML=`<section class="editor"><label>Project title<input id="draftTitle" value="${escapeHtml(draft.title||"")}"></label><label>Format<select id="draftFormat"><option ${draft.format==="Poetry"?"selected":""}>Poetry</option><option ${draft.format==="Story"?"selected":""}>Story</option><option ${draft.format==="Essay"?"selected":""}>Essay</option><option ${draft.format==="Brainstorm"?"selected":""}>Brainstorm</option></select></label><textarea id="draftBody" aria-label="Creative text">${escapeHtml(draft.body||"")}</textarea><div class="dialog-actions"><button id="deleteDraftBtn" class="danger-button" ${draft.id?"":"hidden"}>Delete</button><button id="cancelDraftBtn" class="secondary-button">Back</button><button id="saveDraftBtn" class="primary-button">Save draft</button></div></section>`;
    $("saveDraftBtn").addEventListener("click",async()=>{
      const data={id:draft.id||crypto.randomUUID(),title:$("draftTitle").value.trim(),format:$("draftFormat").value,body:$("draftBody").value,updated:Date.now()};
      try{
        await saveDocument("drafts",data.id,data);
        const index=state.drafts.findIndex(item=>item.id===data.id);
        if(index<0)state.drafts.push(data);else state.drafts[index]=data;
        toast("Draft saved");
        renderDrafts();
      }catch(error){console.error("Could not save the draft.",error);}
    });
    $("cancelDraftBtn").addEventListener("click",renderDrafts);
    $("deleteDraftBtn").addEventListener("click",async()=>{
      try{
        await deleteDocument("drafts",draft.id);
        state.drafts=state.drafts.filter(item=>item.id!==draft.id);
        renderDrafts();
      }catch(error){toast("Could not delete the draft: "+error.message);}
    });
  }
}

function renderSpaces() {
  const scoreValue=state.profile.archetypeScore??readPrivateLocalData("archetypeScore");
  const score=scoreValue===null||scoreValue===""?NaN:Number(scoreValue);
  const palette=savedColorProfiles.find(item=>Number.isFinite(score)&&score>=item.range[0]&&score<=item.range[1]);
  const roomColors=palette?.core||["#390522","#4a1233","#d5afc1","#b7a0ce"];
  routeContent.innerHTML=`${pageHeading("Your physical environment","Spaces","Practical design ideas for renters, shared homes, small rooms, and different budgets.")}`
    +`<section class="panel"><h2>Room concept</h2><form id="roomForm" class="room-form"><label>Room type<select id="roomType"><option>Bedroom</option><option>Study</option><option>Living room</option><option>Kitchen</option><option>Shared space</option></select></label><label>Approximate dimensions<input id="roomSize" placeholder="e.g. 4 × 3 metres"></label><label>Natural light<select id="roomLight"><option>Low</option><option>Moderate</option><option>Bright</option></select></label><label>Preferred atmosphere<select id="roomAtmosphere"><option>Calm</option><option>Focused</option><option>Social</option><option>Restful</option></select></label><label>Budget range<select id="roomBudget"><option>Low cost</option><option>Mid range</option><option>Flexible</option></select></label><label>Key need<input id="roomNeed" placeholder="Storage, accessibility, quiet..."></label></form><button id="saveRoomBtn" class="primary-button" style="margin-top:16px">Save room concept</button><div id="roomResult" class="room-result"></div></section>`;
  $("saveRoomBtn").addEventListener("click",async()=>{
    const data={id:crypto.randomUUID(),type:$("roomType").value,size:$("roomSize").value,light:$("roomLight").value,atmosphere:$("roomAtmosphere").value,budget:$("roomBudget").value,need:$("roomNeed").value,colors:[...roomColors],updated:Date.now()};
    try{await saveDocument("rooms",data.id,data);state.rooms.push(data);renderRoomResult(data);toast("Room concept saved");}
    catch(error){console.error("Could not save the room concept.",error);}
  });
  if(state.rooms.length)renderRoomResult(state.rooms[state.rooms.length-1]);
  function renderRoomResult(room){$("roomResult").innerHTML=`<article class="panel"><h3>${escapeHtml(room.type)} concept</h3><p><strong>Light:</strong> ${escapeHtml(room.light)}. Use glare control and one warm ambient layer. Keep any strong lighting claim separate from guaranteed physiological effects.</p><p><strong>Atmosphere:</strong> ${escapeHtml(room.atmosphere)}. Consider a clear circulation path, flexible storage, and materials that suit the existing building.</p><p><strong>Budget:</strong> ${escapeHtml(room.budget)}. Prioritize movable, repairable changes you are allowed to make.</p><div class="palette" aria-label="Suggested palette">${roomColors.slice(0,4).map(color=>`<span style="background:${color}"></span>`).join("")}</div></article>`;}
}

function renderGrowth() {
  const today=localDateKey();
  const planDays=Array.from({length:7},(_,offset)=>{
    const date=new Date();
    date.setDate(date.getDate()+offset);
    return localDateKey(date);
  });
  const planDayLabel=(date,index)=>{
    const dateValue=new Date(`${date}T12:00:00`);
    const formatted=new Intl.DateTimeFormat("en",{weekday:"long",month:"short",day:"numeric"}).format(dateValue);
    return `${index===0?"Today":index===1?"Tomorrow":formatted} · ${formatted}`;
  };
  const moodOptions=[
    ["calm","Calm"],["curious","Curious"],["hopeful","Hopeful"],["content","Content"],
    ["tired","Tired"],["tense","Tense"],["sad","Sad"],["mixed","Mixed"],["unsure","Not sure"]
  ];
  const contextOptions=[
    ["rest","Rest"],["relationships","Relationships"],["work-learning","Work or learning"],
    ["health","Health"],["environment","Home or surroundings"],["creative","Creative time"],["other","Something else"]
  ];
  const contextLabels=Object.fromEntries(contextOptions);
  const todayMood=state.entries.find(entry=>entry.kind==="mood-checkin"&&entry.id===`mood-${today}`);
  const habits=Array.isArray(state.profile.habits)
    ?state.profile.habits.filter(habit=>habit&&typeof habit.id==="string"&&typeof habit.title==="string")
    :[];
  routeContent.innerHTML=`${pageHeading("Personal development","My Growth","Goals and reflection are optional. Missed intentions do not need to become a measure of worth.")}
    <div class="wellbeing-grid">
      <section class="panel wellbeing-panel">
        <p class="eyebrow">A private pause</p><h2>How are you feeling today?</h2>
        <p>This is a reflection, not a diagnosis. Choose only what feels useful; your check-ins are private.</p>
        <form id="moodCheckinForm">
          <fieldset class="mood-options"><legend>Choose a word to save a check-in</legend><div class="mood-choice-grid">
            ${moodOptions.map(([value,label])=>`<label class="mood-choice"><input type="radio" name="dailyMood" value="${value}" required ${todayMood?.mood===value?"checked":""}><span>${label}</span></label>`).join("")}
          </div></fieldset>
          <fieldset class="mood-context"><legend>Anything you want to notice? <span class="field-note">(optional)</span></legend>
            ${contextOptions.map(([value,label])=>`<label><input type="checkbox" value="${value}" data-mood-context ${todayMood?.factors?.includes(value)?"checked":""}>${label}</label>`).join("")}
          </fieldset>
          <label for="moodNote">A few private words <span class="field-note">(optional)</span></label>
          <textarea id="moodNote" maxlength="500" placeholder="What would you like to remember about today?">${escapeHtml(todayMood?.note||"")}</textarea>
          <p id="moodCheckinError" class="form-error" role="alert"></p>
          <button class="primary-button" type="submit">${todayMood?"Update today's check-in":"Save today's check-in"}</button>
        </form>
      </section>
      <section class="panel wellbeing-panel">
        <p class="eyebrow">Gentle practice</p><h2>Habits, without streaks</h2>
        <p>Choose small practices that matter to you. Log a moment when you do one—there are no targets, reminders, or missed-day penalties.</p>
        <form id="habitForm" class="habit-form">
          <label for="habitTitle">A practice you want to make room for</label>
          <input id="habitTitle" maxlength="120" required placeholder="For example, read a few pages">
          <label for="habitReason">Why it matters to you <span class="field-note">(optional)</span></label>
          <input id="habitReason" maxlength="180" placeholder="Your reason, in your own words">
          <p id="habitError" class="form-error" role="alert"></p>
          <button class="secondary-button" type="submit">Add a practice</button>
        </form>
        <div id="habitList" class="habit-list"></div>
      </section>
    </div>
    <section class="panel weekly-plan-panel"><p class="eyebrow">A flexible week</p><h2>Plan the next seven days</h2><p>Make room for what matters, then change the plan whenever life changes.</p>
      <form id="weeklyPlanForm" class="weekly-plan-form"><label for="weeklyPlanText">One small intention</label><input id="weeklyPlanText" maxlength="120" required placeholder="Something you would like to make time for"><label for="weeklyPlanDate">Choose a day</label><select id="weeklyPlanDate">${planDays.map((date,index)=>`<option value="${date}">${escapeHtml(planDayLabel(date,index))}</option>`).join("")}</select><button class="secondary-button" type="submit">Add to the week</button></form>
      <div id="weeklyPlanList" class="weekly-plan-list"></div>
    </section>
    <section class="panel wellbeing-history-panel"><p class="eyebrow">Looking back gently</p><h2>Recent check-ins</h2><div id="moodHistory" class="wellbeing-history"></div></section>
    <section class="panel wellbeing-goals-panel"><h2>Goals</h2><div class="toolbar"><input id="goalTitle" placeholder="A goal to work toward"><button id="addGoalBtn" class="primary-button">Add goal</button></div><section id="goalList" class="entry-list"></section></section>
    <section class="panel weekly-reflection-panel"><h2>Weekly reflection</h2><p>What did you learn? What did you try? What would feel useful next week?</p><textarea id="weeklyReflection" placeholder="A short, private summary">${escapeHtml(state.profile.weeklyReflection||"")}</textarea><button id="saveWeeklyBtn" class="primary-button">Save reflection</button></section>`;

  const moodHistory=state.entries
    .filter(entry=>entry.kind==="mood-checkin")
    .sort((a,b)=>String(b.date||b.id).localeCompare(String(a.date||a.id)))
    .slice(0,14);
  $("moodHistory").innerHTML=moodHistory.length
    ?moodHistory.map(entry=>{
      const moodLabel=moodOptions.find(([value])=>value===entry.mood)?.[1]||"Check-in";
      const factors=Array.isArray(entry.factors)?entry.factors.filter(value=>contextLabels[value]).map(value=>contextLabels[value]):[];
      const date=new Date(`${entry.date||entry.id.replace(/^mood-/,"")}T12:00:00`);
      const dateLabel=Number.isNaN(date.getTime())?escapeHtml(entry.date||""):new Intl.DateTimeFormat("en",{weekday:"short",month:"short",day:"numeric"}).format(date);
      return `<article class="wellbeing-history-item"><div><strong>${escapeHtml(moodLabel)}</strong><time datetime="${escapeHtml(entry.date||"")}">${dateLabel}</time></div>${factors.length?`<p>${factors.map(escapeHtml).join(" · ")}</p>`:""}${entry.note?`<p>${escapeHtml(entry.note)}</p>`:""}<button type="button" class="text-button" data-delete-mood="${escapeHtml(entry.id)}">Remove check-in</button></article>`;
    }).join("")
    :`<p class="field-note">Your check-ins will appear here. There is no score or streak to maintain.</p>`;
  $("habitList").innerHTML=habits.length
    ?habits.map(habit=>{
      const todayLog=state.entries.some(entry=>entry.kind==="habit-checkin"&&entry.habitId===habit.id&&entry.date===today);
      const moments=state.entries.filter(entry=>entry.kind==="habit-checkin"&&entry.habitId===habit.id).length;
      return `<article class="habit-card"><div><h3>${escapeHtml(habit.title)}</h3>${habit.reason?`<p>${escapeHtml(habit.reason)}</p>`:""}<small>${moments} moment${moments===1?"":"s"} recorded · no streaks tracked</small></div><div class="habit-actions"><button type="button" class="secondary-button" data-log-habit="${escapeHtml(habit.id)}" aria-pressed="${todayLog}">${todayLog?"Undo today's log":"Log a moment today"}</button><button type="button" class="text-button" data-remove-habit="${escapeHtml(habit.id)}">Remove</button></div></article>`;
    }).join("")
    :`<p class="field-note">Your practices belong to you. Add one only if it would be helpful.</p>`;
  function renderWeeklyPlan(){
    $("weeklyPlanList").innerHTML=planDays.map((date,index)=>{
      const daily=state.intentions.filter(item=>(item.date||today)===date);
      return `<section class="weekly-plan-day"><h3>${escapeHtml(planDayLabel(date,index))}</h3>${daily.length
        ?daily.map(item=>`<div class="weekly-plan-item ${item.completed?"complete":""}"><input type="checkbox" id="plan-${escapeHtml(item.id)}" data-plan-check="${escapeHtml(item.id)}" ${item.completed?"checked":""}><label for="plan-${escapeHtml(item.id)}">${escapeHtml(item.text)}</label><button type="button" class="text-button" data-plan-delete="${escapeHtml(item.id)}" aria-label="Remove ${escapeHtml(item.text)}">Remove</button></div>`).join("")
        :`<p class="field-note">Open space</p>`}</section>`;
    }).join("");
    document.querySelectorAll("[data-plan-check]").forEach(box=>box.addEventListener("change",async()=>{
      const item=state.intentions.find(value=>value.id===box.dataset.planCheck);
      if(!item)return;
      const previous=item.completed;
      item.completed=box.checked;
      try{await saveDocument("intentions",item.id,item);renderWeeklyPlan();}
      catch(error){item.completed=previous;box.checked=previous;toast("Could not update this intention: "+error.message);}
    }));
    document.querySelectorAll("[data-plan-delete]").forEach(button=>button.addEventListener("click",async()=>{
      try{
        await deleteDocument("intentions",button.dataset.planDelete);
        state.intentions=state.intentions.filter(item=>item.id!==button.dataset.planDelete);
        renderWeeklyPlan();
      }catch(error){toast("Could not remove this intention: "+error.message);}
    }));
  }
  $("weeklyPlanForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const text=$("weeklyPlanText").value.trim();
    const date=$("weeklyPlanDate").value;
    if(!text||!planDays.includes(date))return;
    const item={id:crypto.randomUUID(),text,completed:false,date};
    try{
      await saveDocument("intentions",item.id,item);
      state.intentions.push(item);
      $("weeklyPlanText").value="";
      renderWeeklyPlan();
    }catch(error){toast("Could not add this intention: "+error.message);}
  });
  renderWeeklyPlan();
  $("moodCheckinForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const selected=document.querySelector('input[name="dailyMood"]:checked');
    const error=$("moodCheckinError");
    error.textContent="";
    if(!selected){error.textContent="Choose a feeling or leave this check-in for another time.";return;}
    const previous=state.entries.find(entry=>entry.kind==="mood-checkin"&&entry.id===`mood-${today}`);
    const entry={
      id:`mood-${today}`,kind:"mood-checkin",date:today,mood:selected.value,
      factors:[...document.querySelectorAll("[data-mood-context]:checked")].map(input=>input.value),
      note:$("moodNote").value.trim(),createdAt:previous?.createdAt||Date.now(),updated:Date.now()
    };
    try{
      await saveDocument("entries",entry.id,entry);
      const index=state.entries.findIndex(item=>item.id===entry.id);
      if(index<0)state.entries.push(entry);else state.entries[index]=entry;
      toast("Check-in saved privately");
      renderGrowth();
    }catch(saveError){error.textContent="Could not save this check-in: "+saveError.message;}
  });
  document.querySelectorAll("[data-delete-mood]").forEach(button=>button.addEventListener("click",async()=>{
    if(!confirm("Remove this private check-in?"))return;
    try{
      await deleteDocument("entries",button.dataset.deleteMood);
      state.entries=state.entries.filter(entry=>entry.id!==button.dataset.deleteMood);
      renderGrowth();
    }catch(error){toast("Could not remove the check-in: "+error.message);}
  }));
  $("habitForm").addEventListener("submit",async event=>{
    event.preventDefault();
    const title=$("habitTitle").value.trim();
    if(!title){$("habitError").textContent="Add a short name for this practice.";return;}
    const habit={id:crypto.randomUUID(),title,reason:$("habitReason").value.trim(),createdAt:Date.now()};
    const nextHabits=[...habits,habit];
    try{
      await saveDocument("profile","main",{habits:nextHabits});
      state.profile={...state.profile,habits:nextHabits};
      renderGrowth();
    }catch(error){$("habitError").textContent="Could not save this practice: "+error.message;}
  });
  document.querySelectorAll("[data-log-habit]").forEach(button=>button.addEventListener("click",async()=>{
    const habit=habits.find(item=>item.id===button.dataset.logHabit);
    if(!habit)return;
    const logId=`habit-${habit.id}-${today}`;
    const existing=state.entries.find(entry=>entry.id===logId);
    try{
      if(existing){
        await deleteDocument("entries",logId);
        state.entries=state.entries.filter(entry=>entry.id!==logId);
      }else{
        const entry={id:logId,kind:"habit-checkin",habitId:habit.id,date:today,createdAt:Date.now()};
        await saveDocument("entries",logId,entry);
        state.entries.push(entry);
      }
      renderGrowth();
    }catch(error){toast("Could not update this practice: "+error.message);}
  }));
  document.querySelectorAll("[data-remove-habit]").forEach(button=>button.addEventListener("click",async()=>{
    const habit=habits.find(item=>item.id===button.dataset.removeHabit);
    if(!habit||!confirm(`Remove “${habit.title}” and its private logs?`))return;
    const logs=state.entries.filter(entry=>entry.kind==="habit-checkin"&&entry.habitId===habit.id);
    try{
      const nextHabits=habits.filter(item=>item.id!==habit.id);
      await saveDocument("profile","main",{habits:nextHabits});
      state.profile={...state.profile,habits:nextHabits};
      renderGrowth();
      try{
        await deleteRefsInBatches(logs.map(entry=>pathFor("entries",entry.id)));
        state.entries=state.entries.filter(entry=>entry.kind!=="habit-checkin"||entry.habitId!==habit.id);
        toast("Practice and its private logs removed");
      }catch(error){
        console.error("The practice was removed, but some of its private logs could not be deleted.",error);
        toast("Practice removed; could not delete every private log: "+error.message);
      }
      renderGrowth();
    }catch(error){toast("Could not remove this practice: "+error.message);}
  }));

  const goalInput=$("goalTitle");
  $("addGoalBtn").addEventListener("click",async()=>{
    const title=goalInput.value.trim();
    if(!title)return;
    const goal={id:crypto.randomUUID(),title,completed:false,updated:Date.now()};
    try{await saveDocument("goals",goal.id,goal);state.goals.push(goal);goalInput.value="";renderGoals();}
    catch(error){console.error("Could not save the goal.",error);}
  });
  $("saveWeeklyBtn").addEventListener("click",async()=>{
    const reflection=$("weeklyReflection").value;
    try{
      await saveDocument("profile","main",{weeklyReflection:reflection});
      state.profile.weeklyReflection=reflection;
      toast("Weekly reflection saved");
    }catch(error){console.error("Could not save the weekly reflection.",error);}
  });
  renderGoals();
  function renderGoals(){
    $("goalList").innerHTML=state.goals.length
      ?state.goals.map(goal=>`<article class="intention ${goal.completed?"complete":""}"><input type="checkbox" data-goal-check="${escapeHtml(goal.id)}" ${goal.completed?"checked":""}><label>${escapeHtml(goal.title)}</label><button data-goal-delete="${escapeHtml(goal.id)}" aria-label="Remove goal">×</button></article>`).join("")
      :`<article class="panel"><h2>No goal yet</h2><p>A goal can be learning, reading, organizing, creating, resting, or caring for something important.</p></article>`;
    document.querySelectorAll("[data-goal-check]").forEach(box=>box.addEventListener("change",async()=>{
      const goal=state.goals.find(item=>item.id===box.dataset.goalCheck);
      if(!goal)return;
      const previous=goal.completed;
      goal.completed=box.checked;
      try{await saveDocument("goals",goal.id,goal);renderGoals();}
      catch(error){goal.completed=previous;box.checked=previous;console.error("Could not update the goal.",error);}
    }));
    document.querySelectorAll("[data-goal-delete]").forEach(button=>button.addEventListener("click",async()=>{
      try{
        await deleteDocument("goals",button.dataset.goalDelete);
        state.goals=state.goals.filter(goal=>goal.id!==button.dataset.goalDelete);
        renderGoals();
      }catch(error){toast("Could not delete the goal: "+error.message);}
    }));
  }
}

function renderArchive() {
  routeContent.innerHTML=`${pageHeading("Your personal universe","My Archive","Saved affirmations, ideas, memories, and completed work.")}<div class="toolbar"><input id="archiveSearch" type="search" placeholder="Search archive"></div><section id="archiveGrid" class="archive-grid"></section>`;
  $("archiveSearch").addEventListener("input",renderItems);renderItems();
  function archiveValueMarkup(value,depth=0) {
    if(value===null||value===undefined)return `<span class="archive-empty-value">None</span>`;
    if(value instanceof Date)return escapeHtml(value.toLocaleString());
    if(value&&typeof value.toDate==="function")return escapeHtml(value.toDate().toLocaleString());
    if(Array.isArray(value)){
      if(!value.length)return `<span class="archive-empty-value">None</span>`;
      return `<ul class="archive-value-list">${value.slice(0,40).map(item=>`<li>${archiveValueMarkup(item,depth+1)}</li>`).join("")}${value.length>40?`<li>And ${value.length-40} more</li>`:""}</ul>`;
    }
    if(typeof value==="object"){
      const fields=Object.entries(value).slice(0,30);
      if(!fields.length)return `<span class="archive-empty-value">None</span>`;
      if(depth>=3)return escapeHtml(fields.map(([key])=>key).join(", "));
      return `<dl class="archive-value-details">${fields.map(([key,item])=>`<div><dt>${escapeHtml(key.replace(/([a-z0-9])([A-Z])/g,"$1 $2").replace(/[_-]/g," "))}</dt><dd>${archiveValueMarkup(item,depth+1)}</dd></div>`).join("")}</dl>`;
    }
    if(typeof value==="boolean")return value?"Yes":"No";
    return escapeHtml(String(value));
  }
  function archiveSavedDate(item) {
    const value=item.createdAt??item.savedAt??item.timestamp;
    let date=null;
    if(value instanceof Date)date=value;
    else if(value&&typeof value.toDate==="function")date=value.toDate();
    else if(typeof value==="number"||typeof value==="string")date=new Date(value);
    return date instanceof Date&&!Number.isNaN(date.getTime())?{label:date.toLocaleString(),datetime:date.toISOString()}:null;
  }
  function archiveDetailsMarkup(item) {
    const hiddenFields=new Set(["id","title","kind","body","text","svg","colors","color","createdAt","savedAt","updatedAt","category"]);
    const fields=Object.entries(item).filter(([key,value])=>!hiddenFields.has(key)&&value!==undefined);
    const colors=Array.isArray(item.colors)?item.colors.filter(color=>parseHexColor(color)):[];
    const singleColor=parseHexColor(item.color)?item.color:null;
    const detailColors=colors.length?colors:singleColor?[singleColor]:[item.foreground,item.background].filter(color=>parseHexColor(color));
    const detailPaletteLabel=colors.length?"Saved palette colours":singleColor?"Saved colour":"Saved colour pairing";
    const savedDate=archiveSavedDate(item);
    const narrative=[item.body,item.text].filter(value=>typeof value==="string"&&value.trim());
    return `<div class="archive-item-details">
      ${narrative.map(text=>`<p>${escapeHtml(text)}</p>`).join("")}
      ${detailColors.length?`<div class="archive-detail-palette" aria-label="${detailPaletteLabel}">${detailColors.map(color=>`<span><i style="--swatch-color:${escapeHtml(color)}"></i>${escapeHtml(color.toUpperCase())}</span>`).join("")}</div>`:""}
      ${savedDate?`<p class="archive-saved-date"><strong>Saved</strong> <time datetime="${escapeHtml(savedDate.datetime)}">${escapeHtml(savedDate.label)}</time></p>`:""}
      ${fields.length?`<dl class="archive-detail-fields">${fields.map(([key,value])=>`<div><dt>${escapeHtml(key.replace(/([a-z0-9])([A-Z])/g,"$1 $2").replace(/[_-]/g," "))}</dt><dd>${archiveValueMarkup(value)}</dd></div>`).join("")}</dl>`:`<p class="field-note">No additional details were saved with this item.</p>`}
    </div>`;
  }
  function renderItems(){
    const q=$("archiveSearch").value.toLowerCase();
    const items=[
      ...state.archive.map(item=>({item,collection:"archive",displayKind:item.category||item.kind||"Saved"})),
      ...state.captured.map(item=>({item,collection:"captures",displayTitle:"Captured idea",displayKind:"idea"})),
      ...state.rooms.map(item=>({item,collection:"rooms",displayTitle:`${item.type||item.name||"Room"} room concept`,displayKind:"room"}))
    ].filter(({item,displayTitle,displayKind})=>`${displayTitle||item.title||item.text||""} ${item.body||""} ${item.text||""} ${item.poll?.question||""} ${item.category||item.kind||displayKind||""}`.toLowerCase().includes(q));
    $("archiveGrid").innerHTML=items.length?items.map(({item,collection,displayTitle,displayKind})=>{
      const title=displayTitle||item.title||item.text||"Saved item";
      const colors=Array.isArray(item.colors)?item.colors.filter(color=>parseHexColor(color)):[];
      const colorMarkup=item.color&&parseHexColor(item.color)
        ?`<span class="archive-item-colours" role="img" aria-label="Saved colour ${escapeHtml(item.color)}"><span style="--swatch-color:${escapeHtml(item.color)}"></span></span>`
        :colors.length?`<span class="archive-item-colours" role="img" aria-label="Saved palette with ${colors.length} colours">${colors.map(color=>`<span style="--swatch-color:${escapeHtml(color)}"></span>`).join("")}</span>`:"";
      const artworkMarkup=item.kind==="palette-artwork"&&typeof item.svg==="string"
        ?`<img class="archive-artwork-preview" alt="Saved ${escapeHtml([item.shape,item.style].filter(Boolean).join(" "))} palette artwork" src="data:image/svg+xml,${encodeURIComponent(item.svg)}">`:"";
      const summaryText=[item.body,item.text].find(value=>typeof value==="string"&&value.trim())||"";
      const summaryExcerpt=summaryText.length>180?`${summaryText.slice(0,180)}…`:summaryText;
      return `<details class="archive-item"><summary><span class="eyebrow">${escapeHtml(displayKind||item.category||item.kind||"Saved")}</span><span class="archive-item-title" role="heading" aria-level="3">${escapeHtml(title)}</span>${colorMarkup}${artworkMarkup}${summaryExcerpt?`<span class="archive-item-excerpt">${escapeHtml(summaryExcerpt)}</span>`:""}<span class="archive-expand-hint">Click to explore</span></summary><div class="archive-item-content">${archiveDetailsMarkup(item)}${item.poll?`<p><strong>Poll:</strong> ${escapeHtml(item.poll.question)} · ${item.poll.options.map(escapeHtml).join(" / ")}</p>`:""}<button type="button" class="secondary-button archive-delete-button" data-archive-delete="${escapeHtml(item.id||"")}" data-archive-collection="${collection}" aria-label="Delete ${escapeHtml(title)} from My Archive">Delete from My Archive</button></div></details>`;
    }).join(""):`<article class="panel"><h2>Nothing saved yet</h2><p>Affirmations, room concepts, and quick captures will appear here.</p></article>`;
    document.querySelectorAll("[data-archive-delete]").forEach(button=>button.addEventListener("click",async()=>{
      const collection=button.dataset.archiveCollection,id=button.dataset.archiveDelete,userId=currentUser?.uid;
      if(!userId||!id){toast("This saved item cannot be deleted right now.");return;}
      const stateKey={archive:"archive",captures:"captured",rooms:"rooms"}[collection];
      if(!stateKey){toast("This saved item has an unsupported collection.");return;}
      button.disabled=true;
      try{
        if(collection==="archive"&&state.profile.profileBackgroundArtworkId===id){
          const batch=writeBatch(db);
          batch.delete(doc(db,"users",userId,"archive",id));
          batch.set(doc(db,"users",userId),{profileBackgroundArtworkId:null,updatedAt:serverTimestamp()},{merge:true});
          await batch.commit();
          if(currentUser?.uid===userId)state.profile={...state.profile,profileBackgroundArtworkId:null};
        }else await deleteDocument(collection,id);
        if(currentUser?.uid===userId&&activeStateUserId===userId){
          state[stateKey]=state[stateKey].filter(saved=>saved.id!==id);
          if($("archiveGrid"))renderItems();
        }
        toast("Removed from My Archive");
      }catch(error){
        button.disabled=false;
        toast("Could not delete this saved item: "+error.message);
      }
    }));
  }
}

const renderers={home:renderHome,discover:renderDiscover,profile:renderProfile,learn:renderLearn,connections:renderConnections,"family-trees":renderFamilyTrees,journal:renderJournal,create:renderCreate,spaces:renderSpaces,growth:renderGrowth,archive:renderArchive,assessment:renderAssessment,quiz:renderQuiz,archetype:renderArchetypeResult,"color-analysis":renderColorAnalysisPage,"room-analysis":renderRoomAnalysisPage};

$("profileBtn").addEventListener("click",()=>location.hash="profile");
$("moreBtn").addEventListener("click",()=>{$("moreDialog").showModal();});
document.querySelectorAll(".more-grid a").forEach(link=>link.addEventListener("click",()=>$("moreDialog").close()));
$("brandHome").addEventListener("click",()=>location.hash="home");$("mobileBrand").addEventListener("click",()=>location.hash="home");
$("collapseBtn").addEventListener("click",()=>{$("sidebar").classList.toggle("collapsed");$("mainContent").classList.toggle("sidebar-collapsed");});

async function restoreAuthenticatedApp(user) {
  if(activeStateUserId!==user.uid){
    resetUserSessionState();
    activeStateUserId=user.uid;
  }
  currentUser=user;
  $("publicLanding").hidden=true;$("authView").hidden=true;$("appView").hidden=true;
  $("loadingScreen").hidden=false;
  $("loadingMessage").textContent="Restoring your space...";
  $("loadingError").hidden=true;
  $("retryRestoreBtn").hidden=true;
  try {
    await loadState(user.uid);
  } catch (error) {
    if(auth.currentUser?.uid!==user.uid)return;
    $("loadingMessage").textContent="Your saved space could not be restored.";
    $("loadingError").textContent=error.message;
    $("loadingError").hidden=false;
    $("retryRestoreBtn").hidden=false;
    return;
  }
  if(auth.currentUser?.uid!==user.uid)return;
  const hasCompletedAssessment = state.profile.onboardingComplete === true
    || (Array.isArray(state.profile.archetypeTopThree) && state.profile.archetypeTopThree.length > 0);
  $("loadingScreen").hidden=true;$("appView").hidden=false;
  if(!hasCompletedAssessment&&(!location.hash||location.hash==="#home"))location.hash="assessment";
  navigate();
}

$("retryRestoreBtn").addEventListener("click",()=>{
  if(auth.currentUser)restoreAuthenticatedApp(auth.currentUser);
});

onAuthStateChanged(auth,async(user)=>{
  currentUser=user;
  if(!user){
    activeStateUserId=null;
    resetUserSessionState();
    $("loadingScreen").hidden=true;
    $("appView").hidden=true;
    const showLanding=isPublicLandingPath();
    $("publicLanding").hidden=!showLanding;
    $("authView").hidden=showLanding;
    if(!showLanding){
      authMode(isLoginPath()&&incomingParams.get("mode")==="signup"?"signup":"login");
      const notice=$("authPersistenceNotice");
      if(notice){
        notice.textContent=authPersistenceNotice;
        notice.hidden=!authPersistenceNotice;
      }
    }
    return;
  }
  await restoreAuthenticatedApp(user);
});
