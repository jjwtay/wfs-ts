# What servers do

Servers differ from the standard, and from each other. This was found in December 2026, with
public servers and a GeoServer 3.0.3 of our own. Others and later versions can do better.

## Answers

- **Errors** come with different statuses: 400 from MapServer, and 500 from GeoServer. Look at the
  document: the parsers throw a `ServerExceptionError` for one.
- **Do not follow the link to the next page.** GeoServer left it out when there were more features,
  and that of ArcGIS Server was broken. [`nextStartIndex`](/packages/request#pages) goes by the
  counts.
- **MapServer often does not know how many features there are.** `matched` is then not there.
- **`outputFormat=application/json` is not always GeoJSON** as the standard has it. Without a
  `srsName`, GeoServer gave coordinates in metres.
- **The order of the axes matters.** With the wrong one, a server finds nothing and does not say why.
  wfs-ts takes care of it, and throws when it does not know the order.

## Filters

| Server           | What does not work as it should                                                      |
| ---------------- | ------------------------------------------------------------------------------------ |
| GeoServer        | Refuses `After`, `Before`, `TEquals`, `BegunBy` and `EndedBy` for a column of times  |
| GeoServer        | Can take a distance in the unit of the layer, such as degrees, whichever you ask for |
| ArcGIS Server    | Refuses `DWithin` and `Beyond`, and finds nothing with `Disjoint`                    |
| nowCOAST of NOAA | Its firewall blocks filters in the URL. Send them with POST                          |

## Changes

GeoServer takes all changes, but some go wrong without an error:

- **`replace`** can swap the coordinates of a feature. Use `update`.
- **Changing or removing by a distance** can reach much further than asked for.
- **An `update` to an empty text** stores `{}`.

[All that is known](/packages/transaction#geoserver) is with the package. Other servers were not
tried with changes yet, so try them on data that you can lose.
