extends SceneTree
const Climb := preload("../climb.gd")
const Ledger := preload("../ledger.gd")
const Duel := preload("../duel.gd")
const Luck := preload("../luck.gd")
const Book := preload("../book.gd")
var failed := false


func check(condition: bool, reason: String) -> void:
	if not condition:
		failed = true
		push_error(reason)


func _initialize() -> void:
	var stream := {"seed": 7919}
	for n in [69, 74, 37, 80, 24, 68]:
		check(Luck.roll(stream, 100) == n, "Classic seed stream changed")
	var r := Climb.begin("akane", 3, 7919)
	Climb.enter(r, "duel")
	var f: Dictionary = r.fight
	f.hand = ["slash", "parry", "dash"]
	check(Duel.play(r, 0) and not Duel.play(r, 0), "Card was spent twice")
	check(Duel.play(r, 1) and Duel.sealed(f), "Ordered seal failed")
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
