class_name Plain
extends RefCounted
## What a level does, as one plain number: worked out from its stats, so that it can't say something else than the rules.
## The words around it are in tuning.gd ("count" names the number, "unit" and "words" follow it).

## A lance grows harder with this many balloons at most (Arms._pierce).
const GROWS := 8


## pace: how fast a plain balloon flies now, for what is thrown back along the river.
static func number(kind: String, path: int, level: int, pace := Tuning.LAYER_SPEED[2]) -> float:
	var stats := Tuning.stats(kind, path, level)
	match Tuning.TOWERS[kind].paths[path].levels[level - 1].count:
		"grow":
			return 1.0 + stats.grow * GROWS / stats.damage
		"drag":
			return _set_back(stats.drag, pace)
		"spin":
			return 1.0 + stats.spin
		"slow":
			return 1.0 - stats.slow
		"fling":
			# being held has tired them, see Arms.move_whirls
			return _set_back(stats.fling / (1.0 + 0.35 * 0.8 * stats.whirl_time), pace)
		"fence_damage":
			return stats.fence_damage / stats.damage
		"beam":
			return Tuning.LIT_MORE
		"damage":
			return stats.damage / Tuning.TOWERS[kind].base.damage
		"feeds":
			return stats.ember_time + Arms.FED_TIME * Arms.FED_MOST
		var name:
			return stats[name]


## How much later a balloon comes that is blown back this far: the way it has to fly again,
## and the moment in which the blow lets it make no way (Battle._move_balloons).
static func _set_back(far: float, pace: float) -> float:
	return far / pace + 0.2 * log(far * 5.0 / 120.0) + 0.2


## The same, as it stands on the screen: 8, 6x, 40% or 1.8 s.
static func written(kind: String, path: int, level: int, pace := Tuning.LAYER_SPEED[2]) -> String:
	var worth := number(kind, path, level, pace)
	match Tuning.TOWERS[kind].paths[path].levels[level - 1].count:
		"grow", "spin", "fence_damage", "beam", "damage":
			return "%dx" % roundi(worth)
		"slow", "share", "haste":
			return "%d%%" % roundi(worth * 100.0)
		"drag", "fling", "chill", "freeze", "whirl_time", "ember_time", "feeds":
			return ("%d s" % roundi(worth)) if worth >= 3.0 or is_equal_approx(worth, roundf(worth)) else "%.1f s" % worth
	return str(roundi(worth))


## How fast a plain balloon flies in this wave.
static func pace(battle: Battle) -> float:
	return Tuning.LAYER_SPEED[2] * Ascent.hurry(battle.wave, battle.summit)
