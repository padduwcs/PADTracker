"""Write the image prompts for the redrawn pet keyframe sheets to scripts/art/prompts/.

Run with Python: python scripts/art/pet-prompts.py

Each prompt asks an image model for one sheet: the same character in consecutive moments of
one motion, on chroma-key green, laid out in an invisible grid. Gestures use 4 x 3 = 12
cells and loops 4 x 2 = 8 cells, about twice the drawings of the earlier 3 x 2 sheets, so
neighbouring drawings differ only a little and render-pets.py can blend them smoothly.
The reference image to attach is named in REFERENCES.
"""

from pathlib import Path

PROMPTS = Path(__file__).resolve().parent / "prompts"

CHARACTERS = {
    "shiba": (
        "the round chubby clay/felt Shiba Inu in the attached reference (very round soft orange "
        "body lying flat like a bread loaf, tiny short orange legs, cream muzzle, cheeks and chest, "
        "two small white eyebrow dots, small triangular ears with cream insides, a curled "
        "ball-shaped tail on its back, closed smiling crescent eyes, soft matte felt texture)",
        "three-quarter view with the head on the LEFT facing left-front, exactly like the reference",
    ),
    "spitz": (
        "the fluffy clay/felt white Japanese Spitz puppy in the attached reference (very fluffy "
        "cream-white felt fur with a big fluffy ruff around the neck and chest, small pointed "
        "upright ears with pink insides, closed smiling crescent eyes, small dark brown nose, "
        "open smiling mouth with a little pink tongue, a big fluffy plume tail curled up beside "
        "its body on the viewer's right, short fluffy legs, soft matte felt texture)",
        "front view, the body turned very slightly toward the viewer's left, exactly like the "
        "reference",
    ),
    "otter": (
        "the cute clay/felt river otter in the attached reference (warm cinnamon-brown soft felt "
        "fur, cream face, muzzle and chest, small rounded ears, dark brown nose, closed smiling "
        "crescent eyes, tiny freckle dots and thin dark whiskers, chunky muted teal-blue over-ear "
        "headphones always worn on its head, short front paws, long thick tapered tail)",
        "three-quarter view with the head on the LEFT facing left-front, exactly like the reference",
    ),
    "redpanda": (
        "the cute clay/felt red panda in the attached reference (rusty-red fur, cream-white ear "
        "rims, cheeks, muzzle and eyebrow marks, dark chocolate-brown legs, chest and belly, dark "
        "brown nose, closed smiling crescent eyes, big fluffy tail ringed rusty-red and cream, "
        "soft matte felt texture)",
        "front three-quarter view, body facing left-front, exactly like the reference",
    ),
}

# The picture each prompt names as "the attached reference", relative to scripts/art/.
REFERENCES = {
    "shiba": "shiba-rest.webp",
    "spitz": "spitz-rest.webp",
    "otter": "sheets/otter-rest.webp",
    "redpanda": "sheets/redpanda-rest.webp",
}

ANATOMY = {
    "shiba": "exactly four short legs, one curled tail, two ears and one face",
    "spitz": "exactly four legs, one plume tail, two ears and one face",
    "otter": "exactly four short legs, one long tail, two ears, one face and one pair of headphones",
    "redpanda": "exactly four legs, one ringed tail, two ears and one face",
}

