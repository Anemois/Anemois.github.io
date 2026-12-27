extends RefCounted
## Same Mulberry32 stream as the original tower. Visuals never consume it.
const MASK := 0xffffffff


static func roll(run: Dictionary, count: int) -> int:
	run.seed = (run.seed + 0x6d2b79f5) & MASK
	var t: int = run.seed
	t = ((t ^ (t >> 15)) * (t | 1)) & MASK
	t ^= (t + (t ^ (t >> 7)) * (t | 61)) & MASK
	return int((t ^ (t >> 14)) * float(count) / 4294967296.0)


static func shuffle(run: Dictionary, cards: Array) -> void:
	for i in range(cards.size() - 1, 0, -1):
		var j := roll(run, i + 1)
		var held: String = cards[i]
		cards[i] = cards[j]
		cards[j] = held
