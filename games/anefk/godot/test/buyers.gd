extends RefCounted
## Buyers with a plan against buyers without one, on several seeds: when the Kelp and the Dark open and the moon is
## full. A plan is only who shall lead each place; everything else is bought like the best income buyer does.
## Those with "molts" save for the next molt as well. They are far ahead with a plan or without, because whoever saves
## for one species at a time ends up with leaders anyway: only printed.

const Player := preload("res://test/player.gd")

const LONG: Array[int] = [Lead.SOW, Lead.STRING, Lead.ARC]
const RICH: Array[int] = [Lead.WARM, Lead.STAR, Lead.GIANT]
const MIXED: Array[int] = [Lead.SOW, Lead.STAR, Lead.ARC]

## name: [how it buys, its plan]
const WHO := {
	"dearest": [Player.Buys.DEAREST, []],
	"cheapest": [Player.Buys.CHEAPEST, []],
	"best income": [Player.Buys.INCOME, []],
	"sees molts": [Player.Buys.INCOME, []],
	"all long": [Player.Buys.PLAN, LONG],
	"all rich": [Player.Buys.PLAN, RICH],
	"mixed": [Player.Buys.PLAN, MIXED],
	"long, molts": [Player.Buys.PLAN, LONG],
	"rich, molts": [Player.Buys.PLAN, RICH],
}


## {name: [Kelp, Dark, moon]} in minutes, the mean of all seeds. Prints them.
static func compare(stays: bool, seeds: Array) -> Dictionary:
	print("\n== buying with and without a plan: ", "stays all the time" if stays else "looks in now and then", ", seeds ", seeds)
	var found := {}
	for name: String in WHO:
		var times: Array[Array] = [[], [], []]
		var last: Player
		for n in seeds.size():
			last = Player.new(stays)
			last.rng.seed = seeds[n]
			# visits come in blocks of 40 minutes: each seed begins elsewhere in one, or the mean would jump
			last.phase = 2400.0 * n / seeds.size() + fmod(seeds[n] * 7.0, 400.0)
			last.buys = WHO[name][0]
			last.far = name.contains("molts")
			last.plan.assign(WHO[name][1])
			while last.tide_at < 0.0 and last.time < 12.0 * 3600.0:
				last.step()
			for i in 3:
				times[i].append([last.opened[1], last.opened[2], last.tide_at if last.tide_at > 0.0 else 12.0 * 3600.0][i] / 60.0)
		var middle: Array[float] = []
		for list in times:
			middle.append(list.reduce(func(sum: float, one: float) -> float: return sum + one) / list.size())
		found[name] = middle
		print("  %-12s Kelp %3d, Dark %3d, moon %3d min (%s); shares %d/%d/%d, levels %s, molts %s" % [name, roundi(middle[0]), roundi(middle[1]), roundi(middle[2]),
			", ".join(times[2].map(func(one: float) -> String: return str(roundi(one)))),
			roundi(100.0 * last.pool.share_of(0)), roundi(100.0 * last.pool.share_of(2)), roundi(100.0 * last.pool.share_of(4)), last.pool.levels, last.pool.molts])
	return found
