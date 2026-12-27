extends SceneTree
## Three harbours of equal gold, each built around another pair (rules/carry.gd), at wave 20 in several winds.
## Each is placed anew for every wind by a small search. Slow, so not part of the tests:
##   godot --headless --path games/anetd/godot --script res://test/harbours.gd -- 0 2 4 6        these of the 8 winds
##   ... -- 0 2 4 6 tries 40        a longer search (24 tries by default, about a minute a wind)
## Prints how much tougher than usual the balloons could be before each one loses: from 1 on it wins the wave.

const WAVE := 20
## The places are sought against balloons this much tougher, or many would do.
const SOUGHT := 1.6
const STEPS: Array[float] = [0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.7, 2.0, 2.4, 2.8, 3.4, 4.0, 5.0]
const HARBOURS := {
	"live": [["needler", 1, 3], ["needler", 1, 2], ["needler", 0, 1], ["lantern", 1, 2], ["lantern", 0, 2], ["lantern", 0, 1], ["needler", 1, 2], ["needler", 1, 1]],
	"ride": [["bellows", 0, 1], ["bellows", 0, 1], ["bellows", 1, 1], ["needler", 0, 3], ["needler", 0, 1], ["needler", 0, 1], ["needler", 1, 3]],
	"thunder": [["mortar", 0, 2], ["mortar", 0, 2], ["mortar", 1, 1], ["mortar", 0, 2], ["mortar", 0, 1], ["lantern", 0, 2], ["lantern", 0, 2]],
}

var _random := RandomNumberGenerator.new()


func _initialize() -> void:
	var args := Array(OS.get_cmdline_user_args())
	var tries := 24
	if "tries" in args:
		tries = int(args[args.find("tries") + 1])
		args = args.slice(0, args.find("tries"))
	for name: String in HARBOURS:
		print("%s: %d gold" % [name, _gold(HARBOURS[name])])
	for way: String in args:
		var wind := Vector2.from_angle(int(way) * TAU / 8.0) * Wind.strength(WAVE)
		var holds := {}
		for name: String in HARBOURS:
			_random.seed = 7 + int(way)
			holds[name] = _best(HARBOURS[name], wind, tries)
		var best: String = holds.keys().reduce(func(a: String, b: String) -> String: return a if holds[a] >= holds[b] else b)
		print("wind %s: %s, best %s" % [way, "  ".join(holds.keys().map(func(name: String) -> String:
			return "%s %s (%.1f)" % [name, "wins" if holds[name] >= 1.0 else "FALLS", holds[name]])), best])
	quit()


func _gold(crew: Array) -> int:
	var sum := 0
	for entry: Array in crew:
		sum += Tuning.TOWERS[entry[0]].cost
		for i in entry[2]:
			sum += Tuning.TOWERS[entry[0]].paths[entry[1]].levels[i].cost
	return sum


## How tough balloons it holds: random clusters along the river first, then small changes to the best one.
func _best(crew: Array, wind: Vector2, tries: int) -> float:
	var route := Route.new(wind)
	var best := 1 << 30
	var kept: Array[Vector2] = []
	for i in tries:
		var spots: Array[Vector2] = []
		var middle := _random.randf_range(300.0, route.length - 450.0)
		for k in crew.size():
			if i < tries / 2:
				var lean := wind * float(Tuning.stats(crew[k][0], crew[k][1], crew[k][2]).drift)
				spots.append(route.at(middle + _random.randf_range(-190.0, 190.0), _random.randf_range(45.0, 115.0) * (1.0 if _random.randf() < 0.5 else -1.0)) - lean)
			else:
				spots.append(kept[k] + Vector2(_random.randfn(0.0, 40.0), _random.randfn(0.0, 40.0)) * float(_random.randf() < 0.5))
		var lost := _fly(crew, spots, wind, SOUGHT, best)
		if lost < best:
			best = lost
			kept = spots
		if best == 0:
			break
	var holds := 0.0
	for tough in STEPS:
		if _fly(crew, kept, wind, tough, Tuning.LIVES) >= Tuning.LIVES:
			break
		holds = tough
	return holds


## The lives this layout loses, or as soon as it is that many: enough.
func _fly(crew: Array, spots: Array[Vector2], wind: Vector2, tough: float, enough: int) -> int:
	var battle := Battle.new()
	battle.trial = tough
	battle.forecast = {WAVE: wind, WAVE + 1: wind}
	battle.enter_wave(WAVE)
	for k in crew.size():
		battle.add_tower(crew[k][0], battle.nearest_free(spots[k]), crew[k][1], crew[k][2])
	battle._start_fight()
	var lost := 0
	while battle.time < 200.0 and lost < enough:
		battle.lives = 1000
		battle.step()
		for event in battle.events:
			if event[0] == "leak":
				lost += event[2]
			elif event[0] == "clear":
				return lost
		battle.events.clear()
	return lost
