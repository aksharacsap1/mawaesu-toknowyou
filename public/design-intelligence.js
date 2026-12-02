const architecturalIdentities = [
  ["Silent Ache","The Quiet Sanctuary","Let a compact, low-contrast palette and carefully protected pause-space organize the room.","fog-toned limewash, pale ash, wool, honed stone","Recessed reading alcove","A shallow niche turns unused wall depth into a defined place for a book and a quiet pause.","A freestanding shelf beside a comfortable chair creates a similar small retreat without construction.","Keep a clear visual field and let one tactile detail carry the accent."],
  ["Wounded Dreamer","The Fragmented Reverie","Layer translucent surfaces and incomplete forms so the room can shift between openness and enclosure.","smoked glass, washed plum, translucent fabric, aged timber","Layered translucent screen","A movable screen filters views and daylight while keeping the room visually connected.","A tension rod with a light curtain offers a removable, low-cost layer.","Pair dusk-inspired colour with a restrained, practical base."],
  ["Fragile Survivor","The Protective Cocoon","Make storage, privacy, and adjustable boundaries visible without obstructing access or exits.","soft blue-grey paint, felt, cork, rounded timber","Enclosed modular storage","Closed, reachable storage reduces visual clutter while keeping everyday objects findable.","Lidded second-hand boxes or a curtain over an open shelf are inexpensive alternatives.","Use familiar finishes only when the user finds them comfortable."],
  ["Quiet Keeper","The Memory House","Give selected personal objects a deliberate place within a calm, functional room.","rainstone plaster, oak, linen, ceramic","Personal memory display","A small, editable display gives chosen keepsakes context without turning the whole room into an exhibit.","A picture ledge or one framed photograph works in a rental or small room.","Use selective display and preserve a private place to sit or write."],
  ["Searching Soul","The Exploratory Studio","Keep the plan legible but make zones and work surfaces easy to rearrange as interests change.","map-inspired paper, birch ply, pegboard, matte metal","Movable partition","A lightweight partition separates activities without committing to a permanent floor plan.","A bookcase on locking casters or a folding screen creates a reversible divider.","Use flexible surfaces and clearly zoned task lighting."],
  ["Restless Heart","The Kinetic Interior","Use a stable base with movable pieces that support more than one everyday arrangement.","warm neutral paint, rubberwood, woven textiles, durable cork","Reconfigurable furniture system","Lightweight modules let seating and work areas change without redesigning the room.","Stacking stools and a movable side table provide a low-cost modular kit.","Reserve a clear circulation area and keep vivid accents easy to change."],
  ["Hidden Flame","The Subtle Dramatic","Concentrate visual intensity in one controlled focal point against durable, quiet surroundings.","charcoal, ember-toned ceramic, dark-stained wood, brushed steel","Directional sculptural lamp","A precisely aimed lamp gives one surface or task visual emphasis without saturating the whole room.","A second-hand adjustable desk lamp and a replaceable shade can create a focused accent.","Separate focused task light from softer general illumination."],
  ["Gentle Healer","The Biophilic Retreat","Use maintainable natural references and comfortable care zones only where they fit the user's routine.","sage paint, cork, washable linen, glazed clay","Integrated indoor planter","A defined planter edge can connect a window or shelf to greenery where light, access, and care allow.","A small removable pot or botanical print avoids construction and ongoing maintenance.","Offer plant-free alternatives and do not assume everyone wants greenery."],
  ["Resilient Wanderer","The Adaptive Nomad","Prioritize durable, repairable components that can move, change purpose, and work in different homes.","stone-like finishes, reclaimed wood, canvas, repairable hardware","Multifunctional furniture","A storage bench or convertible table supports more than one use while reducing the number of pieces.","A sturdy second-hand table with stackable crates is adaptable and affordable.","Choose stable surfaces and keep frequently used storage within reach."],
  ["Shattered Light","The Prismatic Sanctuary","Place a single reflective or translucent feature where changing light can be observed and controlled.","soft blush, satin glass, pale plaster, brushed aluminium","Faceted reflective installation","A small faceted surface redirects light as a visual detail; placement should avoid glare and distraction.","A removable mirror tile or reflective paper panel offers a smaller, reversible experiment.","Test reflective accents in daylight before expanding them."],
  ["Quiet Fighter","The Sunrise Atelier","Pair a calm base with a clear work zone and visible, user-chosen markers of progress.","amber accents, oak, charcoal, pinboard fabric","Personalized progress display","A private board can hold a few chosen notes or sketches without turning the room into a demand.","A notebook stand or paper pinned inside a cupboard keeps the display private and inexpensive.","Keep task light adjustable and make room for rest as well as work."],
  ["Gentle Dreamer","The Cloudscape Interior","Use soft-edged forms and a comfortable corner while retaining surfaces that are simple to clean and adapt.","sky-toned paint, curved plywood, cotton, paper","Curved suspended shelving","A lightweight curved shelf creates a distinct silhouette for books or objects when safely mounted.","A curved tabletop organizer or second-hand rounded shelf delivers the shape without ceiling work.","Use gentle forms as an aesthetic choice, not a presumed sensory need."],
  ["Radiant Spirit","The Luminous Commons","Make one flexible shared surface the room's social anchor, balanced with places to step away.","joyful accent paint, washable upholstery, timber, coloured glass","Open communal table","A shared table supports making, meals, or conversation and can be cleared for other uses.","A compact second-hand dining table can serve as a multipurpose surface.","Keep a quieter alternative available and leave paths clear around seating."],
  ["Brave Heart","The Monumental Hearth","Give a practical central piece visual presence while keeping movement routes and use requirements in charge.","warm stone tones, solid timber, wool, matte ceramic","Sculptural central furniture","A distinctive chair or table can orient the room around a chosen activity without becoming an obstacle.","A simple chair with a chosen cushion or side table creates an affordable focal point.","Use scale appropriate to the room and avoid blocking mobility routes."],
  ["Inner Flame","The Creative Observatory","Treat the workstation as a flexible instrument for making, with light and storage tuned to actual tasks.","deep plum, task-ready metal, timber, pinboard","Dedicated creative workstation","A worktop with reachable tools makes a chosen creative practice easier to set up and put away.","A clear desk, clip-on lamp, and portable supply box form a practical starter station.","Keep the work zone adjustable and separate from any needed rest area."],
  ["Guiding Light","The Clarity Pavilion","Use readable organization and layered light to support study, conversation, or focused everyday tasks.","warm parchment, teal accents, matte wood, opal glass","Architectural task-lighting feature","A wall-mounted adjustable light frees surface space and directs illumination to a chosen task.","A movable task lamp provides the same flexibility without installation.","Balance the task beam with ambient light and control reflections."],
  ["Boundless Dreamer","The Infinite Atelier","Build a flexible base for changing projects and use expansive motifs as optional, replaceable details.","blue-violet accents, modular plywood, textile, translucent acrylic","Modular sculptural installation","A small assembly of movable shapes can change as a project evolves without requiring a themed room.","Paper forms, reusable clips, or modular second-hand shelving allow experimentation.","Let projects determine the layout; keep the visual theme optional."],
  ["Brave Creator","The Maker's Architecture","Put a robust making surface and accessible supply storage at the center of a room that can return to other uses.","coral accents, sealed worktop, pegboard, durable fabric","Integrated maker's workbench","A defined workbench protects the rest of the room and keeps frequently used tools visible and reachable.","A used table with a portable cutting mat and labeled bins is a low-cost alternative.","Plan ventilation, safe storage, sound, and shared-room constraints for the actual activity."],
  ["Compassionate Flame","The Communal Hearth","Arrange flexible conversation seating around a shared activity while preserving an equally legitimate place for solitude.","terracotta accents, washable textiles, timber, woven surfaces","Flexible conversation seating","Lightweight seats can face each other for conversation or turn outward for independent use.","Floor cushions or movable dining chairs offer inexpensive, reversible arrangements.","Choose easy-care materials and do not assume that hospitality is always the user's priority."],
  ["Luminous Soul","The Celestial Pavilion","Use a clear, adaptable framework with a translucent detail only if it suits the user's beliefs and taste.","pearl paint, opal acrylic, light timber, matte metal","Translucent light-diffusing installation","A diffuser softens a lamp's visible source while retaining useful illumination when correctly fitted.","A compatible off-the-shelf shade or translucent paper screen can test the look affordably.","Keep a clear route and offer opaque, non-reflective alternatives."]
].map(([name,concept,philosophy,materials,object,reason,alternative,language])=>({
  name,concept,philosophy,materials:materials.split(", "),object,reason,alternative,language
}));