# name: (columns, rows, frames, extra rule or "")
CLIPS = {
    "shiba": {
        "greet": (4, 3, [
            "lying relaxed exactly like the reference pose",
            "head lifting very slightly, still smiling",
            "head lifted a little, weight shifting onto the far front paw",
            "near front paw just leaving the floor",
            "near front paw raised to chest height",
            "near front paw raised beside its cheek, paw pad toward the viewer, big happy smile",
            "same raised paw tilted outward, mid-wave",
            "same raised paw upright again",
            "same raised paw tilted inward, mid-wave",
            "same raised paw upright, still smiling",
            "paw coming down, halfway to the floor",
            "paw back on the floor, lying relaxed like frame 1",
        ], "While the near front paw is lifted, only the far front paw rests on the floor."),
        "look": (4, 3, [
            "lying relaxed exactly like the reference pose",
            "ears perking up a little",
            "head lifting slightly, ears fully perked",
            "head turning toward the viewer's left and a little up, curious",
            "head turned to the viewer's left, looking up curiously",
            "same, head tilted slightly sideways, curious",
            "head turning back toward the middle",
            "head facing the middle, ears perked",
            "head turning toward the viewer's right",
            "head turned to the viewer's right, looking curiously",
            "head turning back to the middle and lowering",
            "lying relaxed like frame 1",
        ], "The body, paws and tail stay still; only the head and ears move."),
        "stretch": (4, 3, [
            "lying relaxed exactly like the reference pose",
            "front paws starting to slide forward",
            "front paws reaching forward, chest lowering",
            "front paws stretched far forward, chest low to the floor, rear starting to rise",
            "full play-bow stretch: front paws far forward, chest down, round rear raised, eyes squeezed happily",
            "holding the stretch, tail wiggling",
            "rear lowering",
            "rear almost down, front paws still forward",
            "front paws sliding back",
            "front paws almost back under the chest",
            "a little happy shiver, fur fluffed",
            "lying relaxed like frame 1",
        ], ""),
        "cheer": (4, 3, [
            "lying relaxed exactly like the reference pose",
            "squashing down a little, getting ready to hop",
            "squashed lower and wider, big open happy smile",
            "springing up, body stretching taller, paws leaving the floor",
            "in the air at the top of the hop, all four tiny paws off the floor, mouth open in joy",
            "starting to fall, still in the air",
            "landing on the floor, body squashed wide",
            "bouncing back up to normal height",
            "a smaller second hop, paws just off the floor",
            "landing again, a little squash",
            "settling, big happy smile",
            "lying relaxed like frame 1",
        ], "In frames 4, 5 and 6 the whole body is above the floor line."),
        "wag": (4, 3, [
            "lying relaxed exactly like the reference pose",
            "curled tail starting to wiggle, happy",
            "tail swung toward the head, rear swaying the same way",
            "tail back in the middle",
            "tail swung toward the rear, rear swaying the same way",
            "tail back in the middle, mouth opening in a happy smile",
            "tail swung toward the head again",
            "tail back in the middle",
            "tail swung toward the rear again",
            "tail back in the middle",
            "smile closing, tail slowing down",
            "lying relaxed like frame 1",
        ], "The head and front paws stay still; only the tail and the rear sway."),
        "yawn": (4, 3, [
            "lying relaxed exactly like the reference pose",
            "head lifting slightly, sleepy",
            "head tilting up, mouth starting to open",
            "mouth half open",
            "mouth wide open in a big yawn, eyes squeezed shut, head tilted up, tiny pink tongue curled",
            "holding the biggest yawn",
            "mouth closing halfway",
            "mouth closed, smacking lips, head lowering",
            "head lowered, sleepy content smile",
            "a little shake of the head, ears flicking",
            "head settling",
            "lying relaxed like frame 1",
        ], "The body and paws stay still; only the head, mouth and ears move."),
        "roll": (4, 3, [
            "lying relaxed exactly like the reference pose",
            "leaning onto its side away from the viewer",
            "lying on its side, cream belly turning toward the viewer",
            "rolling onto its back, tiny paws lifting",
            "on its back, cream belly up, all four tiny paws in the air, happy",
            "on its back, wiggling, paws kicking playfully",
            "on its back, paws up, head tilted toward the viewer",
            "rolling back onto its side",
            "lying on its side, starting to turn upright",
            "rocking back toward upright",
            "almost upright, a little wobble",
            "lying relaxed like frame 1",
        ], "The character stays in the same spot of its cell; it rolls in place."),
        "nap": (4, 3, [
            "lying relaxed exactly like the reference pose",
            "head lowering, sleepy",
            "chin resting on the floor between its front paws",
            "fast asleep, body softly rounded (breathing in)",
            "fast asleep, body a little flatter (breathing out)",
            "fast asleep, breathing in again",
            "fast asleep, breathing out again",
            "an ear twitching in its sleep",
            "waking, head lifting a little",
            "head lifted, a small stretch of the neck",
            "head back in place, content smile",
            "lying relaxed like frame 1",
        ], "The eyes stay closed crescents in every frame."),
        "run": (4, 2, [
            "hopping run toward the viewer's left: body squashed low and wide on the floor line, all four tiny legs splayed out sideways, ears flattened back",
            "springing up: body stretched a little taller and narrower, tiny legs pushing down, belly just lifting off the floor",
            "in the air: clear gap of green between the belly and the floor line, tiny front legs stretched forward, tiny hind legs stretched back, ears up, cheeks bouncing",
            "top of the hop: highest above the floor line, all four tiny legs tucked under the round belly, curled tail bouncing up",
            "falling: still in the air, tiny front legs reaching down toward the floor line",
            "landing: tiny front paws touching the floor line first, hind legs still in the air",
            "squash on landing: body squashed low and extra wide, cheeks puffed, all four paws on the floor line",
            "recovering from the squash, gathering to spring again into frame 1",
        ], "A seamless loop of one bouncy hop: frame 8 leads straight back into frame 1. The legs are "
           "tiny but clearly visible and in a different position in every frame. In frames 3, 4 and 5 "
           "there is a clear gap between the belly and the floor line."),
    },
    "spitz": {
        "greet": (4, 3, [
            "sitting upright exactly like the reference pose",
            "weight shifting, starting to raise the front paw nearest the viewer's left",
            "that front paw lifted off the floor to chest height",
            "paw raised high beside its face, paw pad toward the viewer, big smile",
            "same raised paw tilted outward, mid-wave",
            "same raised paw upright",
            "same raised paw tilted inward, mid-wave",
            "same raised paw upright, tongue out happily",
            "same raised paw tilted outward again",
            "paw coming down, halfway",
            "paw back on the floor",
            "sitting upright like frame 1",
        ], "While one front paw is lifted, only the other front paw rests on the floor."),
        "look": (4, 3, [
            "sitting upright exactly like the reference pose",
            "ears perking forward",
            "head tilting to the viewer's left, curious",
            "head tilted far to the viewer's left, one ear flopped slightly",
            "holding the curious head tilt",
            "head coming back to upright",
            "head upright, ears perked",
            "head tilting to the viewer's right",
            "head tilted far to the viewer's right, curious",
            "holding the tilt",
            "head coming back upright",
            "sitting upright like frame 1",
        ], "The body, paws and tail stay still; only the head and ears move."),
        "stretch": (4, 3, [
            "sitting upright exactly like the reference pose",
            "standing up on all four legs",
            "front paws stepping forward",
            "front legs reaching forward, chest starting to lower",
            "play bow: front legs stretched flat along the floor, chest down, rear and tail raised high",
            "holding the play bow, eyes squeezed happily, mouth open",
            "chest rising",
            "standing on all four legs again",
            "rear lowering to sit",
            "sitting, a little fluff of the fur",
            "sitting, tongue out",
            "sitting upright like frame 1",
        ], ""),
        "spin": (4, 3, [
            "sitting upright exactly like the reference pose",
            "standing up on all four legs, facing the viewer",
            "turning: body facing the viewer's left in three-quarter view",
            "side view, facing the viewer's left, tail on the right",
            "turning away: rear three-quarter view, tail toward the viewer",
            "back view: fluffy tail and back toward the viewer, ears visible above",
            "rear three-quarter view, turning toward the viewer's right",
            "side view, facing the viewer's right",
            "front three-quarter view, facing the viewer's right, happy",
            "facing the viewer again, standing, big open-mouth smile",
            "sitting down",
            "sitting upright like frame 1",
        ], "One smooth full turn on the spot, like a dog chasing its tail; the character stays in "
           "the same spot of its cell and the same size, and keeps four legs in every view."),
        "shake": (4, 3, [
            "sitting upright exactly like the reference pose",
            "standing up on all four legs, bracing",
            "head and shoulders twisting to the viewer's left, fur swinging the other way",
            "body twisting to the viewer's right, fluffy fur flying outward",
            "twisting to the viewer's left again, fur flaring",
            "twisting to the viewer's right again, fur flaring",
            "twisting to the viewer's left, a smaller shake",
            "facing front, fur puffed up extra fluffy all over",
            "fur settling down, still standing",
            "sitting down, fur almost settled",
            "sitting, happy open-mouth smile, tongue out",
            "sitting upright like frame 1",
        ], "The paws stay planted on the floor during the shake; the fur moves, not the feet."),
        "beg": (4, 3, [
            "sitting upright exactly like the reference pose",
            "leaning back slightly onto the hind legs",
            "front paws lifting off the floor",
            "sitting up on its hind legs, both front paws held together in front of the chest, begging",
            "begging, front paws bobbing up",
            "begging, front paws bobbing down",
            "begging, front paws bobbing up, tongue out",
            "begging, front paws bobbing down",
            "front paws lowering",
            "front paws touching the floor",
            "sitting, little wiggle",
            "sitting upright like frame 1",
        ], "In frames 4 to 8 only the two hind legs touch the floor; the two front paws are up together."),
        "scratch": (4, 3, [
            "sitting upright exactly like the reference pose",
            "leaning to the viewer's right, head tilting toward the hind leg on the viewer's right",
            "that hind paw lifting toward its ear",
            "hind paw behind the ear, scratching, eyes squeezed blissfully",
            "scratching, paw up",
            "scratching, paw down",
            "scratching, paw up",
            "scratching, paw down, mouth open happily",
            "scratching, paw up",
            "hind paw lowering",
            "hind paw back on the floor, a little head shake",
            "sitting upright like frame 1",
        ], "While one hind paw scratches, the other three paws stay planted."),
        "run": (4, 2, [
            "running toward the viewer's left in side view, fully extended stride: front legs stretched forward, hind legs stretched back, body long, tail streaming up",
            "front paws touching down on the floor line ahead of the chest, hind legs still back",
            "gathered: front legs swept back under the chest, hind legs swung forward under the belly, back rounded",
            "hind paws planted under the belly, front legs lifting and reaching forward",
            "pushing off: hind legs straightening backward, front legs reaching forward, body rising",
            "almost fully extended again, just leaving the floor",
            "fully extended in the air, fur and ears bouncing",
            "front legs reaching down toward the floor, about to land into frame 1",
        ], "A seamless loop: frame 8 leads straight back into frame 1. Side view facing the "
           "viewer's left in every frame; the body stays the same size in every frame."),
    },
    "otter": {
        "greet": (4, 3, [
            "lying on its belly exactly like the reference pose",
            "lifting its chest a little",
            "chest raised on its front paws",
            "sitting up, front paws together",
            "raising the front paw nearest the viewer",
            "paw raised beside its face, paw pad toward the viewer, waving, big smile",
            "same raised paw tilted outward, mid-wave",
            "same raised paw tilted inward, mid-wave",
            "same raised paw tilted outward again",
            "paw coming down, still sitting up",
            "lowering its chest back down",
            "lying on its belly like frame 1",
        ], "The waving paw is the front paw nearest the viewer (on the viewer's left). It comes up off "
           "the floor, so while it waves the floor under the chest shows exactly ONE front paw, never "
           "two; the raised paw is the same paw that was on the floor in frame 1."),
        "look": (4, 3, [
            "lying on its belly exactly like the reference pose",
            "head lifting, ears alert",
            "chest rising onto its front paws",
            "sitting up tall on its hind legs, front paws tucked against its chest",
            "standing tall, head turned toward the viewer's left, curious",
            "standing tall, head turned to the viewer's left, sniffing the air",
            "standing tall, head turning back to the middle",
            "standing tall, head turned toward the viewer's right, curious",
            "standing tall, head turning back to the middle",
            "lowering back onto its front paws",
            "chest lowering",
            "lying on its belly like frame 1",
        ], "Standing tall, it is drawn at the same scale and still fits inside its cell."),
        "cheer": (4, 3, [
            "lying on its belly exactly like the reference pose",
            "lifting its chest, big smile",
            "sitting up, front paws together in front of the chest",
            "clapping: front paws apart, mouth open with joy",
            "clapping: front paws together",
            "clapping: front paws apart, head tilted happily",
            "clapping: front paws together",
            "clapping: front paws apart, bouncing a little",
            "front paws together, big happy smile",
            "lowering front paws",
            "chest lowering",
            "lying on its belly like frame 1",
        ], ""),
        "groom": (4, 3, [
            "lying on its belly exactly like the reference pose",
            "lifting its chest, both front paws rising toward its face",
            "both front paws on its cheeks",
            "rubbing its face: paws sliding up over the cheeks",
            "rubbing its face: paws sliding down",
            "rubbing its face: paws up again",
            "rubbing its face: paws down again",
            "paws smoothing over its whiskers",
            "paws lowering, satisfied smile",
            "a little head shake",
            "chest lowering",
            "lying on its belly like frame 1",
        ], "The headphones stay on its head the whole time."),
        "headphones": (4, 3, [
            "lying on its belly exactly like the reference pose",
            "lifting its chest, front paws rising",
            "both front paws touching the headphone ear cups",
            "pressing the ear cups closer, eyes closed happily",
            "head tilting to the viewer's left, listening",
            "head tilting to the viewer's right, listening",
            "head tilting to the viewer's left, enjoying the music",
            "head upright, big content smile",
            "front paws letting go of the ear cups",
            "front paws lowering",
            "chest lowering",
            "lying on its belly like frame 1",
        ], "The headphones stay on its head the whole time."),
        "stretch": (4, 3, [
            "lying on its belly exactly like the reference pose",
            "front paws starting to reach forward",
            "front paws reaching far forward, body lengthening",
            "long stretch: front paws far forward, back arched down, rear slightly raised, tail stretched",
            "holding the long stretch, eyes squeezed, mouth in a little yawn",
            "still stretching, tail tip curling",
            "front paws sliding back",
            "body shortening",
            "front paws back under the chest",
            "a little shiver of the fur",
            "settling",
            "lying on its belly like frame 1",
        ], ""),
        "music": (4, 2, [
            "lying on its belly, head bobbing to music: head tilted to the viewer's left and down",
            "head moving up toward the middle, one front paw tapping",
            "head in the middle, upright",
            "head tilted to the viewer's right and down",
            "head moving up toward the middle, the other front paw tapping",
            "head in the middle, upright",
            "head tilted to the viewer's left and down, eyes closed blissfully",
            "head moving up, about to repeat frame 1",
        ], "A seamless loop: frame 8 leads straight back into frame 1. The body and tail stay still; "
           "only the head and front paws move."),
        "run": (4, 2, [
            "bounding run toward the viewer's left: front paws reaching forward, back arched high like an inchworm",
            "body stretching long, back paws pushing off",
            "fully stretched mid-bound, front paws about to land",
            "front paws landing, body still long",
            "back arching up again, back paws coming forward",
            "back arched high, back paws planted behind the front paws",
            "front paws lifting, body starting to stretch",
            "body stretching forward, about to repeat frame 1",
        ], "A seamless loop: frame 8 leads straight back into frame 1. The otter's head and body "
           "are the same size in every frame and the same size as in the reference."),
    },
    "redpanda": {
        "greet": (4, 3, [
            "sitting upright exactly like the reference pose",
            "weight shifting onto the far front paw",
            "near front paw just leaving the floor",
            "near front paw raised to chest height",
            "paw raised high beside its face, paw pad toward the viewer, big smile",
            "same raised paw tilted outward, mid-wave",
            "same raised paw upright",
            "same raised paw tilted inward, mid-wave",
            "same raised paw upright, smiling",
            "paw coming down, halfway",
            "paw back on the floor",
            "sitting upright like frame 1",
        ], "While the near front paw is lifted, exactly ONE front paw (the far one) rests on the "
           "floor; there is never a third front leg."),
    },
}


