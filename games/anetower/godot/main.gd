extends "canvas.gd"
## The controller routes input, snapshots a committed action for playback,
## and checkpoints the result. Scenes never change campaign state.
const Pocket := preload("pocket.gd")
const Duet := preload("duet.gd")
const Reader := preload("reader.gd")
const Rounds := preload("rounds.gd")
const Ink := preload("ink.gd")
const Lamps := preload("lamps.gd")
const Stage := preload("stage.gd")
const Library := preload("library.gd")
const Overlay := preload("overlay.gd")
const Climb := preload("climb.gd")
const Ledger := preload("ledger.gd")
const Chime := preload("chime.gd")
const Pact := preload("pact.gd")
const Clockflower := preload("clockflower.gd")
const Letter := preload("letter.gd")
const Snare := preload("snare.gd")
const Chorus := preload("chorus.gd")
const Watch := preload("watch.gd")
const Postcards := preload("postcards.gd")
const Breakfast := preload("breakfast.gd")

var ledger := Ledger.new()
var chime := Chime.new()
var run: Dictionary = {}
var selected := 0
var tier := 1
var panel := ""
var page := 0
var marked := -1
var motion := ""
var before: Dictionary = {}
var progress := 0.0
var damage := 0


func _ready() -> void:
	setup()
	add_child(chime)
	ledger.restore()
	if not ledger.record.run.is_empty():
		tier = ledger.record.run.tier
		selected = Book.HEROES.keys().find(ledger.record.run.hero)


func _process(delta: float) -> void:
	clock += delta
	if motion:
		var last := progress
		var long_move := motion in Stage.FOE_MOVES or motion in ["borrow", "partner", "tend", "deliver", "free_hound", "escort"]
		var duration := .76 if long_move else .54
		if motion == "reunite":
			duration = 1.25
		progress += delta * (2.0 if ledger.record.fast else 1.0) / duration
		if last < Stage.CONTACT and progress >= Stage.CONTACT and ledger.record.sound:
			chime.ring({"enemy": 147, "intercept": 147, "skill": 880, "give": 659, "bell": 659, "plant": 784}.get(motion, 330))
		if progress >= 1.0:
			motion = ""
			before = {}
	queue_redraw()


func guests() -> Array:
	return ledger.album() if run.is_empty() else Postcards.guests(run)


func _draw() -> void:
	zones.clear()
	if panel == "breakfast":
		Breakfast.show(self, guests(), marked, ledger.selected_guest(), Book.HEROES.keys()[selected], run.is_empty())
	elif run.is_empty():
		Library.title(self, ledger, selected, tier)
	else:
		if motion or run.screen == "battle":
			var view := before if motion and progress < Stage.CONTACT else run
			if run.fight.is_empty() or motion in ["erase", "save"]:
				view = before
			var echo: bool = motion in ["strike", "ward", "assist"] and run.fight.get("echoed", false) and not before.fight.get("echoed", false)
			Stage.draw(self, view, motion, progress, damage, echo)
		else:
			Library.journey(self, run)
		if run.screen not in ["won", "lost"]:
			Overlay.toolbar(self, run, ledger.record)
	if panel and panel != "breakfast":
		var hero: String = Book.HEROES.keys()[selected] if run.is_empty() else run.hero
		Overlay.show(self, panel, run, page, hero, marked)
	if not ledger.writable:
		center("Save unavailable   /   playing in memory", 640, 711, 18, RED)
	Input.set_default_cursor_shape(Input.CURSOR_POINTING_HAND if hit(pointer) and not motion else Input.CURSOR_ARROW)


func hit(at: Vector2) -> String:
	for action in zones:
		if zones[action].has_point(at):
			return action
	return ""


func _input(event: InputEvent) -> void:
	if event is InputEventMouseMotion:
		pointer = event.position
	if motion:
		return
	var action := ""
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		action = hit(event.position)
	if event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_ESCAPE: action = "back" if panel else "home"
			KEY_A: action = "partner"
			KEY_B: action = "back" if panel == "bird" else "bird"
			KEY_R: action = "back" if panel == "pocket" else "pocket"
			KEY_L:
				action = "back" if panel == "lamps" else "lamps"
				if "tend" in zones:
					action = "tend"
				elif panel == "letter" or "letter" in zones:
					action = "back" if panel == "letter" else "letter"
			KEY_D: action = "back" if panel else "deck"
			KEY_E: action = "end"
			KEY_Q: action = "skill"
			KEY_F:
				action = "give"
				if "cover" in zones:
					action = "cover"
				elif "sow" in zones:
					action = "sow"
				elif "harvest" in zones:
					action = "harvest"
				elif panel == "sow":
					action = "back"
			KEY_1, KEY_2, KEY_3, KEY_4, KEY_5:
				var choice: String = {"sow": "plant", "lamps": "signal", "pocket": "reserve", "letter": "stamp"}.get(panel, "card")
				action = "%s:%d" % [choice, event.keycode - KEY_1]
				if panel == "bird" and event.keycode == KEY_1:
					action = "borrow"
	if action in zones:
		zones.clear()
		dispatch(action)


