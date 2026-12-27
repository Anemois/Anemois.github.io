class_name Kinds
extends RefCounted
## The kinds of night. Each changes a rule, not only a number, so each wants another day and another place to stand.
## PLAIN: the crowd. ROAD: all of them down one road, without a pause. RUNNERS: they sprint, light or no light.
## STORM: lightning stops the generator, thunder drowns noise. HERD: too many for any gun and boards don't stop them,
## but whoever comes to a howling car has forgotten the hum and wanders out of town.

enum {PLAIN, ROAD, RUNNERS, STORM, HERD}

const NAMES: Array[String] = ["plain", "road", "runners", "storm", "herd"]
# bodies on night 1, 2 and 3
const COUNTS: Array[Array] = [[310, 730, 600], [300, 3200, 3200], [130, 640, 680], [240, 500, 420], [700, 1300, 1250]]
const HARM: Array[float] = [1.0, 12.0, 4.0, 1.0, 2.0]  # what a blow does to the generator: a river crushes it, runners tear it apart
const ALL_SIDES: Array[int] = [0, 1, 2]
const EVERY_WAY: Array[int] = [0, 1, 2, 3]
const ROADS: Array[int] = [0, 1, 2]  # one of these is the one road

# runners come in packs, all at once, and then it is quiet again
const PACKS: Array[float] = [6.0, 18.0, 30.0, 41.0, 52.0, 63.0, 74.0]
const PACK_TIME := 1.6

# lightning: seconds into the night, each up to STRIKE_LATE later. It is seen coming for OMEN seconds.
const STRIKES: Array[float] = [13.0, 27.0, 41.0, 54.0, 67.0]
const STRIKE_LATE := 4.0
const OMEN := 3.0
const FLARE := 11.0  # when the light comes back in a storm, it blinds and throws over everybody this near
const FLARE_DOWN := 2.6  # seconds
const FLARE_HURTS := 100.0  # right beside it, and less further out
const CRANK := 1.4  # seconds of holding E right after the flash
const WET := 1.0  # each second it has stood in the rain, starting it takes this much longer
const WET_MOST := 4.0
const DROWNED := 0.4  # how far noise carries under thunder

const HERD_CARS := 4  # further cars with a battery before a herd
const LED_NEAR := 7.0  # who has come this near to a howling car is led away
const LED_FAR := 9.0  # but only this far from the generator
const TRAMPLE := 14.0  # times the harm to a barricade


## Which kind a night is: the first is always the plain crowd, the other two are never the same.
static func pick(luck: int, night: int) -> int:
	if night < 2:
		return PLAIN
	var first := absi(hash([luck, "kind"])) % 4
	return 1 + (first if night == 2 else (first + 1 + absi(hash([luck, "other"])) % 3) % 4)


## The pack that is coming in right now, or -1.
static func pack_at(time: float) -> int:
	for i in PACKS.size():
		if time >= PACKS[i] and time < PACKS[i] + PACK_TIME:
			return i
	return -1


## Each pack is a little bigger than the one before.
static func pack_share(i: int) -> float:
	var all := 0.0
	for k in PACKS.size():
		all += k + 4
	return (i + 4) / all


static func road(luck: int, night: int) -> int:
	return ROADS[absi(hash([luck, night, "road"])) % ROADS.size()]


static func strikes(luck: int, night: int) -> Array[float]:
	var out: Array[float] = []
	for i in STRIKES.size():
		out.append(STRIKES[i] + STRIKE_LATE * (absi(hash([luck, night, i, "strike"])) % 100) * 0.01)
	return out


static func named(text: String) -> int:
	return clampi(int(text), 0, HERD) if text.is_valid_int() else NAMES.find(text)
