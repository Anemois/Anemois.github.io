extends RefCounted
## Tests of what the player's hand does in a wave: the gust and the early call. Called by run.gd.

const Hand := preload("res://hand.gd")

## Set by run.gd: its own expect and arena.
var expect: Callable
var arena: Callable


func all() -> void:
	gust()
	hand()
	calling()
	calling_next()


func gust() -> void:
	var battle: Battle = arena.call(6)
	var near := battle._spawn("plain", 1, 300.0)
	var far := battle._spawn("plain", 1, 1000.0)
	var ship := battle._spawn("airship", 1, 1000.0)
	expect.call(Gust.blow(battle, battle.route.length - 5.0) == 0 and battle.breath, "a gust into empty air costs the breath")
	expect.call(Gust.blow(battle, 400.0) == 2 and not battle.breath, "the gust catches the wrong ones")
	_run(battle, 2.0)
	expect.call(far.d > 390.0 and far.d < 480.0, "carried back to %.0f, not 400" % far.d)
	expect.call(near.d < 390.0, "what is above the place was moved")
	expect.call(ship.d > 700.0 and ship.d < 1000.0, "the airship is at %.0f" % ship.d)
	battle.balloons.erase(ship)
	expect.call(far.tumbling, "it does not tumble where it was set down")
	expect.call(Gust.blow(battle, 100.0) == 0, "a second gust in the same wave")
	_run(battle, Gust.STILL)
	expect.call(not far.tumbling and far.d > 480.0, "the still air never ends")
	# plates hang open while it tumbles
	var plated := battle._spawn("plated", 3, 900.0)
	battle.breath = true
	Gust.blow(battle, 500.0)
	_run(battle, 2.0)
	battle.hurt(plated, 0.1, false)
	expect.call(plated.armour <= 0.0, "plates stay shut in the gust")
	battle.enter_wave(7)
	expect.call(battle.breath and battle.still_left <= 0.0, "no new breath with the new wave")


func hand() -> void:
	var battle: Battle = arena.call(6)
	var hold := Hand.new()
	hold.battle = battle
	battle._spawn("plain", 1, 900.0)
	var spot := battle.route.at(500.0)
	# a click, then a press that strays, then one that is taken back
	hold.press(spot)
	hold.update(0.05, spot)
	hold.release()
	hold.press(spot)
	hold.update(0.5, spot)
	expect.call(hold.aim > 450.0 and hold.aim < 550.0, "the hand aims at %.0f" % hold.aim)
	hold.update(0.1, spot + Vector2(0, 5000))
	hold.release()
	hold.press(spot)
	hold.update(0.5, spot)
	hold.cancel()
	hold.release()
	expect.call(battle.breath, "a click or a cancelled aim costs the breath")
	hold.press(spot)
	hold.update(0.5, spot)
	hold.release()
	expect.call(not battle.breath and not hold.busy(), "letting go does not blow")


func calling() -> void:
	var battle := Battle.new()
	battle.enter_wave(5)
	battle.add_tower("needler", Vector2(300, 300))
	battle.enter_wave(6)
	var pay := battle.call_pay()
	var gold := battle.gold
	expect.call(battle.can_call() and battle.call_early() == pay and battle.gold == gold + pay, "the call does not pay what it says")
	expect.call(battle.call_early() == 0, "one wave called twice")
	expect.call(pay * 8 < battle.usual(), "calling pays too much: %d" % pay)
	var steps := 0
	while battle.phase == Battle.Phase.BREAK:
		battle.step()
		steps += 1
	expect.call(steps > 90 and steps < 150, "a called wave comes after %d steps" % steps)
	expect.call(battle.wind == battle.wind_of(6), "a called wave flies in another wave's wind")
	battle.tries = 1
	battle.enter_wave(6)
	expect.call(not battle.can_call(), "calling after a loss pays")
	# saved in the middle of a called wave: the same wave again, with its breath
	var again := Battle.new()
	battle.breath = false
	Save.unpack(Save.pack(battle, {}), again)
	expect.call(again.wave == 6 and again.breath, "a save loses the wave or the breath")


func calling_next() -> void:
	var battle: Battle = arena.call(6)
	battle.add_tower("needler", Vector2(300, 300))
	expect.call(not battle.call_next(), "called before all of the wave was in the sky")
	battle._spawns = []
	var slow := battle._spawn("plain", 5, 700.0)
	battle.lives = 9
	battle.tries = 1
	var pay := battle.next_pay()
	var gold := battle.gold
	expect.call(battle.call_next() and battle.wave == 7 and battle.lives == 9 and slow in battle.balloons, "the call loses balloons or mends the harbour")
	expect.call(battle.gold == gold, "paid before they are down")
	expect.call(JSON.parse_string(Save.pack(battle, {})).wave == 6, "a save skips the wave left behind")
	while battle.phase == Battle.Phase.BREAK:
		battle.step()
	expect.call(battle.wind == battle.wind_of(7) and slow.d > 700.0 * 0.6, "the called wave flies in another wind")
	battle.hurt(slow, 1e6, false)
	battle.step()
	expect.call(battle.behind.is_empty() and battle.wave == 7 and battle.gold >= gold + pay + Tuning.clear_bonus(6), "the call does not pay what it says")
	# lost before they are down: back to their wave, with its tries
	battle = arena.call(6)
	battle.add_tower("needler", Vector2(300, 300))
	battle._spawns = []
	battle.tries = 1
	battle._spawn("plain", 5, battle.route.length - 20.0)
	battle.lives = 3
	gold = battle.gold
	battle.call_next()
	_run(battle, 2.0)
	expect.call(battle.wave == 6 and battle.tries == 2 and battle.lives == battle.most_lives() and battle.behind.is_empty(), "a lost call goes to wave %d" % battle.wave)
	expect.call(battle.gold == gold + Tuning.comfort(6, 2), "a lost call pays")


func _run(battle: Battle, seconds: float) -> void:
	for i in int(seconds * 60.0):
		battle.step()