func dispatch(action: String) -> void:
	if ledger.record.sound:
		chime.ring(494)
	var command := action.get_slice(":", 0)
	var index := action.get_slice(":", 1).to_int()
	match command:
		"begin", "replace":
			if command == "begin" and not ledger.record.run.is_empty():
				panel = "confirm"
				return
			panel = ""
			run = Climb.begin(Book.HEROES.keys()[selected], tier, randi(), ledger.clears() > 0, ledger.selected_guest())
			ledger.record.run = run
		"resume": run = ledger.record.run
		"home":
			run = {}
			panel = ""
		"breakfast":
			panel = action
			marked = maxi(0, guests().find(ledger.selected_guest()))
			return
		"pack": ledger.select_guest(guests()[marked])
		"unpack": ledger.select_guest("")
		"help", "deck", "edit", "sow", "lamps", "bindery", "pocket", "bird", "letter":
			marked = -1
			page = 0
			panel = action
			return
		"back":
			panel = ""
			return
		"next":
			page += 1
			return
		"prev":
			page -= 1
			return
		"mark":
			marked = index
			return
		"sew":
			if Pocket.sew(run, marked):
				panel = ""
		"undo": Pocket.undo(run)
		"sound": ledger.record.sound = not ledger.record.sound
		"fast": ledger.record.fast = not ledger.record.fast
		"lend": Climb.lend(run)
		"leave": Climb.leave(run)
		"hero":
			selected = index
			return
		"tier":
			tier = index
			return
		"train": Climb.train(run, index)
		"moth": Climb.follow_moth(run)
		"watch": Climb.take_watch(run)
		"pick": Climb.choose(run, index)
		"modify":
			panel = ""
			Climb.edit(run, index)
		"save_page": fight("end", index)
		"tend", "partner", "borrow", "signal", "plant", "harvest", "card", "reserve", "end", "cover", "skill", "give", "stamp": fight(command, index)
	ledger.finish()
	ledger.save()


func fight(action: String, index: int) -> void:
	before = run.duplicate(true)
	progress = 0.0
	match action:
		"stamp":
			if Letter.stamp(run, index):
				panel = ""
				motion = "deliver" if Letter.delivered(run.fight) else "stamp"
		"tend":
			if Rounds.light(run):
				motion = "tend"
		"partner":
			if Duet.call_partner(run):
				motion = "partner"
		"borrow":
			if Duel.borrow(run):
				panel = ""
				motion = "borrow"
		"signal":
			if Lamps.light(run, index):
				panel = ""
				motion = "shelter" if Duel.sheltered(run.fight) else "relight"
		"give":
			if Pact.give(run):
				motion = "escort" if Watch.active(run.fight) else "give"
		"skill":
			if Duel.skill(run):
				motion = "bell" if Duel.rings(before.fight) else "skill"
		"end", "cover":
			motion = "intercept" if Duel.sheltered(run.fight) else "enemy"
			if action == "end" and run.fight.foe == Ink.FOE:
				motion = "erase" if Duel.through(run.fight) else "save"
			Duel.end_turn(run, action == "cover")
			if run.fight.foe == Reader.FOE and run.fight.hp <= 0:
				motion = "strike"
		"plant":
			panel = ""
			if Clockflower.plant(run, index):
				motion = "plant"
		"card", "harvest", "reserve":
			var reserve := action == "reserve"
			var played := Duel.harvest(run) if action == "harvest" else Duel.play(run, index, reserve)
			if played:
				panel = ""
				var id: String = run.fight.pocket_used if reserve else run.fight.discard.back()
				var suit: String = Book.card(id).suit
				motion = "strike" if suit == "Strike" else "ward"
				if Snare.aims(before.fight, suit):
					motion = "free_hound" if Snare.freed(run.fight) else "cut"
				elif run.fight.get("assisted", false) and not before.fight.get("assisted", false):
					motion = "assist"
	damage = before.hp - run.hp if motion in Stage.FOE_MOVES else before.fight.hp - run.fight.hp
	if Chorus.reunited(run):
		motion = "reunite"
	Climb.resolve(run)