const colourStories = {
  "Silent Ache": {
    title:"A Small Place for Quiet",
    description:"Fog, ash, and softened light make a restrained visual field; one personally chosen keepsake or living colour can give the room its point of focus.",
    strategy:"Let one muted core colour carry the largest surface. Keep brighter supporting colours portable—in a book cover, textile, or small frame—so the balance can change without repainting.",
    textures:["honed stone","washed linen","fine-grain ash"]
  },
  "Wounded Dreamer": {
    title:"Fragments of a Reverie",
    description:"Twilight plum and layered blue suggest an unfinished collage: related tones drift together, while a warm accent marks one imaginative detail.",
    strategy:"Use dusk tones in small, layered surfaces rather than committing to a single all-over theme. A removable screen or artwork can hold the stronger accent.",
    textures:["translucent cloth","smoked glass","weathered timber"]
  },
  "Fragile Survivor": {
    title:"A Room with Edges You Choose",
    description:"Soft blue-grey, quiet neutrals, and familiar material notes form a flexible backdrop that can be adjusted as the room's use changes.",
    strategy:"Start with a changeable neutral base. Choose contrast and texture in samples first, keeping storage and pathways practical.",
    textures:["soft felt","matte ceramic","rounded timber"]
  },
  "Quiet Keeper": {
    title:"Collected, Not Crowded",
    description:"Rainstone grey and warm oak leave room for a few objects with personal histories, without requiring the whole room to become a display.",
    strategy:"Keep larger surfaces understated if you prefer, and use small frames or a ledge to connect a palette accent to your own memories.",
    textures:["rain-washed plaster","oak grain","woven linen"]
  },
  "Searching Soul": {
    title:"A Map Still Being Drawn",
    description:"Map blues, paper neutrals, and changeable marks turn the palette into a working surface for interests that may shift over time.",
    strategy:"Use colour to mark flexible zones or movable boards; keep the floor and main furniture easy to rearrange.",
    textures:["map paper","birch ply","matte metal"]
  },
  "Restless Heart": {
    title:"Motion with a Grounding Line",
    description:"Warm accents and cooler counterpoints meet on a durable base, creating visible variation without fixing the room into one arrangement.",
    strategy:"Reserve bright accents for movable pieces. Repeat one neutral across larger surfaces so reconfigured furniture still feels related.",
    textures:["cork","woven bands","rubberwood"]
  },
  "Hidden Flame": {
    title:"A Focused Ember",
    description:"Deep charcoal and ember tones gather intensity in a deliberate focal point, with quieter colours preserving room for other activities.",
    strategy:"Concentrate saturated colour in a lamp, ceramic object, or small wall area. Check task-light contrast on the actual surface before settling the placement.",
    textures:["brushed steel","ember glaze","dark-stained wood"]
  },
  "Gentle Healer": {
    title:"A Garden in the Details",
    description:"Sage, softened blue, and clay-like warmth borrow shapes from natural materials without assuming that plants or any particular colour suit everyone.",
    strategy:"Use botanical colour as an optional accent in washable textiles or prints; choose real plants only when care, access, and light make sense.",
    textures:["cork","glazed clay","washable cotton"]
  },
  "Resilient Wanderer": {
    title:"Materials That Can Travel",
    description:"Stone, trail, and canvas tones form a repair-friendly palette whose small components can move between rooms and homes.",
    strategy:"Use durable neutrals on high-use surfaces and carry the brighter palette in replaceable objects that can be taken along.",
    textures:["reclaimed wood","canvas","mineral matte"]
  },
  "Shattered Light": {
    title:"Light in Several Pieces",
    description:"Blush, cool glass, and pale stone separate into gentle facets; one reflective detail can be tested where it will not create distracting glare.",
    strategy:"Try reflective colour through a small movable object first. Balance it with matte surfaces and observe it at different times of day.",
    textures:["satin glass","soft plaster","brushed aluminium"]
  },
  "Quiet Fighter": {
    title:"Sunrise, Kept in Reserve",
    description:"The existing Sunrise Discipline palette keeps amber and oak close to charcoal and navy, giving a purposeful accent a steady visual frame.",
    strategy:"Keep the sunrise colour in a notebook, small board, or work-zone detail; let rest areas use a quieter supporting colour.",
    textures:["oak","pinboard cloth","matte charcoal"]
  },
  "Gentle Dreamer": {
    title:"Cloud Forms and Open Paper",
    description:"Sky pastels and warm paper tones form a loose, light composition with room for an image, a book, or a changing creative project.",
    strategy:"Use the lighter colours on replaceable paper, bedding, or art. Retain a practical neutral for surfaces that need frequent cleaning.",
    textures:["cotton","curved plywood","paper"]
  },
  "Radiant Spirit": {
    title:"Colour Around a Shared Table",
    description:"Joyful accents gather around an open central surface, while a quieter tone can preserve an alternative place to pause.",
    strategy:"Use expressive colours in washable pieces around a multipurpose table, and keep a calm option nearby for changing preferences.",
    textures:["washable weave","coloured glass","timber"]
  },
  "Brave Heart": {
    title:"A Hearth with Room to Move",
    description:"Warm stone and grounded wood give a central feature presence; the palette stays balanced by protecting clear routes through the room.",
    strategy:"Put the strongest colour on one appropriately scaled object, not at the expense of circulation or functional surfaces.",
    textures:["wool","matte ceramic","solid timber"]
  },
  "Inner Flame": {
    title:"An Observatory for Making",
    description:"Deep plum and creative accents gather near an adaptable workstation, with the remaining colours available for projects rather than permanent decoration.",
    strategy:"Keep task surfaces legible and put brighter colour on movable supplies, artwork, or a replaceable worktop mat.",
    textures:["pinboard","sealed worktop","task-ready metal"]
  },
  "Guiding Light": {
    title:"Parchment, Glass, and Clear Sightlines",
    description:"Warm parchment and teal accents create a readable setting for books, conversation, or focused work, with opal surfaces diffusing the palette.",
    strategy:"Use the lighter tones near reading areas and reserve deeper colours for small accents that remain easy to see.",
    textures:["opal glass","matte wood","book paper"]
  },
  "Boundless Dreamer": {
    title:"A Field for Ideas in Progress",
    description:"Blue-violet and bright highlights become movable marks across a modular base, allowing each project to redraw the room's visual map.",
    strategy:"Let the artwork or current project hold the boldest colours. Keep storage and the base palette flexible as interests change.",
    textures:["translucent acrylic","modular ply","reusable paper"]
  },
  "Brave Creator": {
    title:"A Workbench of Visible Colour",
    description:"Coral and durable neutrals meet at a protected making surface, where pigments, tools, or finished pieces can become the changeable layer.",
    strategy:"Protect a robust work surface and move intense colour onto portable tools, bins, or finished work; plan storage and ventilation around the real activity.",
    textures:["sealed worktop","pegboard","durable canvas"]
  },
  "Compassionate Flame": {
    title:"A Palette for More Than One Seat",
    description:"Terracotta and soft textile colours frame a flexible gathering place, with room for the furniture to turn outward when solitude is preferred.",
    strategy:"Repeat one warm accent in movable cushions or small objects. Keep larger furnishings easy to clean and rearrange.",
    textures:["woven surfaces","washable upholstery","timber"]
  },
  "Luminous Soul": {
    title:"Light Through a Chosen Lens",
    description:"Pearl, sky, and soft green can form a clear framework; reflective or translucent details remain optional and guided by the user's own beliefs and taste.",
    strategy:"Use light colours to connect surfaces only where they are comfortable to maintain; test a replaceable diffuser and keep an opaque alternative.",
    textures:["opal acrylic","light timber","matte metal"]
  }
};

