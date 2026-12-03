export const familyRoleGroups = [
  {
    label: "Older generation",
    roles: ["Great-grandfather", "Great-grandmother", "Grandfather", "Grandmother"]
  },
  {
    label: "Parent generation",
    roles: ["Father", "Mother", "Uncle", "Aunt"]
  },
  {
    label: "Same generation",
    roles: ["Brother", "Sister", "Cousin", "Spouse"]
  },
  {
    label: "Younger generation",
    roles: ["Son", "Daughter", "Nephew", "Niece", "Grandson", "Granddaughter"]
  },
  { label: "Custom", roles: ["Other / Custom Role"] }
];

const roleGenerations = new Map([
  ["Great-grandfather", 0], ["Great-grandmother", 0],
  ["Grandfather", 1], ["Grandmother", 1],
  ["Father", 2], ["Mother", 2], ["Uncle", 2], ["Aunt", 2],
  ["Brother", 3], ["Sister", 3], ["Cousin", 3], ["Spouse", 3],
  ["Son", 4], ["Daughter", 4], ["Nephew", 4], ["Niece", 4],
  ["Grandson", 5], ["Granddaughter", 5]
]);

export function familyGenerationForRole(role) {
  return roleGenerations.get(role) ?? 3;
}

export function familyRelationshipForRole(role) {
  if (["Great-grandfather", "Great-grandmother", "Grandfather", "Grandmother"].includes(role)) return "grandparent";
  if (["Father", "Mother"].includes(role)) return "parent";
  if (["Brother", "Sister"].includes(role)) return "sibling";
  if (role === "Cousin") return "cousin";
  if (role === "Spouse") return "spouse";
  if (["Son", "Daughter"].includes(role)) return "child";
  if (["Grandson", "Granddaughter"].includes(role)) return "grandchild";
  return "relative";
}

export function familyEquationPlacement(relation) {
  const placements = new Map([
    ["Mother", { leftGeneration: 2, rightGeneration: 3, linkedMember: "right", relationshipType: "child" }],
    ["Father", { leftGeneration: 2, rightGeneration: 3, linkedMember: "right", relationshipType: "child" }],
    ["Daughter", { leftGeneration: 4, rightGeneration: 3, linkedMember: "left", relationshipType: "child" }],
    ["Son", { leftGeneration: 4, rightGeneration: 3, linkedMember: "left", relationshipType: "child" }],
    ["Brother", { leftGeneration: 3, rightGeneration: 3, linkedMember: "left", relationshipType: "sibling" }],
    ["Sister", { leftGeneration: 3, rightGeneration: 3, linkedMember: "left", relationshipType: "sibling" }]
  ]);
  const placement = placements.get(relation);
  return placement ? { ...placement, leftRole: relation } : null;
}

export function buildFamilyTreeLayout(members, options = {}) {
  const cardWidth = options.cardWidth || 188;
  const columnGap = options.columnGap || 42;
  const rowHeight = options.rowHeight || 218;
  const padding = options.padding || 44;
  const maxColumns = options.maxColumns || 8;
  const generations = new Map();
  const memberIds = new Set(members.map(member => member.uid));

  for (const member of members) {
    const generation = Math.max(0, Math.min(7, Number(member.generation) || 0));
    if (!generations.has(generation)) generations.set(generation, []);
    generations.get(generation).push(member);
  }

  const orderedGenerations = [...generations.keys()].sort((left, right) => left - right);
  const widestGeneration = Math.min(maxColumns, Math.max(1, ...[...generations.values()].map(group => group.length)));
  const width = Math.max(680, padding * 2 + widestGeneration * cardWidth + (widestGeneration - 1) * columnGap);
  const positions = new Map();
  let rowOffset = 0;

  for (const generation of orderedGenerations) {
    const group = generations.get(generation);
    group.sort((left, right) =>
      (left.role || "").localeCompare(right.role || "")
      || (left.uid || "").localeCompare(right.uid || ""));
    const rowCount = Math.ceil(group.length / maxColumns);
    for (let row = 0; row < rowCount; row++) {
      const rowMembers = group.slice(row * maxColumns, (row + 1) * maxColumns);
      const groupWidth = rowMembers.length * cardWidth + Math.max(0, rowMembers.length - 1) * columnGap;
      const startX = (width - groupWidth) / 2;
      rowMembers.forEach((member, index) => {
        positions.set(member.uid, {
          x: startX + index * (cardWidth + columnGap),
          y: padding + (rowOffset + row) * rowHeight,
          width: cardWidth,
          height: 142,
          generation
        });
      });
    }
    rowOffset += rowCount;
  }
  const height = padding * 2 + Math.max(1, rowOffset) * rowHeight;

  const centerX = width / 2;
  const edges = [];
  for (const member of members) {
    const child = positions.get(member.uid);
    if (!child) continue;
    const parent = positions.get(member.relatedTo);
    let startX = centerX;
    let startY = padding + 14;
    let endX = child.x + child.width / 2;
    let endY = child.y;
    if (parent && parent.generation < child.generation) {
      startX = parent.x + parent.width / 2;
      startY = parent.y + parent.height;
    } else if (parent && parent.generation > child.generation) {
      startX = child.x + child.width / 2;
      startY = child.y + child.height;
      endX = parent.x + parent.width / 2;
      endY = parent.y;
    } else if (parent) {
      if (parent.y === child.y) {
        startX = parent.x + parent.width / 2;
        startY = parent.y + parent.height / 2;
        endX = child.x + child.width / 2;
        endY = child.y + child.height / 2;
      } else {
        startX = parent.x + parent.width / 2;
        startY = parent.y + parent.height;
        endX = child.x + child.width / 2;
        endY = child.y;
      }
    }
    edges.push({
      from: member.relatedTo && memberIds.has(member.relatedTo) ? member.relatedTo : null,
      to: member.uid,
      relationshipType: member.relationshipType || "relative",
      path: `M ${startX} ${startY} C ${startX} ${(startY + endY) / 2}, ${endX} ${(startY + endY) / 2}, ${endX} ${endY}`
    });
  }

  return { width, height, positions, edges };
}
