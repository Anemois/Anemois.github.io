extends RefCounted
## Plays catches in real motes, without a picture: what a typical one holds in each water. The rules measure catches
## with Balance.LEAD_CATCH, so that every water pays about the same for the same skill.

const VERBS: Array[String] = ["warm", "sow", "string", "star", "arc", "giant"]


## {motes, worth}: how many motes a catch holds and how many plain ones they stand for, the mean of many.
static func typical(leads: Array[int], number := 140, seconds := 2.2) -> Dictionary:
	Textures.make()
	var motes := Motes.new()
	motes.rng.seed = 11
	motes.area = Rect2(80, 80, 1100, 460)
	for kind in leads:
		motes.verbs[kind] = 1.0
	motes.scatter()
	var count := 0.0
	var worth := 0.0
	var rng := RandomNumberGenerator.new()
	rng.seed = 5
	for n in number:
		# between two catches the water fills up again
		for frame in 120:
			motes.advance(0.1, Vector2.ZERO, 0.0)
		var at := aim(motes, rng)
		for frame in int(seconds / 0.05):
			motes.advance(0.05, at, 190.0 * minf(1.0, 0.4 + frame * 0.1))
		var found: Array[int] = motes.catch_at(at, Motes.CATCH + 4.0).found
		count += found.size()
		for i in found:
			worth += motes.weight(i)
		found.sort()
		found.reverse()
		for i in found:
			motes.remove(i)
	motes.free()
	return {"motes": count / number, "worth": worth / number}


## Where there is most to gather, among a few places looked at.
static func aim(motes: Motes, rng: RandomNumberGenerator) -> Vector2:
	var best := Vector2.ZERO
	var most := -1.0
	for n in 8:
		var at := motes.places[rng.randi() % motes.places.size()]
		var sum := 0.0
		for i in motes.places.size():
			if motes.places[i].distance_to(at) < 170.0:
				sum += motes.weight(i)
		if sum > most:
			best = at
			most = sum
	return best


## Every combination of leads: [leads, motes, worth in motes of plain water, the same as the rules measure it].
static func all() -> Array[Array]:
	var rows: Array[Array] = []
	var plain: float = typical([]).worth
	for one: Array[int] in combinations():
		var played := typical(one)
		var rule := 1.0
		for kind in one:
			rule *= Balance.LEAD_CATCH[kind]
		rows.append([one, played.motes, played.worth / plain, played.worth / plain / rule])
	return rows


static func combinations() -> Array[Array]:
	var some: Array[Array] = [[] as Array[int]]
	for kind in 6:
		some.append([kind] as Array[int])
	for pool: int in [0, 1]:
		for kelp: int in [2, 3]:
			some.append([pool, kelp] as Array[int])
			for dark: int in [4, 5]:
				some.append([pool, kelp, dark] as Array[int])
	return some


static func name_of(leads: Array[int]) -> String:
	return " + ".join(leads.map(func(kind: int) -> String: return VERBS[kind])) if leads else "plain"
