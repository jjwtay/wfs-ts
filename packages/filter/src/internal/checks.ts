/** `items`, when there are any. */
export function notEmpty<T>(name: string, items: readonly T[]): readonly T[] {
  if (items.length === 0) {
    throw new RangeError(`${name} has to have at least one item`);
  }
  return items;
}

/** `value`, when it is a whole number from 0. */
export function whole(name: string, value: number): number {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${name} has to be a whole number from 0, got ${value}`);
  }
  return value;
}
