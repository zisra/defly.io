## Map File Format Description

A map file is a plain-text file that describes the geometry and special regions of a game map. Each line encodes a single property or object. Lines are processed sequentially.

### **Line Types**

| Prefix     | Syntax/Example                  | Description                                                                                 |
|:-----------|:-------------------------------|:--------------------------------------------------------------------------------------------|
| MAP_WIDTH  | `MAP_WIDTH <width>`            | Sets the map’s width (float or integer).                                                    |
| MAP_HEIGHT | `MAP_HEIGHT <height>`          | Sets the map’s height (float or integer).                                                   |
| KOTH       | `KOTH <x1> <y1> <x2> <y2>`     | Defines a King of the Hill area as a rectangle from (x1, y1) to (x2, y2).                   |
| d          | `d <id> <x> <y> [owner]`       | Defines a dot (node) with unique id at (x, y). Optional owner (defaults to 1 if missing).    |
| l          | `l <id1> <id2>`                | Creates a link (edge) between dots with ids `id1` and `id2`.                                |
| z          | `z <id1> <id2> ...`            | Defines a zone/group containing the listed dot ids.                                         |
| s          | `s <id> <x> <y> [type]`        | (Optional) Defines a special object with id at (x, y), optional type (defaults to 0).       |

---

### **Notes**

-  **Order:** `MAP_WIDTH` and `MAP_HEIGHT` must appear before geometry lines. Other lines can be in any order.
-  **Coordinates:** All coordinates are numeric, typically in map units.
-  **IDs:** All ids are integers and must be unique within their type.
-  **Optional Fields:** Optional fields are indicated in brackets (`[]`).
-  **Comments:** Lines without a recognized prefix are ignored.

---

### **Example**

```
MAP_WIDTH 210
MAP_HEIGHT 120
KOTH 0 0 20 20
d 1 106 54
d 4 122 60
d 7 122 40
d 10 122 30
d 12 134 30
l 4 1
l 7 1
l 7 4
l 7 10
l 10 12
l 12 7
z 7 4 1
z 12 7 10
```

---

### **Semantics**

-  **Dots** are nodes/points on the map.
-  **Links** connect two dots, forming a graph.
-  **Zones** group multiple dots, possibly for special rules.
-  **KOTH** defines a rectangular region for game mechanics.
