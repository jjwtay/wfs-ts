import type { Field } from "../types.js";
import { type Components, find } from "./components.js";
import { contentOf } from "./content.js";
import { elementType } from "./element-type.js";
import { clark } from "./names.js";
import { childOf, descriptionOf, reference, type SchemaNode } from "./schema-node.js";

/** How often something can be there. */
interface Occurs {
  readonly required: boolean;
  readonly many: boolean;
}

const ONCE: Occurs = { required: true, many: false };

/** How often `particle` can be there, in something that is there as often as `outer`. */
function occursIn(
  { kind, attributes: { minOccurs = "1", maxOccurs = "1" } }: SchemaNode,
  outer: Occurs,
): Occurs {
  return {
    required: outer.required && Number(minOccurs) > 0 && kind !== "choice",
    many: outer.many || maxOccurs === "unbounded" || Number(maxOccurs) > 1,
  };
}

/** The namespace of an element that is declared in a type. */
function localNamespace({ attributes, schema }: SchemaNode): string | undefined {
  const form = attributes["form"] ?? schema["elementFormDefault"];
  return form === "qualified" ? schema["targetNamespace"] : undefined;
}

function fieldOf(components: Components, element: SchemaNode, occurs: Occurs): Field {
  const ref = reference(element, "ref");
  const declaration = ref === undefined ? element : find(components, "elements", ref);
  const type = declaration && elementType(components, declaration);
  const name = ref?.local ?? element.attributes["name"] ?? "";
  const namespace = ref === undefined ? localNamespace(element) : ref.namespace;
  return {
    name,
    ...(namespace !== undefined && { namespace }),
    ...contentOf(components, type),
    ...(type !== undefined && "local" in type && { typeName: clark(type) }),
    ...occurs,
    nillable: /^\s*(?:true|1)\s*$/.test(declaration?.attributes["nillable"] ?? ""),
    ...(declaration && descriptionOf(declaration)),
    ...descriptionOf(element),
  };
}

/** The fields that `particle` has: an element, or elements together. */
function fieldsIn(
  components: Components,
  particle: SchemaNode,
  outer: Occurs,
  groups: readonly SchemaNode[],
): readonly Field[] {
  if (particle.attributes["maxOccurs"] === "0") {
    return [];
  }
  const occurs = occursIn(particle, outer);
  const inAll = (node: SchemaNode, seen: readonly SchemaNode[]): readonly Field[] =>
    node.children.flatMap((child) => fieldsIn(components, child, occurs, seen));
  switch (particle.kind) {
    case "element":
      return [fieldOf(components, particle, occurs)];
    case "sequence":
    case "choice":
    case "all":
      return inAll(particle, groups);
    case "group": {
      const group = find(components, "groups", reference(particle, "ref"));
      return group === undefined || groups.includes(group) ? [] : inAll(group, [...groups, group]);
    }
    default:
      return [];
  }
}

/** The fields of a type: those of the types that it extends, and then its own. */
export function fieldsOf(components: Components, types: readonly SchemaNode[]): readonly Field[] {
  const restriction = types.findIndex((type) => {
    const content = childOf(type, "complexContent");
    return content !== undefined && childOf(content, "restriction") !== undefined;
  });
  // A restriction repeats what it keeps.
  const used = restriction === -1 ? types : types.slice(0, restriction + 1);
  return used.toReversed().flatMap((type) => {
    const content = childOf(type, "complexContent");
    const own = (content && childOf(content, "extension", "restriction")) ?? type;
    return own.children.flatMap((particle) => fieldsIn(components, particle, ONCE, []));
  });
}
