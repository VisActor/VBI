---
'@visactor/vquery': patch
---

Preserve empty strings for `string` columns during row casting instead of coercing them to `null`, while continuing to cast empty values in non-string columns to `null`.