export function getColourStory(archetypeName) {
  const name=normalizedName(archetypeName);
  if(!name)return null;
  const key=name.replace(/^The\s+/,"");
  const story=colourStories[key];
  return story?{...story,textures:[...story.textures]}:null;
}

const timeOfDayAdjustments = {
  Dawn:{hue:8,saturation:0.92,lightness:1.04},
  Noon:{hue:0,saturation:0.82,lightness:1.12},
  "Golden hour":{hue:-8,saturation:1.12,lightness:1.02},
  Dusk:{hue:-18,saturation:0.9,lightness:0.88},
  Midnight:{hue:12,saturation:0.74,lightness:0.62}
};

function normalizedName(name="") {
  const text=String(name);
  const marker=text.indexOf("The ");
  return marker<0?text:text.slice(marker);
}

export function getArchitecturalIdentity(archetypeName) {
  const name=normalizedName(archetypeName);
  return architecturalIdentities.find(profile=>name===`The ${profile.name}`)||null;
}

export function getArchitecturalIdentities() {
  return architecturalIdentities.map(profile=>({...profile}));
}

export function parseHexColor(hex) {
  if(typeof hex!=="string"||!/^#[\da-f]{6}$/i.test(hex))return null;
  return [1,3,5].map(index=>parseInt(hex.slice(index,index+2),16)/255);
}

export function rgbToHsl([red,green,blue]) {
  const max=Math.max(red,green,blue),min=Math.min(red,green,blue),delta=max-min;
  const lightness=(max+min)/2;
  let hue=0,saturation=0;
  if(delta){
    saturation=delta/(1-Math.abs(2*lightness-1));
    if(max===red)hue=60*(((green-blue)/delta)%6);
    else if(max===green)hue=60*((blue-red)/delta+2);
    else hue=60*((red-green)/delta+4);
    if(hue<0)hue+=360;
  }
  return {hue,saturation,lightness};
}

export function hslToHex({hue,saturation,lightness}) {
  const h=((hue%360)+360)%360/60;
  const chroma=(1-Math.abs(2*lightness-1))*saturation;
  const secondary=chroma*(1-Math.abs(h%2-1));
  const offset=lightness-chroma/2;
  const sectors=[[chroma,secondary,0],[secondary,chroma,0],[0,chroma,secondary],[0,secondary,chroma],[secondary,0,chroma],[chroma,0,secondary]];
  const rgb=sectors[Math.floor(h)%6].map(channel=>Math.round((channel+offset)*255));
  return `#${rgb.map(channel=>channel.toString(16).padStart(2,"0")).join("")}`;
}

export function colorLuminance(hex) {
  const rgb=parseHexColor(hex);
  if(!rgb)return null;
  const linear=rgb.map(channel=>channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4);
  return .2126*linear[0]+.7152*linear[1]+.0722*linear[2];
}

export function colorContrast(hexA,hexB) {
  const first=colorLuminance(hexA),second=colorLuminance(hexB);
  if(first===null||second===null)return null;
  return (Math.max(first,second)+.05)/(Math.min(first,second)+.05);
}

function colorFamily(hue,saturation) {
  if(saturation<.12)return "neutral";
  if(hue<18||hue>=345)return "red";
  if(hue<42)return "orange";
  if(hue<68)return "yellow";
  if(hue<155)return "green";
  if(hue<195)return "teal";
  if(hue<250)return "blue";
  if(hue<290)return "violet";
  return "pink";
}

function hueDistance(first,second) {
  const difference=Math.abs(first-second);
  return Math.min(difference,360-difference);
}

export function describeColorRelationships(hex,colors) {
  const parsed=parseHexColor(hex);
  if(!parsed||!Array.isArray(colors)||colors.some(color=>!parseHexColor(color))){
    throw new TypeError("Colour relationships require valid six-digit HEX colours.");
  }
  const hue=rgbToHsl(parsed).hue;
  const related=colors.filter(color=>color.toUpperCase()!==hex.toUpperCase()).map(color=>{
    const otherHue=rgbToHsl(parseHexColor(color)).hue;
    const distance=hueDistance(hue,otherHue);
    return {hex:color.toUpperCase(),hue:otherHue,distance};
  });
  return {
    complementary:related.filter(color=>Math.abs(color.distance-180)<=24),
    analogous:related.filter(color=>color.distance<=36),
    triadic:related.filter(color=>Math.abs(color.distance-120)<=24)
  };
}

export function analyzePalette(colors) {
  if(!Array.isArray(colors)||colors.length===0||colors.some(color=>!parseHexColor(color))){
    throw new TypeError("Palette analysis requires valid six-digit HEX colours.");
  }
  const values=colors.map(hex=>({hex:hex.toUpperCase(),...rgbToHsl(parseHexColor(hex))}));
  const families={};
  values.forEach(color=>{const family=colorFamily(color.hue,color.saturation);families[family]=(families[family]||0)+1;});
  const average=key=>values.reduce((sum,color)=>sum+color[key],0)/values.length;
  const sortedHues=values.filter(color=>color.saturation>=.12).map(color=>color.hue).sort((a,b)=>a-b);
  let largestHueGap=0;
  if(sortedHues.length>1){
    for(let index=0;index<sortedHues.length;index++){
      const current=sortedHues[index],next=sortedHues[(index+1)%sortedHues.length]+(index===sortedHues.length-1?360:0);
      largestHueGap=Math.max(largestHueGap,next-current);
    }
  }
  const warm=values.filter(color=>color.saturation>=.12&&(color.hue<70||color.hue>=290)).length;
  const cool=values.filter(color=>color.saturation>=.12&&color.hue>=155&&color.hue<290).length;
  const neutral=values.filter(color=>colorFamily(color.hue,color.saturation)==="neutral").length;
  const contrasts=[];
  const harmony={analogousPairs:0,complementaryPairs:0,triadicTriples:0};
  for(let first=0;first<colors.length;first++){
    for(let second=first+1;second<colors.length;second++){
      contrasts.push(colorContrast(colors[first],colors[second]));
      if(values[first].saturation<.12||values[second].saturation<.12)continue;
      const distance=hueDistance(values[first].hue,values[second].hue);
      if(distance<=36)harmony.analogousPairs++;
      if(Math.abs(distance-180)<=24)harmony.complementaryPairs++;
    }
  }
  const chromatic=values.filter(color=>color.saturation>=.12);
  for(let first=0;first<chromatic.length;first++){
    for(let second=first+1;second<chromatic.length;second++){
      for(let third=second+1;third<chromatic.length;third++){
        const hues=[chromatic[first].hue,chromatic[second].hue,chromatic[third].hue].sort((a,b)=>a-b);
        const gaps=[hues[1]-hues[0],hues[2]-hues[1],360-hues[2]+hues[0]];
        if(gaps.every(gap=>gap>=96&&gap<=144))harmony.triadicTriples++;
      }
    }
  }
  return {
    colors:values.map(color=>({...color,family:colorFamily(color.hue,color.saturation)})),
    families,averageLightness:average("lightness"),averageSaturation:average("saturation"),
    warm,cool,neutral,other:values.length-warm-cool-neutral,
    hueSpread:sortedHues.length>1?360-largestHueGap:0,
    harmony,
    contrastRange:contrasts.length?{min:Math.min(...contrasts),max:Math.max(...contrasts)}:{min:1,max:1}
  };
}

export function createTimeOfDayPalette(colors,timeOfDay) {
  const adjustment=timeOfDayAdjustments[timeOfDay];
  if(!adjustment)throw new RangeError("Choose a supported time of day.");
  return colors.map(hex=>{
    const rgb=parseHexColor(hex);
    if(!rgb)throw new TypeError("Palette variations require valid six-digit HEX colours.");
    const hsl=rgbToHsl(rgb);
    return hslToHex({
      hue:hsl.hue+adjustment.hue,
      saturation:Math.max(0,Math.min(1,hsl.saturation*adjustment.saturation)),
      lightness:Math.max(.06,Math.min(.94,hsl.lightness*adjustment.lightness))
    });
  });
}

export function analyzeSpatialHarmony(elements,context={}) {
  const names=["Walls","Flooring","Furniture","Lighting"];
  if(names.some(name=>!elements[name]||!parseHexColor(elements[name].color))){
    throw new TypeError("Spatial Harmony needs a valid HEX colour for each room element.");
  }
  const pairs=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
  const triples=[[0,1,2],[0,1,3],[0,2,3],[1,2,3]];
  const colors=names.map(name=>elements[name].color);
  const describe=(indices,kind)=>{
    const selected=indices.map(index=>names[index]);
    const hsls=indices.map(index=>rgbToHsl(parseHexColor(colors[index])));
    const saturated=hsls.filter(color=>color.saturation>=.12);
    let hueDistance=0;
    for(let first=0;first<saturated.length;first++){
      for(let second=first+1;second<saturated.length;second++){
        const difference=Math.abs(saturated[first].hue-saturated[second].hue);
        hueDistance+=Math.min(difference,360-difference);
      }
    }
    const huePairs=saturated.length*(saturated.length-1)/2;
    const averageHueDistance=huePairs?hueDistance/huePairs:0;
    const materialNames=indices.map(index=>elements[names[index]].material);
    const contrastValues=[];
    for(let first=0;first<indices.length;first++){
      for(let second=first+1;second<indices.length;second++){
        contrastValues.push(colorContrast(colors[indices[first]],colors[indices[second]]));
      }
    }
    const meanContrast=contrastValues.reduce((sum,value)=>sum+value,0)/(contrastValues.length||1);
    const sharedMaterialFamily=materialNames.some(material=>
      materialNames.some(other=>material&&material===other)
    );
    const relation=averageHueDistance<35?"related hues":averageHueDistance<95?"balanced hue variation":"expressive hue contrast";
    const materials=sharedMaterialFamily?"repeated material families can visually connect the elements":"distinct material choices create a clearer change between elements";
    const contrast=meanContrast>=4.5?"strong light-dark separation":meanContrast>=2?"moderate light-dark separation":"subtle light-dark separation";
    return {
      title:selected.join(" + "),kind,relation,materials,contrast,
      summary:`${relation}; ${materials}; ${contrast}.`
    };
  };
  const relationships=[
    ...pairs.map(indices=>describe(indices,"pair")),
    ...triples.map(indices=>describe(indices,"trio")),
    describe([0,1,2,3],"whole room")
  ];
  const hueVariance=relationships.filter(item=>item.kind==="pair").map(item=>
    item.relation==="related hues"?1:item.relation==="balanced hue variation"?.72:.48
  );
  const coherence=Math.round(hueVariance.reduce((sum,value)=>sum+value,0)/hueVariance.length*100);
  const materials=names.map(name=>elements[name].material).filter(Boolean);
  const materialCounts=materials.reduce((counts,material)=>{
    counts[material]=(counts[material]||0)+1;
    return counts;
  },{});
  const repeatedMaterials=Object.entries(materialCounts).filter(([,count])=>count>1).map(([material])=>material);
  const lightingContrast=colorContrast(elements.Walls.color,elements.Lighting.color);
  const reflectiveMaterials=materials.filter(material=>/glass|metal/i.test(material));
  const dimensions=[
    {
      label:"Visual consistency",
      summary:coherence>=80?"Selected hues are mostly related.":coherence>=60?"The palette mixes related and contrasting hues.":"The palette uses pronounced hue contrasts."
    },
    {
      label:"Material compatibility",
      summary:repeatedMaterials.length
        ?`You selected repeated material families (${repeatedMaterials.join(", ")}); check their finishes together.`
        :"You selected varied material families; compare sample texture, sheen, and maintenance in context."
    },
    {
      label:"Colour compatibility",
      summary:`The descriptive hue-relationship index is ${coherence}/100; it is calculated from the four selected HEX colours.`
    },
    {
      label:"Lighting compatibility",
      summary:`The lighting colour has ${lightingContrast.toFixed(2)}:1 contrast against the wall colour. This compares palette colours, not measured illumination.`
    },
    {
      label:"Functional conflicts",
      summary:context.lowGlare&&reflectiveMaterials.length
        ?`Reduced glare is selected and ${reflectiveMaterials.join(", ")} may reflect light; test their placement and finish in the room.`
        :"Check reflections, task visibility, door swings, storage reach, and furniture clearances against actual use."
    },
    {
      label:"Accessibility",
      summary:context.clearPath
        ?"You marked a clear movement route as a priority; verify its width, turns, thresholds, and reach for the people using the room."
        :"Review routes, transfers, reach, seating support, and controls for the room's actual access needs."
    },
    {
      label:"Maintenance",
      summary:context.easyCare
        ?"Easy-care finishes are a priority; confirm cleaning, repair, climate, and replacement requirements with product details."
        :"Compare cleaning, repair, climate suitability, and replacement needs before choosing materials."
    },
    {
      label:"Overall design coherence",
      summary:`The ${coherence}/100 index summarizes hue relationships only; it is not a quality, accessibility, or safety score.`
    }
  ];
  return {relationships,coherence,dimensions};
}

export const availableTimeOfDayPalettes=Object.keys(timeOfDayAdjustments);
