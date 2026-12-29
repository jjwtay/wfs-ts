import { byHand, escapePattern, isNorthFirst, missing, NAMESPACE } from "./shared.mjs";

const COMPARISONS = {
  equalTo: "propertyIsEqualTo",
  notEqualTo: "propertyIsNotEqualTo",
  lessThan: "propertyIsLessThan",
  atMost: "propertyIsLessThanOrEqualTo",
  greaterThan: "propertyIsGreaterThan",
  atLeast: "propertyIsGreaterThanOrEqualTo",
};

/** With the namespaces, which only the root element of a transaction gets. */
const declared = (xml, names) =>
  xml.replace(/^<[\w:]+/, (start) => [start, ...names.xmlnsAttrs()].join(" "));

export async function loadGeoXml() {
  const fes = await import("@geo-xml/fes-2");
  // Its name alone cannot be imported in 2.0.2, whose `exports` are at the wrong place.
  const changes = await import("@geo-xml/wfs-t-2/dist/index.js");
  const remove = changes["delete_"];
  // What both are made with.
  const { escapeStr, NsRegistry } = await import("minimxml");
  const { geometry: convertGeom } = await import("geojson-to-gml-3");

  function predicateOf(spec, names) {
    const { op, property } = spec;
    const literal = (value) => fes.literal(escapeStr(String(value)), names);
    const reference = (name) => fes.valueReference(name, names);
    if (op in COMPARISONS) {
      const left = spec.call
        ? fes.func(spec.call[0], names, [reference(spec.call[1])])
        : reference(property);
      const right = spec.other ? reference(spec.other) : literal(spec.value);
      return fes[COMPARISONS[op]](left, right, names, { matchCase: spec.matchCase });
    }
    switch (op) {
      case "between":
        return fes.propertyIsBetween(
          reference(property),
          literal(spec.lower),
          literal(spec.upper),
          names,
        );
      case "isNull":
        return fes.propertyIsNull(reference(property), names);
      case "like":
        return fes.propertyIsLike(property, spec.pattern, names);
      case "containsText":
        return byHand(escapePattern(spec.text));
      case "ids":
        return spec.ids.map((id) => fes.idFilter(id));
      default:
        return missing(op);
    }
  }
  const filterOf = (spec, names) => fes.filter(...[predicateOf(spec, names)].flat());

  function actionOf({ kind, feature, properties, filter, areas }, names) {
    if (areas || Object.keys(feature?.properties ?? {}).length > 1) {
      return byHand("it does not know the schema");
    }
    const geometry = feature?.geometry ?? properties?.geom;
    if (geometry && isNorthFirst("EPSG:4326")) {
      return byHand("the order of the axes");
    }
    const options = { nsUri: NAMESPACE, convertGeom: geometry ? convertGeom : null };
    const more = { layer: "roads", ns: "ex", geometryName: "geom" };
    switch (kind) {
      case "insert":
        return changes.insert(feature, options, more);
      case "replace":
        return changes.replace(feature, { ...options, filter: filterOf(filter, names) }, more);
      case "delete":
        return remove("ex:roads", filterOf(filter, names));
      default:
        return changes.update({
          layer: "ex:roads",
          filter: filterOf(filter, names),
          properties: Object.fromEntries(
            Object.entries(properties).map(([name, value]) => [`ex:${name}`, value]),
          ),
        });
    }
  }

  return {
    filter(spec) {
      const names = new NsRegistry();
      return declared(filterOf(spec, names)(names), names);
    },
    transaction(actions) {
      const names = new NsRegistry();
      return changes.transaction(actions.map((one) => actionOf(one, names)))(names);
    },
  };
}
