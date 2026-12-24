extends SceneTree
## Judges whether the wind decides, on whole games of the bot with the strongest paths. Slow, so not part of the tests:
##   godot --headless --path games/anetd/godot --script res://test/judge.gd -- still 101     one game that never moves a tower
##   ... -- moves 101        the same game with towers moved for the wind
##   ... -- one 101          the same with at most one move a wave (and one more after a loss)
##   ... -- layouts 101      freezes layouts from both games and runs each in all 8 winds: how many of the lost ones
##                           a chosen move wins (one, two), and how many the lazy line (the two dearest crossed towers, nearest bit)
##   ... -- margin 101 still   how much tougher the balloons could be in each wind before the layout loses: the
##                           spread between its best and its worst wind is what the wind is worth
##   ... -- still 101 lance  Long lances instead of Flurries, which reach across the whole sky (with any of these)
##   ... -- places           waves 3 to 8 of a new game: a right and a wrong place close together, and what gets through
##   ... -- spots            how good the best spots are in their worst wind

const Bot := preload("res://demo.gd")
const Games := preload("res://test/games.gd")
const Places := preload("res://test/places.gd")


func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	if args[0] == "places":
		places()
		quit()
		return
	Games.strong()
	if "lance" in args:
		Bot.paths = Bot.STRONGEST.duplicate()
		Bot.paths.needler = [0]
	match args[0]:
		"spots":
			spots()
		"layouts":
			layouts(int(args[1]))
		"margin":
			margin(int(args[1]), args[2])
		_:
			Bot.moves = 1 if args[0] == "one" else 2
			var game := Games.play(int(args[1]), args[0] != "still")
			print("%s seed %s: %d losses, at most %d in a row, wave %d at %.1f min, %.2f moves a wave; lost in %s" % [
				args[0], " ".join(args.slice(1)), game.losses, game.in_a_row, game.wave, game.minutes, game.moves / float(game.wave), game.lost_in])
	quit()


func places() -> void:
	var saves := Places.newcomer(range(3, 9))
	for wave: int in saves:
		var battle := Battle.new()
		Save.unpack(saves[wave], battle)
		print("wave %d (%s), %d gold, %s; unmoved it loses %d" % [wave, " ".join(Waves.leads(wave)), battle.gold,
			" ".join(battle.towers.map(func(tower: Tower) -> String: return "%s%d@%d,%d" % [tower.kind, tower.level, tower.pos.x, tower.pos.y])),
			Places.fly(saves[wave], wave, -1, Vector2.ZERO)[0]])
		print("    ", Places.pair(saves[wave], wave))


func margin(luck: int, how: String) -> void:
	var game := Games.play(luck, how == "moves", [7, 11, 16, 23])
	for wave: int in game.saves:
		var found: Array[float] = []
		for way in 8:
			var wind := Vector2.from_angle(way * TAU / 8.0) * Wind.strength(wave)
			var low := 0.0
			var high := 6.0
			for i in 6:
				var middle := (low + high) / 2.0 if low > 0.0 else 2.0 ** (2 - i)
				if Games.wins_in(game.saves[wave], wave, wind, func(battle: Battle) -> void: battle.trial = middle):
					low = middle
				else:
					high = middle
			found.append(snappedf(low, 0.05))
		var again := Battle.new()
		Save.unpack(game.saves[wave], again)
		print("margin seed %d %s wave %d: %s, best / worst %.1f; %s" % [luck, how, wave, found, found.max() / maxf(found.min(), 0.05),
			" ".join(again.towers.map(func(tower: Tower) -> String: return "%s%d" % [tower.kind.left(1), tower.level]))])


func layouts(luck: int) -> void:
	for moves in [false, true]:
		var keep: Array = [6 + luck % 4, 15 + luck % 5] if not moves else [10 + luck % 5, 20 + luck % 6]
		keep = keep.map(func(wave: int) -> int: return mini(wave, Games.UNTIL - 1))
		var game := Games.play(luck, moves, keep)
		for wave: int in game.saves:
			var lost: Array[int] = []
			var saved := 0
			var twice := 0
			var lazy := 0
			for way in 8:
				var wind := Vector2.from_angle(way * TAU / 8.0) * Wind.strength(wave)
				if not Games.wins_in(game.saves[wave], wave, wind):
					lost.append(way)
					saved += int(Games.can_be_saved(game.saves[wave], wave, wind))
					twice += int(Games.can_be_saved(game.saves[wave], wave, wind, 2))
					lazy += int(Games.lazily(game.saves[wave], wave, wind))
			print("layout seed %d %s wave %d (%s): loses in %d of 8 %s, won after one chosen move %d, after two %d, after two lazy ones %d" % [
				luck, "moves" if moves else "still", wave, " ".join(Waves.leads(wave)), lost.size(), lost, saved, twice, lazy])


## For a plain reach: the best place in each wind, and the place that is best in its worst wind.
func spots() -> void:
	for force: float in [0.5, 0.8, 1.0]:
		var routes: Array[Route] = []
		for way in 8:
			routes.append(Route.new(Vector2.from_angle(way * TAU / 8.0) * force))
		for reach: float in [98.0, 120.0, 140.0]:
			var tops := [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
			var steady := 0.0
			var where := Vector2.ZERO
			var mean := 0.0
			for x in range(40, int(Tuning.BUILD_AREA.end.x), 30):
				for y in range(110, 600, 30):
					var least := INF
					var sum := 0.0
					for way in 8:
						var air := routes[way].air_in(Vector2(x, y), reach, 2)
						tops[way] = maxf(tops[way], air)
						least = minf(least, air)
						sum += air / 8.0
					mean = maxf(mean, sum)
					if least > steady:
						steady = least
						where = Vector2(x, y)
			print("force %.1f reach %d: best in each wind %s, best on average %d, steadiest %d at %s" % [
				force, reach, tops.map(func(top: float) -> int: return int(top)), mean, steady, where])