def prompt(kind, name, cols, rows, frames, rule):
    character, camera = CHARACTERS[kind]
    lines = "\n".join(f"{i}. {text}" for i, text in enumerate(frames, 1))
    loop = name in ("run", "music")
    timing = ("consecutive moments of one looping motion, evenly spaced"
              if loop else "consecutive moments about 1/10 of a second apart")
    return f"""Use your built-in image generation tool to create exactly ONE image, then save it unchanged as {kind}-{name}.png in the current working directory (PNG). Do not write code to draw or edit it, and do not post-process the generated pixels.

The image is an animation keyframe sheet, 1536x1024, an invisible grid of exactly {cols} columns x {rows} rows = {cols * rows} equal cells, read left to right, top to bottom. Every cell shows the SAME character: {character}. Keep identical proportions, colors, materials, face, lighting (soft studio light from upper left) and the SAME size in every cell, as if every cell were a frame of one continuous 3D animation filmed by one fixed camera. Camera: {camera}. All paws that touch the ground rest on the same invisible floor line near the bottom of each cell. Every cell keeps the whole character fully inside the cell with clear margin on all sides; nothing crosses into a neighbouring cell.

Animation rules: neighbouring cells are real in-between frames, so each differs from the one before only slightly. Whatever a frame does not mention stays exactly where it was in the cell before: same head position and angle, same body, same tail, same planted paws. The character stays in the same spot of its cell unless the frame says it moves.

Anatomy, checked in every cell: {ANATOMY[kind]}. A lifted paw is no longer on the floor. No extra, missing, merged or duplicated limbs, ears, tails or faces.{(" " + rule) if rule else ""}

Frames ({timing}):
{lines}

Background: perfectly flat uniform pure chroma-key green (#00FF00) across the whole image; no gradient, no floor, no cast or contact shadow, no grid lines, no borders, no numbers, no text, no motion lines, no extra props.
"""


if __name__ == "__main__":
    for kind, clips in CLIPS.items():
        for name, (cols, rows, frames, rule) in clips.items():
            assert len(frames) == cols * rows, (kind, name)
            (PROMPTS / f"{kind}-{name}.txt").write_text(prompt(kind, name, cols, rows, frames, rule), newline="\n")
            print(f"{kind}-{name}: {cols}x{rows}")
