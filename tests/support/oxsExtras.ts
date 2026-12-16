/** This app's own .oxs extras, under either of its names (`xbird_*`, before B68 R4b `stitchwork_*`) — other apps ignore them. */
export const OUR_ATTRS = / (xbird|stitchwork)(_\w+)?="[^"]*"/g;
/** The file as another app reads it: without this app's own extras. */
export const withoutOurs = (xml: string) => xml.replace(OUR_ATTRS, "");
/** An .oxs as this app wrote it before B68 R4b: its old name and version in the properties and the comments. */
export const asWrittenBefore = (xml: string) =>
  xml.replace(/software="xbird" software_version="[^"]*"/, 'software="Stitchwork" software_version="1.3"').replace('comments13="Exported by xbird"', 'comments13="Exported by Stitchwork"');
