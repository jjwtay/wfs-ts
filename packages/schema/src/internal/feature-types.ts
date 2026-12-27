import type { FeatureType } from "../types.js";
import { type Components, find } from "./components.js";
import { elementType, substituted } from "./element-type.js";
import { fieldsOf } from "./fields.js";
import { isGml, type Name } from "./names.js";
import { childOf, descriptionOf, reference, type SchemaNode } from "./schema-node.js";

/** A type and those that it is derived from, and the name of the last, when no document has that. */
interface Ancestry {
  readonly types: readonly SchemaNode[];
  readonly root?: Name;
}

function ancestry(
  components: Components,
  type: Name | SchemaNode | undefined,
  types: readonly SchemaNode[] = [],
): Ancestry {
  const definition = type !== undefined && "local" in type ? find(components, "types", type) : type;
  if (definition === undefined || types.includes(definition)) {
    return { types, ...(type !== undefined && "local" in type && { root: type }) };
  }
  const content = childOf(definition, "complexContent");
  const derived = content && childOf(content, "extension", "restriction");
  return ancestry(components, derived && reference(derived, "base"), [...types, definition]);
}

/** Whether `name` is that of the element or the type of all features, in GML 3.2 or before. */
const isFeature = (name: Name | undefined): boolean =>
  name !== undefined &&
  isGml(name.namespace) &&
  /^(?:Abstract|_)Feature(?:Type)?$/.test(name.local);

/** The feature types: the elements that are in place of that of GML, or have a type from its type. */
export function featureTypesOf(components: Components): readonly FeatureType[] {
  return [...components.elements.values()].flatMap((element) => {
    const { types, root } = ancestry(components, elementType(components, element));
    const heads = substituted(components, element);
    const isOne =
      isFeature(root) || heads.some((head) => isFeature(reference(head, "substitutionGroup")));
    const { name = "", abstract = "" } = element.attributes;
    if (!isOne || /^\s*(?:true|1)\s*$/.test(abstract)) {
      return [];
    }
    const { targetNamespace: namespace } = element.schema;
    return [
      {
        name,
        ...(namespace !== undefined && { namespace }),
        ...descriptionOf(element),
        fields: fieldsOf(components, types),
      },
    ];
  });
}
