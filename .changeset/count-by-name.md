---
"@wfs-ts/parser": patch
---

Count elements by name in the paths of reports and errors, also where elements of different names are mixed. The second `Range` in `AllowedValues` is now `Range[1]`, and was `Range[2]` when a `Value` came before it. What is read and written stays the same.
