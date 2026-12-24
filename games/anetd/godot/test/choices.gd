extends SceneTree
## Judges whether ships, the rise and a loss are real choices, on whole games of the bot. Slow, so not part of the tests:
##   godot --headless --path games/anetd/godot --script res://test/choices.gd -- ships 951 952   every offer in these games:
##                           which ship is best, and what the best paid one and the one chosen by the towers bring
##   ... -- rise 951 952 [lone close]   with every pennant: how much tougher balloons the old layout stands > one built for the pennant,
##                           then the same two without the pennant, and where the towers stand
##   ... -- losing 951 952   an hour of losing one wave in four ways, against five minutes of good play

const Games := preload("res://test/games.gd")
const Choosing := preload("res://test/choosing.gd")


func _initialize() -> void:
	var args := OS.get_cmdline_user_args()
	var names := Array(args.slice(1)).filter(func(text: String) -> bool: return not text.is_valid_int())
	var seeds: Array = Array(args.slice(1)).filter(func(text: String) -> bool: return text.is_valid_int()).map(func(text: String) -> int: return int(text))
	match args[0]:
		"ships":
			ships(seeds)
		"losing":
			losing(seeds)
		"rise":
			rise(seeds, names if names else Pennants.LIST.keys())
	quit()


func rise(seeds: Array, names: Array) -> void:
	var had := {}
	for luck: int in seeds:
		had[luck] = Choosing.layout(Choosing.before_rise(luck))
	for pennant: String in names:
		var with := 0.0
		var without := 0.0
		var line := ""
		var shapes := ""
		for luck: int in seeds:
			var found := Choosing.rise_margins(luck, pennant, had[luck])
			var sums: Array = found[0]
			with += log(maxf(sums[1], 0.02) / maxf(sums[0], 0.02)) / seeds.size()
			without += log(maxf(sums[3], 0.02) / maxf(sums[2], 0.02)) / seeds.size()
			line += "  %d: %.2f > %.2f, %.2f > %.2f" % [luck, sums[0], sums[1], sums[2], sums[3]]
			if shapes == "":
				shapes = "%s > %s" % [Choosing.shape(luck, pennant, found[1]), Choosing.shape(luck, pennant, found[2])]
		print("rise %s: the pennant's layout stands x%.2f, without the pennant x%.2f;%s; %s" % [pennant, exp(with), exp(without), line, shapes])


func ships(seeds: Array) -> void:
	var best := {}
	var offered := {}
	var sums := {"best": 0.0, "paid": 0.0, "towers": 0.0, "mean": 0.0}
	var count := 0
	for luck: int in seeds:
		for offer: Dictionary in Choosing.offers(luck):
			var battle := Battle.new()
			Save.unpack(offer.save, battle)
			var found := Choosing.try_ships(offer.save, luck)
			var gains := found.map(func(one: Array) -> float: return one[0])
			var top := gains.find(gains.max())
			var pays := battle.ships.map(func(ship: Dictionary) -> float: return Choosing.paid(battle, ship))
			var fits := battle.ships.map(func(ship: Dictionary) -> float: return Choosing.fits(battle, ship))
			var line := ""
			for i in 3:
				var ship := battle.ships[i]
				offered[ship.course] = offered.get(ship.course, 0) + 1
				line += "  %s%s+%s %d (%.1f lost, says %d, fits %d)" % ["*" if i == top else "", ship.course, ship.cargo, gains[i], found[i][1], pays[i], fits[i]]
			best[battle.ships[top].course] = best.get(battle.ships[top].course, 0) + 1
			count += 1
			sums.best += 1.0
			sums.paid += gains[pays.find(pays.max())] / gains[top]
			sums.towers += gains[fits.find(fits.max())] / gains[top]
			sums.mean += (gains[0] + gains[1] + gains[2]) / 3.0 / gains[top]
			print("offer seed %d wave %d:%s" % [luck, offer.wave, line])
	print("ships %s: %d offers, best %s, offered %s; of the best ship's gold the best paid one brings %.1f%%, the one chosen by the towers %.1f%%, any %.1f%%" % [
		seeds, count, best, offered, 100.0 * sums.paid / count, 100.0 * sums.towers / count, 100.0 * sums.mean / count])


func losing(seeds: Array) -> void:
	for luck: int in seeds:
		for wave: int in [6, 12, 19]:
			Choosing.harbour(luck)
			var battle := Games.start(luck)
			Choosing.play_to(battle, wave)
			var save := Save.pack(battle, {})
			var line := ""
			for way: String in ["sell", "few", "reload", "call"]:
				var lost := Choosing.lose_on_purpose(save, 60.0, way)
				line += "  %s %d (%d losses%s)" % [way, lost.gold, lost.losses, "" if lost.wave == lost.from else ", now wave %d" % lost.wave]
			print("losing seed %d wave %d: five good minutes %d; an hour of losing%s" % [luck, wave, Choosing.play_well(save, 5.0), line])
