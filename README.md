# Disk map

English | [Русский](README.ru.md) | [中文](README.zh.md)

Shows what uses space on this Mac and can move selected items to the Trash.

Disk map adds a sidebar panel to DeepSeek Harness. Open a folder to see which items take the space, then move items from your home folder to the Trash, or empty the Trash. The disk is only read until you confirm.

By default these stay put: the home folder itself, the Library folder, system files, the DeepSeek Harness profile, the Trash, and the disk root. Children of Library, such as Caches, can still be moved. The panel checkbox **Allow removing protected items** lifts that fence for the panel only and turns off when you leave the panel. The Trash and the disk root stay blocked, and macOS can still refuse a file.

The agent tool `disk-map` reads the volume, scans one folder, moves home-folder items to the Trash, empties the Trash when `confirm` is true, and reveals one item in Finder. It cannot turn the checkbox on.

Sizes come from a disk walk and can differ from Finder when a folder cannot be read. The plugin runs on macOS.

## License

MIT. Copyright (c) 2026 tyapinalexandr.
