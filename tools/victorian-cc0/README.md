# The Victorian Study, rebuilt (CC0)

`interiors-glb/assets/victorian_study_cc0.glb` (textures ≤ 1024²) and `victorian_study_cc0_1k.glb` (≤ 512², phones) replace
the Fox Dev model, whose terms do not allow the App Store build to carry it.

- **Layout kept**: `layout.json` holds each of the 281 root parts' name, transform and local size, read once from the old
  model (`DUMP=1`) — numbers only. Spatial Home finds the same node names (movables, book rows, niches, cuts), so every
  arrangement and saved layout still fits.
- **Made here** (`gen.mjs`): the four quadrants (parquet, bookcases at the measured bays and shelf heights, damask walls,
  frieze), 255 book rows (blocks textured from one spine atlas), the fireplace (mahogany mantel, green marble, a firebox
  where `victorianFinish` lights the fire), the chimney breast, library ladders, rugs, pilasters, ceiling cap.
- **Poly Haven, CC0**: ArmChair_01 (tinted claret), Chandelier_02, WoodenTable_02, brass_vase_02, ornate_mirror_01,
  mantel_clock_01 (the `Viola` node, now 座钟).

## Rebuild

```sh
# the models (1k glTF) from Poly Haven's own API, into tools/victorian-cc0/polyhaven/<id>/
for id in ArmChair_01 Chandelier_02 WoodenTable_02 brass_vase_02 ornate_mirror_01 mantel_clock_01; do
  mkdir -p tools/victorian-cc0/polyhaven/$id
  curl -s https://api.polyhaven.com/files/$id | python3 -c "import json,sys; g=json.load(sys.stdin)['gltf']['1k']['gltf']; print(g['url'], '$id/'+g['url'].rsplit('/',1)[1]); [print(v['url'], '$id/'+k) for k,v in g.get('include',{}).items()]" |
    while read u p; do mkdir -p "tools/victorian-cc0/polyhaven/$(dirname $p)"; curl -sfL "$u" -o "tools/victorian-cc0/polyhaven/$p"; done
done
THREE_DIR=<a three.js ≥ 0.150 package> PLAYWRIGHT_FROM=<a folder whose node_modules has playwright> \
  CHROME=<chrome binary> OUT_DIR=interiors-glb/assets node tools/victorian-cc0/run.mjs
```

The output is plain glTF 2.0 (JPEG textures, no extensions), which the app's three.js r128 loader reads.
