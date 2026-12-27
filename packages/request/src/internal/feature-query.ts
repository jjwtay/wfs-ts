import type { QueryOptions, SortProperty } from "../types.js";
import { bboxText } from "./bbox.js";
import { notEmpty } from "./checks.js";
import { pageQuery } from "./page-query.js";
import { encoded, list, optional, type Query } from "./url.js";

function sortText(item: string | SortProperty): string {
  const { property, descending = false } = typeof item === "string" ? { property: item } : item;
  return `${property} ${descending ? "DESC" : "ASC"}`;
}

/** The namespaces of prefixes. The commas and brackets are a part of the form. */
function namespacesText(namespaces: Readonly<Record<string, string>>): string | undefined {
  const items = Object.entries(namespaces).map(
    ([prefix, namespace]) => `xmlns(${encoded(prefix)},${encoded(namespace)})`,
  );
  return items.length === 0 ? undefined : items.join(",");
}

/** WFS takes one way to choose features, and servers answer more than one in different ways. */
function checkChoice({ bbox, filter, resourceIds }: QueryOptions): void {
  if ([bbox, filter, resourceIds].filter((choice) => choice !== undefined).length > 1) {
    throw new RangeError("A request can have only one of bbox, filter and resourceIds");
  }
}

/** The parameters that say which features to give, which GetFeature and GetPropertyValue have both. */
export function featureQuery(options: QueryOptions): Query {
  const { typeName, srsName, filter, resourceIds, sortBy, namespaces = {} } = options;
  checkChoice(options);
  return {
    TYPENAMES: encoded(typeName),
    NAMESPACES: namespacesText(namespaces),
    SRSNAME: optional(srsName),
    BBOX: bboxText(options),
    FILTER: optional(filter),
    RESOURCEID: resourceIds && list(notEmpty("resourceIds", resourceIds)),
    SORTBY: sortBy && list(notEmpty("sortBy", sortBy).map(sortText)),
    ...pageQuery(options),
    OUTPUTFORMAT: optional(options.outputFormat),
  };
}
