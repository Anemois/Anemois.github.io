extends RefCounted
## Minutes 3 to 20: how long a newcomer waits for the next thing they have never met. Only first times count: a wish that
## came true, a sight, a new kind of catch. Molts, repeats and "one more" don't.

const Player := preload("res://test/player.gd")

const FROM := 180.0
const LONGEST := 180.0
## the numbers were tuned on the first ones, never on the others
const TUNED: Array[int] = [11, 12, 13, 14, 15, 640]
const FRESH: Array[int] = [2, 505, 7001, 46368, 123456]


static func run(expect: Callable) -> void:
	print("\n== what is new until the Kelp: minutes, and the longest wait from minute 3 on")
	for seed_of in TUNED + FRESH:
		var player := play(seed_of, Player.Hands.NOW_AND_THEN)
		var gap := tell("now and then, seed %d" % seed_of, player)
		expect.call(gap <= LONGEST, "seed %d: %d s without anything new" % [seed_of, roundi(gap)])
		expect.call(player.opened[1] >= 900.0 and player.opened[1] <= 1200.0, "seed %d: the Kelp opens after %.1f min" % [seed_of, player.opened[1] / 60.0])
	# the tester caught far less than the simulated hand, and some only watch and buy: their Kelp comes after 21 and 24
	# minutes, so the end stretches a little
	for seed_of: int in [11, 640, 505, 7001]:
		for who: String in ["weak hand", "only watches"]:
			var player := play(seed_of, Player.Hands.NOW_AND_THEN if who == "weak hand" else Player.Hands.NEVER, 0.4, 0.5)
			var gap := tell("%s, seed %d" % [who, seed_of], player)
			expect.call(gap <= (LONGEST * 1.15 if who == "weak hand" else 420.0), "%s, seed %d: %d s without anything new" % [who, seed_of, roundi(gap)])


static func play(seed_of: int, hands: Player.Hands, skill := 0.66, ignores := 0.0) -> Player:
	var player := Player.new(true, hands)
	player.rng.seed = seed_of
	player.skill = skill
	player.ignores = ignores
	while player.opened[1] < 0.0 and player.time < 7200.0:
		player.step()
	return player


## Prints one row. Returns the longest wait.
static func tell(who: String, player: Player) -> float:
	var met := {}
	for one in player.milestones:
		if is_new(one[1]) and not met.has(one[1]):
			met[one[1]] = one[0]
	var last := FROM
	var worst := 0.0
	var words := ""
	for what: String in met:
		words += "  %.1f %s" % [met[what] / 60.0, what]
		if met[what] > last:
			worst = maxf(worst, met[what] - last)
			last = met[what]
	print("%-24s longest wait %.1f min |%s" % [who, worst / 60.0, words])
	return worst


## The first level of anything is new, a second one isn't.
static func is_new(what: String) -> bool:
	return not what.contains("molts") and not what.right(2) in [" 2", " 3", " 4"]
