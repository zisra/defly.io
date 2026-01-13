Data structure for the Flashbang Event (Opcode 26):

    | Offset (bytes) | Data Type  | Name | Description                        |
    |:--------------:|:----------:|:-----|:-----------------------------------|
    | 1              | Int32      | V    | Player ID who threw the flashbang  |
    | 5              | Float32    | l    | Initial x-position                 |
    | 9              | Float32    | D    | Initial y-position                 |
    | 13             | Float32    | v    | Target x-position                  |
    | 17             | Float32    | c    | Target y-position                  |

    Opcode: 26
