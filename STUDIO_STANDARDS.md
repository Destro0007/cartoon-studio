# 3D Studio standards (learned from the reference files)

## Character (from Anime_character.fbx and girl OBJ, same model)
- Height 1.62 m, head about 0.29 m: 5.6 heads tall. Legs are about 50% of height.
- Head is a separate mesh. Face parts are separate small meshes laid on the head: eyes (y 1.41-1.46), brows (y 1.46-1.49), mouth (y 1.34-1.38). They sit about 1-2 cm in front of the skin, so expressions can be changed by swapping or scaling those parts.
- Parts: head, hair (two meshes), body, top, bottom, scarf. Hair and scarf are separate so they can get physics.
- Skeleton: 16 deform bones (root, spine, neck, hip, shoulders, elbows, wrists, thighs, knees, ankles). Only the outfit mesh was skinned, the rest was rigid, so every part needs weights or a parent bone.
- Materials: one texture atlas plus a dark outline material. Toon shading with a dark back-face outline.

## Realistic reference (Aya)
- Provided at 10K, 30K and 100K polys with a 2K texture. Use 10K on phones. Static mesh, needs rigging.

## Scenes (space station, Earth)
- Station: separate texture sets per part (color, normal, roughness). Earth: albedo, bump, land/ocean mask, clouds layer, night-lights layer.
- Procedural recipe for our own planet: sphere with day texture, a slightly larger transparent cloud sphere rotating slower, a night-lights layer shown on the dark side, and an atmosphere glow rim.

## Rules for new work
1. Every body part must follow a bone. Check legs, head and hair in a run and a kick before shipping.
2. Check run, kick, slash and turn from front, side and back.
3. Render at phone size and look at frames before sending a video.
