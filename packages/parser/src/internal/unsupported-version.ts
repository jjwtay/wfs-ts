/** Is thrown for the capabilities of a version of WFS that is not 2.0. */
export class UnsupportedVersionError extends Error {
  override readonly name = "UnsupportedVersionError";
  /** The version that the document says it has, if it says one. */
  readonly version: string | undefined;

  /** @param version - The version that the document says it has, if it says one. */
  constructor(version: string | undefined) {
    const found = version === undefined ? "This version of WFS" : `WFS ${version}`;
    super(`${found} is not supported, only WFS 2.0`);
    this.version = version;
  }
}
