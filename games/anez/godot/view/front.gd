class_name Front
extends RefCounted
## The first screen and the last one, drawn on the Hud: where a run can go on, how far one has come, and the friend
## whose luck this is. (The screen after the bus is fork.gd.)

const COLUMN := 410.0


static func title(hud: Hud) -> void:
	var size := hud.size
	hud.draw_rect(Rect2(0, 0, 520, size.y), Color(0.02, 0.02, 0.05, 0.66))
	hud.stripes(Rect2(520, 0, 14, size.y))
	var x := 56.0
	hud.write("ANEZ", Vector2(x - 6, 150), 160, Hud.AMBER)
	hud.write("KEEP THE LIGHTS ON FOR THREE NIGHTS,", Vector2(x, 190), 27)
	hud.write("RUN FOR THE BUS, AND SEE HOW FAR YOU GET.", Vector2(x, 220), 24)
	var rows := [["WASD", "WALK"], ["LEFT CLICK", "SHOOT / BUILD BY DAY"], ["RIGHT CLICK", "SHOVE THEM, LAMPS, HYDRANTS"], ["F  1  2  WHEEL", "SHOTGUN / QUIET NAIL GUN"], ["Q", "THROW A FIRECRACKER"], ["R", "TURN A BARRICADE"], ["E", "SPILL PETROL / HAMMER / HELP UP"], ["ENTER  ESC", "START THE NIGHT / PAUSE"]]
	for i in rows.size():
		var y := 258.0 + i * 26.5
		hud.write(rows[i][0], Vector2(x + 142, y), 21, Hud.AMBER, 1.0)
		hud.write(rows[i][1], Vector2(x + 158, y), 21)
	var goes_on := hud.goes_on != ""
	if hud.loading:
		hud.write("GETTING READY...", Vector2(x, size.y - 96), 40, Hud.AMBER)
	else:
		if goes_on:
			hud.button("go", "GO ON: " + hud.goes_on, Rect2(x, size.y - 244, COLUMN, 60), true)
		hud.button("alone", "PLAY ALONE", Rect2(x, size.y - 174, 206, 50))
		hud.button("join", "JOIN", Rect2(x + 218, size.y - 174, 192, 50))
		hud.button("friends", "PLAY WITH FRIENDS", Rect2(x, size.y - 114, COLUMN, 58 if not goes_on else 50), not goes_on)
	if Book.beats(hud.best, Book.NOBODY):
		hud.write("BEST: " + far(hud.best), Vector2(x, size.y - 26), 20, Color(Hud.PAPER, 0.8))
	if hud.dare:
		_dared(hud)


## A friend's link was opened: a notice on the wall.
static func _dared(hud: Hud) -> void:
	var box := Rect2(hud.size.x - 24 - 560, 56, 560, 222)
	hud.draw_rect(box, Color(0.045, 0.045, 0.065, 0.94))
	hud.stripes(Rect2(box.position, Vector2(box.size.x, 16)))
	hud.draw_rect(box, Color(Hud.PAPER, 0.55), false, 3.0)
	var mid := box.get_center().x
	var known: bool = hud.dare.stop > 0
	hud.write("A FRIEND CAME TO" if known else "A FRIEND GIVES YOU", Vector2(mid, box.position.y + 56), 30, Hud.PAPER, 0.5)
	hud.write(Words.reached(hud.dare) if known else "THEIR LUCK", Vector2(mid, box.position.y + 118), 62, Hud.AMBER, 0.5)
	var how := "WITH THIS LUCK" + (", AND " + Words.returned(hud.dare.back as int) if hud.dare.back else "") if known else ""
	hud.write(how, Vector2(mid, box.position.y + 154), 27, Hud.PAPER, 0.5)
	hud.write("A NEW RUN BRINGS YOU THE SAME NIGHTS AND THE SAME ROADS", Vector2(mid, box.position.y + 196), 20, Color(Hud.PAPER, 0.75), 0.5)


