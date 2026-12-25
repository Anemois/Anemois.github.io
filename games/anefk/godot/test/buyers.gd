extends RefCounted
## Buyers with a plan against buyers without one, on several seeds: when the Kelp and the Dark open and the moon is
## full. A plan is only who shall lead each place; everything else is bought like the best income buyer does.
## Those who see molts count the way to the next molt and the molt itself as one purchase.

const Player := preload("res://test/player.gd")

const LONG: Array[int] = [Lead.SOW, Lead.STRING, Lead.ARC]
const RICH: Array[int] = [Lead.WARM, Lead.STAR, Lead.GIANT]
const MIXED: Array[int] = [Lead.SOW, Lead.STAR, Lead.ARC]
const PLANS: Array[String] = ["all long", "all rich", "mixed"]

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
## Lazy ways to play, which no plan may lose against: any tile there is light for, never a molt before nothing else is left,
## only ever one species in each place. And one that does what the tip of a molt says.
const LAZY := {
	"anything": [Player.Buys.ANY, []],
	"shy of molts": [Player.Buys.SHY, []],
	"only long": [Player.Buys.ONE, LONG],
	"only rich": [Player.Buys.ONE, RICH],
	"reads the tip": [Player.Buys.TIP, []],
}
const GIVES_UP := 12.0 * 3600.0


## {name: [Kelp, Dark, moon, the longest wait in the first three hours without light for anything]} in minutes, the mean of all
## seeds (the wait: the worst). Prints them.
static func compare(stays: bool, seeds: Array, hands := Player.Hands.ALWAYS, who := WHO) -> Dictionary:
	print("\n== buying with and without a plan: ", "stays all the time" if stays else "looks in now and then", ", ",
		["no hand", "only golden light", "catches all the time"][hands], ", seeds ", seeds)
	var found := {}
	for name: String in who:
		var times: Array[Array] = [[], [], []]
		var last: Player
		var stuck: Array[float] = [0.0, 0.0]
		for n in seeds.size():
			last = Player.new(stays, hands)
			last.rng.seed = seeds[n]
			last.whims.seed = seeds[n] + 5
			# visits come in blocks of 40 minutes: each seed begins elsewhere in one, or the mean would jump
			last.phase = 2400.0 * n / seeds.size() + fmod(seeds[n] * 7.0, 400.0)
			last.buys = who[name][0]
			last.far = name.contains("molts") and last.buys < Player.Buys.TIP
			last.plan.assign(who[name][1])
			# all of them have the same company: test/company.gd compares who wants which
			last.wish = [Company.JELLY, Company.FRILL]
			while last.tide_at < 0.0 and last.time < GIVES_UP:
				last.step()
			for i in 3:
				times[i].append([last.opened[1], last.opened[2], last.tide_at if last.tide_at > 0.0 else GIVES_UP][i] / 60.0)
			if last.longest_stuck[0] > stuck[0]:
				stuck = last.longest_stuck
		var middle: Array[float] = []
		for list in times:
			middle.append(list.reduce(func(sum: float, one: float) -> float: return sum + one) / list.size())
		middle.append(stuck[0] / 60.0)
		found[name] = middle
		print("  %-13s Kelp %3d, Dark %3d, moon %3d min (%s); nothing to buy for %.1f min at %d; shares %d/%d/%d, levels %s, molts %s" % [name, roundi(middle[0]), roundi(middle[1]), roundi(middle[2]),
			", ".join(times[2].map(func(one: float) -> String: return str(roundi(one)))), stuck[0] / 60.0, roundi(stuck[1] / 60.0),
			roundi(100.0 * last.pool.share_of(0)), roundi(100.0 * last.pool.share_of(2)), roundi(100.0 * last.pool.share_of(4)), last.pool.levels, last.pool.molts])
	return found
