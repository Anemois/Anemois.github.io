extends SceneTree
## Judges the player's own gust on whole games of the bot. Slow, so not part of the tests:
##   godot --headless --path games/anetd/godot --script res://test/hands.gd -- 1001 1002     these seeds
## For every wave that a layout loses with nobody's hand on it: is it won when the gust is blown
##   ready    as soon as the first balloon is on the river, at the first one
##   dozen    as soon as a dozen are on the river, where they are thickest
## and by rules anybody can follow, always to the place that most towers reach:
##   last     when what has slipped past the last tower would cost all lives that are left (the screen pulses then)
##   half     when it would cost half of them
##   trap     when fewer have come by that place and not got away than a moment ago, or at the last moment
## Layouts come from the bot that never moves a tower and from the one that does, frozen as each wave begins.

const Games := preload("res://test/games.gd")
const Bot := preload("res://demo.gd")
const WAYS: Array[String] = ["ready", "dozen", "half", "last", "trap"]


var endless := false
var cost := 0


func _initialize() -> void:
	Games.strong()
	var sums := {}
	for seed in OS.get_cmdline_user_args():
		for moves in [false, true]:
			Bot.moves = 2
			var keep := range(4, Games.UNTIL)
			var game := Games.play(int(seed), moves, keep)
			var lost: Array[int] = []
			var won := {}
			for wave: int in game.saves:
				var wind := _wind(game.saves[wave], wave)
				if Games.wins_in(game.saves[wave], wave, wind):
					continue
				lost.append(wave)
				var costs := [leaked(game.saves[wave], wave, wind, "")]
				for way in WAYS:
					if blown(game.saves[wave], wave, wind, way):
						won[way] = won.get(way, []) + [wave]
					costs.append(leaked(game.saves[wave], wave, wind, way))
				if OS.get_environment("COSTS") != "":
					print("  wave %d would cost %s lives (untouched, %s)" % [wave, costs, ", ".join(WAYS)])
			var name := "moves" if moves else "still"
			print("hands seed %s %s: lost untouched %s; won by %s" % [seed, name, lost, won])
			for key: String in [name, "all"]:
				sums[key + " lost"] = sums.get(key + " lost", 0) + lost.size()
				for way in WAYS:
					sums["%s %s" % [key, way]] = sums.get("%s %s" % [key, way], 0) + won.get(way, []).size()
	print("hands sums: ", sums)
	quit()


## What the wave would cost with lives without end: by how much it is lost.
func leaked(save: String, wave: int, wind: Vector2, way: String) -> int:
	endless = true
	blown(save, wave, wind, way)
	endless = false
	return cost


func _wind(save: String, wave: int) -> Vector2:
	var battle := Battle.new()
	Save.unpack(save, battle)
	return battle.wind_of(wave)


## Fights the wave with a hand that follows the rule, looking ten times a second.
func blown(save: String, wave: int, wind: Vector2, way: String) -> bool:
	var battle := Battle.new()
	Save.unpack(save, battle)
	battle.forecast[wave] = wind
	battle.enter_wave(wave)
	battle.gold = 0
	if endless:
		battle.lives = 100000
	var steps := 0
	var from := -1.0
	var trap := 0.0
	var peak := 0
	cost = 0
	while true:
		battle.events.clear()
		battle.step()
		for event in battle.events:
			if event[0] == "leak":
				cost += event[2]
			if event[0] in ["lost", "clear"]:
				return event[0] == "clear"
		steps += 1
		if steps % 6 or battle.phase != Battle.Phase.FIGHT or not battle.breath or battle.balloons.is_empty():
			continue
		if from < 0.0:
			from = Gust.open_from(battle)
			trap = Gust.trap(battle)
		match way:
			"ready":
				var first := 0.0
				for b in battle.balloons:
					first = maxf(first, b.d)
				if first > 60.0:
					Gust.blow(battle, first - 1.0)
			"dozen":
				if battle.balloons.size() >= 12:
					Gust.blow(battle, thickest(battle, 0.0))
			"half", "last":
				if Gust.slipping(battle, from) + cost >= (Tuning.LIVES if way == "last" else Tuning.LIVES / 2):
					Gust.blow(battle, trap)
			"trap":
				var here := layers_at(battle, trap)
				peak = maxi(peak, here)
				if peak >= 10 and here < peak * 0.85 or Gust.slipping(battle, from) >= Tuning.LIVES - cost:
					Gust.blow(battle, trap)
	return false


## The middle of the stretch with the most layers in it, from this distance on.
static func thickest(battle: Battle, from: float) -> float:
	var best := from
	var most := 0
	for d in range(int(from), int(battle.route.length) - 100, 24):
		var layers := layers_at(battle, d)
		if layers > most:
			most = layers
			best = d
	return best


static func layers_at(battle: Battle, d: float) -> int:
	var layers := 0
	for b in Gust.caught(battle, d):
		layers += b.layers
	return layers