static func far(one: Dictionary) -> String:
	return "%s,  %d KILLS%s" % [Words.reached(one), one.kills, "" if one.back == 0 else ",  " + Words.returned(one.back as int)]


static func end(hud: Hud) -> void:
	var world := hud.world
	var size := hud.size
	var show_ := clampf(hud.age * 1.5 - 0.3, 0.0, 1.0)
	hud.draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.02, 0.05, 0.66 * show_))
	var mid := size * 0.5
	# after a night its bar stands above the board, and everything moves up for it
	var night := not world.last_run and world.lost_at < World.NIGHT_TIME
	var top := -266.0 if night else -216.0
	hud.write("THE BLOCK FELL", mid + Vector2(0, top), 88, Color(Hud.RED, show_), 0.5)
	var why: Array = hud.lesson.text if hud.lesson else Words.lost(world)
	hud.write(why[0], mid + Vector2(0, top + 50), 32, Color(Hud.PAPER, show_), 0.5)
	hud.write(why[1], mid + Vector2(0, top + 86), 30 if hud.lesson else 25, Color(Hud.AMBER, show_), 0.5)
	if night:
		Lesson.bar(hud, world, hud.lesson, Rect2(mid.x - 346, mid.y + top + 110, 660, 44), show_)

	# how far it went, on its own board
	var now := Book.far_of(world)
	var box := Rect2(mid.x - 330, mid.y + top + (190 if night else 104), 660, 166)
	hud.draw_rect(box, Color(0.045, 0.045, 0.065, 0.94 * show_))
	hud.draw_rect(box, Color(Hud.AMBER if hud.record else Hud.PAPER, (1.0 if hud.record else 0.45) * show_), false, 5.0 if hud.record else 3.0)
	hud.write(Words.stood(now), Vector2(mid.x, box.position.y + 68), 60, Color(Hud.AMBER, show_), 0.5)
	hud.write("%d KILLS%s%s" % [world.all_killed, "     %d LED AWAY" % world.all_led if world.all_led else "", "     " + Words.returned(world.back) if world.back else ""], Vector2(mid.x, box.position.y + 104), 25, Color(Hud.PAPER, show_), 0.5)
	if hud.record:
		var beat := 0.8 + 0.2 * sin(hud.age * 5.0)
		hud.draw_rect(Rect2(mid.x - 120, box.position.y + 122, 240, 40), Color(Hud.AMBER, show_ * beat))
		hud.write("NEW RECORD", Vector2(mid.x, box.position.y + 152), 31, Color(Hud.DARK, show_), 0.5, false)
	else:
		hud.write("YOUR RECORD: " + far(hud.best), Vector2(mid.x, box.position.y + 148), 22, Color(Hud.PAPER, show_ * 0.8), 0.5)
	if hud.dare and hud.dare.stop > 0 and hud.dare.luck == world.luck_:
		var ahead := Book.beats(now, {"stop": hud.dare.stop, "nights": hud.dare.nights, "back": hud.dare.back, "kills": 1 << 30})
		hud.write("YOU CAME FURTHER THAN YOUR FRIEND: SEND IT BACK" if ahead else "YOUR FRIEND CAME TO %s WITH THIS LUCK" % Words.reached(hud.dare), Vector2(mid.x, box.end.y + 30), 25, Color(Hud.AMBER, show_), 0.5)
	if not hud.may_leave:
		return
	var y := box.end.y + 46
	hud.button("back", "BACK TO %s" % Keep.back_to(world), Rect2(mid.x - 330, y, 400, 70), true)
	hud.button("new", "NEW RUN", Rect2(mid.x + 86, y, 244, 70))
	hud.button("dare", "COPIED: PASTE IT TO A FRIEND" if hud.copied > 0.0 else "L: COPY A LINK, AND A FRIEND GETS THIS LUCK TO BEAT YOU", Rect2(mid.x - 330, y + 84, 660, 46))
	hud.button("title", "TITLE", Rect2(mid.x - 80, y + 146, 160, 44))
