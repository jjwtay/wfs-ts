---
layout: home

hero:
  name: wfs-ts
  text: Web Feature Services for TypeScript
  tagline: Ask an OGC WFS 2.0 server for features, filter them, and change them, with types for everything.
  image:
    src: /logo.svg
    alt: The logo of wfs-ts, a folded map in the shape of a W, with a line and a point on it
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: Filters
      link: /guide/filters
    - theme: alt
      text: View on GitHub
      link: https://github.com/jjwtay/wfs-ts

features:
  - title: Requests
    details: URLs for features, schemas and stored queries, with the axes of a box in the right order.
    link: /packages/request
    linkText: "@wfs-ts/request"
  - title: Filters
    details: Plain functions make filters of FES 2.0, with geometries from GeoJSON.
    link: /packages/filter
    linkText: "@wfs-ts/filter"
  - title: Answers
    details: Capabilities, stored queries, counts, and the exceptions of a server.
    link: /packages/parser
    linkText: "@wfs-ts/parser"
  - title: Fields
    details: Which properties the features have, and of which type, so that users can filter by them.
    link: /packages/schema
    linkText: "@wfs-ts/schema"
  - title: Changes
    details: Insert, update, replace and remove features. Tested with GeoServer, whose mistakes are listed.
    link: /packages/transaction
    linkText: "@wfs-ts/transaction"
---
