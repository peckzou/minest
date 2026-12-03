"""🏯 新天鹅堡 (Neuschwanstein) voxel world: the engine (neuschwanstein/ns-world/) inside My World, not an iframe (global MinestNeuschwanstein: open / close / isOpen).

All the work is in tools/voxel-common/patch_lib.py (the engine sources are read from neuschwanstein/ns-world/ as they are, so the page always
carries the current world, its building registry and the shell's building editor) and tools/voxel-common/native.js (the sandbox
and the My World link). Patched into the same pages as tools/voxel-oia/patch_oia.py; safe to re-run (each block is replaced in place).
Run tools/myworld/build_world_shells.py first when ui/voxel-shell.js or the engine changed."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'voxel-common'))
import patch_lib

if __name__ == '__main__':
    patch_lib.run('neuschwanstein')
