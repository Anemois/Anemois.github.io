extends SceneTree
const Climb := preload("../climb.gd")
const Ledger := preload("../ledger.gd")
const Duel := preload("../duel.gd")
const Luck := preload("../luck.gd")
const Book := preload("../book.gd")
const Pact := preload("../pact.gd")
var failed := false


func check(condition: bool, reason: String) -> void:
	if not condition:
		failed = true
		push_error(reason)


func peaceful_climb() -> void:
	var r := Climb.begin("akane", 1, 7919)
	for floor_number in [10, 20, 30]:
		r.floor = floor_number
		Climb.route(r)
		Climb.enter(r, "warden")
		var foe: String = r.fight.foe
		for turn in Pact.goal(foe):
			var f: Dictionary = r.fight
			check(not Pact.give(r), "Free offering")
			# Isolate the exchange from draw order. Three cards allow either seal.
			f.hand = ["parry", "slash", "dash"]
			var ward_first: bool = f.seal[0] == "Ward"
			Duel.play(r, 0 if ward_first else 1)
			Duel.play(r, 1 if ward_first else 0)
			Duel.play(r, 2)
			check(Pact.give(r), "Valid offering refused")
			match foe:
				"kitsune": check(f.block == 1, "Unpaid road light")
				"archivist": check(f.energy == 0, "Unpaid hour")
				"empress": check(f.combo == 0 and not Duel.skill(r), "Skill reused")
			r = bytes_to_var(var_to_bytes(r))
			check(Pact.given(r.fight) and not Pact.give(r), "Offered twice after reload")
			check(r.fight.hp > 0, "Peace test defeated a warden by damage")
			Climb.resolve(r)
			if r.screen == "battle":
				Duel.end_turn(r)
				Climb.resolve(r)
		check(r.screen == ("won" if floor_number == 30 else "chapter"), "Peace did not resolve")
		if r.screen == "chapter":
			Climb.choose(r, 0)
	check(r.get("friends", []) == Book.WARDENS, "Lost companions")
	var ledger := Ledger.new()
	ledger.record.run = r
	ledger.finish()
	ledger.finish()
	check(ledger.record.wins == 1 and ledger.unlocked() == 2, "Peaceful clear counted incorrectly")


func _initialize() -> void:
	peaceful_climb()
	var stream := {"seed": 7919}
	for n in [69, 74, 37, 80, 24, 68]:
		check(Luck.roll(stream, 100) == n, "Classic seed stream changed")
	var r := Climb.begin("akane", 3, 7919)
	Climb.enter(r, "duel")
	var f: Dictionary = r.fight
	f.hand = ["slash", "parry", "dash"]
	check(Duel.play(r, 0) and not Duel.play(r, 0), "Card was spent twice")
	check(Duel.play(r, 1) and Duel.sealed(f), "Ordered seal failed")
	check(not Pact.give(r), "Made peace with an ordinary foe")
	check(Duel.play(r, 2) and Duel.skill(r) and not Duel.skill(r), "Iaido frequency")
	var copy: Dictionary = bytes_to_var(var_to_bytes(r))
	Duel.end_turn(r)
	Duel.end_turn(copy)
	check(r == copy, "Restored deal changed")

	for tier in [1, 2, 3]:
		var book := Ledger.new()
		book.record.legacy = tier - 1
		check(book.unlocked() == tier, "Legacy clears")
		r = Climb.begin("shiro", tier, 7919)
		book.record.run = r
		for floor_number in [10, 20, 30]:
			r.floor = floor_number
			Climb.route(r)
			Climb.enter(r, "warden")
			check(r.fight.seal.size() == (3 if tier == 3 else 2), "Warden seal length")
			check(r.fight.block == 5 * r.wing, "Shelter did not stack")
			r.fight.hp = 0
			Climb.resolve(r)
			if floor_number < 30:
				Climb.choose(r, 0)
				check(r.screen == "route" and r.floor == floor_number + 1, "Chapter choice")
		book.finish()
		book.finish()
		check(book.record.wins == 1 and book.unlocked() == mini(3, tier + 1), "Double credit or wrong cap")
		book.record.run = Climb.begin("veria", 1, 1)
		book.record.run.screen = "won"
		book.finish()
		check(book.record.wins == 1, "Partial run credited")
		book.record.run = Climb.begin("veria", 1, 1)
		Climb.enter(book.record.run, "duel")
		book.record.run.hp = 0
		Climb.resolve(book.record.run)
		book.finish()
		check(book.record.wins == 1, "Defeat credited")
	quit(1 if failed else 0)
