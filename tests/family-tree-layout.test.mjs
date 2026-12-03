import test from "node:test";
import assert from "node:assert/strict";
import {
  buildFamilyTreeLayout,
  familyGenerationForRole,
  familyRelationshipForRole,
  familyRoleGroups
} from "../public/family-tree-layout.mjs";

test("family role groups cover suggested roles and their generations", () => {
  const roles = familyRoleGroups.flatMap(group => group.roles);
  assert.equal(new Set(roles).size, roles.length);
  assert.equal(familyGenerationForRole("Grandmother"), 1);
  assert.equal(familyGenerationForRole("Mother"), 2);
  assert.equal(familyGenerationForRole("Cousin"), 3);
  assert.equal(familyGenerationForRole("Daughter"), 4);
  assert.equal(familyGenerationForRole("Other / Custom Role"), 3);
  assert.equal(familyRelationshipForRole("Mother"), "parent");
  assert.equal(familyRelationshipForRole("Brother"), "sibling");
  assert.equal(familyRelationshipForRole("Spouse"), "spouse");
});

test("tree layout places generations on separate rows and connects relatives", () => {
  const members = [
    { uid: "parent", role: "Mother", generation: 2 },
    { uid: "child", role: "Daughter", generation: 3, relatedTo: "parent", relationshipType: "child" },
    { uid: "sibling", role: "Son", generation: 3, relatedTo: "parent" }
  ];
  const layout = buildFamilyTreeLayout(members);

  assert.ok(layout.width >= 680);
  assert.equal(layout.positions.get("parent").y, 44);
  assert.equal(layout.positions.get("child").y, layout.positions.get("sibling").y);
  assert.ok(layout.positions.get("child").y > layout.positions.get("parent").y);
  assert.ok(layout.edges.some(edge => edge.from === "parent" && edge.to === "child"));
  assert.equal(layout.edges.find(edge => edge.to === "child").relationshipType, "child");
  assert.ok(layout.edges.every(edge => edge.path.includes("C")));
});

test("layout bounds generation levels and ignores dangling or non-parent links", () => {
  const members = [
    { uid: "upper", role: "Grandmother", generation: -3 },
    { uid: "lower", role: "Cousin", generation: 99, relatedTo: "upper" },
    { uid: "orphan", role: "Friend", generation: 1, relatedTo: "missing" }
  ];
  const layout = buildFamilyTreeLayout(members);

  assert.equal(layout.positions.get("upper").generation, 0);
  assert.equal(layout.positions.get("lower").generation, 7);
  assert.equal(layout.edges.length, 3);
  assert.ok(layout.edges.some(edge => edge.to === "orphan" && edge.from === null));
});

test("large generations wrap into exportable rows without unbounded canvas width", () => {
  const members = Array.from({ length: 80 }, (_, index) => ({
    uid: `member-${index}`,
    role: "Cousin",
    generation: 3
  }));
  const layout = buildFamilyTreeLayout(members);

  assert.ok(layout.width < 2200);
  assert.ok(layout.height < 3000);
  assert.equal(new Set([...layout.positions.values()].map(position => position.y)).size, 10);
  assert.equal(layout.edges.length, members.length);
});
