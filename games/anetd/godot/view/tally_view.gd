extends Node2D
## After a wave each tower says what became of it, see Tally: in words over it, or with many towers on a badge that hangs
## on its mooring, and then only the best and the worst one use words. It stays where the tower stood, counts up, and
## fades some seconds into the next wave. After a lost one the towers that failed are ringed, and each plan says whether
## it goes ahead now. Whatever is pointed at says it again in its own label (towers_view.gd).

## So long it stays in the next wave, and behind a tower that has sailed on.
const STAYS := 6.0
const LEFT := 2.4
const FADES := 0.7
const COUNTS := 0.7
## With more towers than this only two use words.
const ALL := 7
const BIG := 20
const MIDDLE := 17
const SMALL := 15
## So long it is said that a tower sails.
const PLANS := 5.0
## Room around a tower that the words of others leave free, and how far to the right words may go: there are the sign of
## the gust, the harbour and the pier.
const BODY := 25.0
const EDGE := 1046.0

var battle: Battle
## Towers with a label of their own at the moment, and a place on the field where the player is busy, or null.
var quiet: Array = []
var busy: Variant = null
## Weak places that the river points out: words leave them free.
var avoid: Array[Rect2] = []
## Where the banner stands and how clearly it is seen: words under it wait.
var banner := Rect2()
var banner_seen := 0.0

## The most important first: {tower, told, wide, at, gone, words, side}, with at the place it is about, gone the part it has
## faded since its tower left, and side where its words are, so that they don't jump.
var _said: Array[Dictionary] = []
## The towers that failed in a lost wave: the one that the loss text names, or all of them, quietly.
var _failed: Array[Tower] = []
var _loud := false
## The towers that had a plan when the wave was lost: {tower, plan, goes}.
var _plans: Array[Dictionary] = []
var _age := INF
## Seconds of the next wave.
var _into := 0.0
var _lost := false
var _seen := 0.0
var _time := 0.0


## A wave is over. blame: why it was lost, see Tally.blame.
func tell(lost: bool, blame := {}) -> void:
	forget()
	_lost = lost
	_age = 0.0
	_loud = lost and not blame.is_empty() and not Words.is_shortfall(blame)
	if _loud:
		_failed.append(blame.tower)
	else:
		_failed.append_array(blame.get("failed", []))
	for tower in battle.towers:
		if lost and tower.plan != tower.pos:
			_plans.append({"tower": tower, "plan": tower.plan, "goes": tower.sail < 1.0})
		if not tower.told.is_empty():
			_said.append({"tower": tower, "told": tower.told, "wide": _wide(tower.told), "at": tower.pos, "gone": 0.0, "words": true, "side": Vector2.ZERO})
	_said.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return _weight(a.told) > _weight(b.told))
	if _said.size() > ALL:
		# one of each has words: the first that has room for them, see _draw
		for said in _said:
			said.words = said.told.good != 0 and (said.told.good > 0 or not _loud or said.tower == _failed[0])


func forget() -> void:
	_said.clear()
	_plans.clear()
	_failed.clear()
	_age = INF
	_into = 0.0
	_seen = 0.0


## Whoever wasted much counts as much as whoever did much.
static func _weight(told: Dictionary) -> float:
	return float(told.m if told.good < 0 else told.n) + (0.5 if told.good != 0 else 0.0)


static func _wide(told: Dictionary) -> float:
	var font := ThemeDB.fallback_font
	var both := Tally.lines(told)
	return maxf(font.get_string_size(both[0], HORIZONTAL_ALIGNMENT_LEFT, -1, BIG).x, font.get_string_size(both[1], HORIZONTAL_ALIGNMENT_LEFT, -1, SMALL).x)


func update(delta: float) -> void:
	_time += delta
	if _said.is_empty():
		return
	_age += delta
	if battle.phase == Battle.Phase.FIGHT:
		_into += delta
	_seen = move_toward(_seen, 0.0, delta / FADES) if _into > STAYS else move_toward(_seen, 1.0, delta / 0.25)
	for said in _said:
		if said.tower not in battle.towers or said.tower.pos.distance_to(said.at) > 12.0:
			said.gone = minf(1.0, said.gone + delta / LEFT)
	if _seen <= 0.0 and _into > STAYS:
		forget()
	queue_redraw()


func _draw() -> void:
	if _lost and battle.phase == Battle.Phase.BREAK:
		for tower in _failed:
			_ring(tower)
	var taken: Array[Rect2] = []
	if _lost and battle.phase == Battle.Phase.BREAK:
		for plan in _plans:
			if plan.tower.plan == plan.plan and plan.tower not in quiet and (_age < PLANS or not plan.goes):
				taken.append(_plan(plan))
	var spoken := {1: 0, 0: 0, -1: 0}
	for i in _said.size():
		var said := _said[i]
		if said.gone >= 1.0 or said.tower in quiet:
			continue
		var part := smoothstep(0.0, COUNTS, _age - 0.05 * mini(i, 8))
		var seen: float = _seen * part * (1.0 - said.gone)
		var may: bool = said.words and (_said.size() <= ALL or spoken[said.told.good] == 0)
		if may and _speak(said, part, seen, taken):
			spoken[said.told.good] += 1
		else:
			_badge(said, part, seen)


func _ring(tower: Tower) -> void:
	for said in _said:
		if said.tower == tower and said.gone <= 0.0:
			var beat := 0.5 + 0.5 * sin(_time * 3.0)
			if _loud:
				draw_arc(said.at + Vector2(0, 4), 37.0 + 2.0 * beat, 0, TAU, 56, Color(Look.BAD, 0.22 * _seen), 9.0, true)
			draw_arc(said.at + Vector2(0, 4), 37.0 + 2.0 * beat if _loud else 31.0, 0, TAU, 56, Color(Look.BAD, (0.95 if _loud else 0.55) * _seen), 2.6 if _loud else 1.6, true)


## What becomes of a tower that was given a new place during the lost wave.
func _plan(plan: Dictionary) -> Rect2:
	var text := "sails now, for this try" if plan.goes else "waits for wave %d: no help in this one" % (battle.wave + 1)
	var ink := Look.ACCENT if plan.goes else Look.NEXT
	var wide := ThemeDB.fallback_font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, MIDDLE).x
	# the lowest ones have the loss text under them
	var box := _box(plan.plan, Vector2.DOWN if plan.plan.y < 470.0 else Vector2.UP, Vector2(wide + 16.0, 25.0))
	draw_style_box(Style.box(Color(Look.INK, 0.5 * _seen), 11, Color(ink, 0.25 * _seen)), box)
	_words(text, Vector2(box.get_center().x, box.position.y + 18.0), MIDDLE, ink, _seen)
	return box


static func _ink(told: Dictionary) -> Color:
	return Look.GOOD if told.good > 0 else Look.BAD if told.good < 0 else Look.CREAM


## The one number, on the tower's own mooring. A crossed dart: most of its hits glanced off, or it hit nothing.
func _badge(said: Dictionary, part: float, seen: float) -> void:
	var ink := _ink(said.told)
	var text := str(roundi(said.told.badge * part))
	var wide := ThemeDB.fallback_font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, SMALL).x + 26.0
	var box := Rect2(said.at + Vector2(-wide / 2.0, 9.0), Vector2(wide, 19.0))
	draw_style_box(Style.box(Color(Look.INK, 0.86 * seen), 9, Color(ink, 0.6 * seen)), box)
	var mark := box.position + Vector2(11.0, 9.5)
	if said.told.good < 0:
		Marks.crossed_dart(self, mark, 7.0, Color(ink, seen))
	else:
		draw_circle(mark, 3.4, Color(ink, seen), true, -1.0, true)
	draw_string(ThemeDB.fallback_font, box.position + Vector2(20.0, 15.0), text, HORIZONTAL_ALIGNMENT_LEFT, -1, SMALL, Color(ink, seen))


## False when there is no room right over or under it.
func _speak(said: Dictionary, part: float, seen: float, taken: Array[Rect2]) -> bool:
	var told: Dictionary = said.told
	var tall := 24.0 if told.small == "" else 42.0
	var box := Rect2()
	var free := false
	for side: Vector2 in [Vector2.UP, Vector2.DOWN] if said.side == Vector2.ZERO else [said.side]:
		box = _box(said.at, side, Vector2(said.wide + 16.0, tall))
		if _is_free(box, taken, said.at) and (said.side != Vector2.ZERO or banner_seen <= 0.0 or not box.intersects(banner)):
			said.side = side
			free = true
			break
	if not free:
		said.words = false
		return false
	taken.append(box)
	if busy != null:
		seen *= 0.0 if box.grow(90.0).has_point(busy) else 0.4
	if box.intersects(banner):
		seen *= 1.0 - banner_seen
	var ink := _ink(told)
	var both := Tally.lines(told, part)
	var middle := box.get_center().x
	draw_style_box(Style.box(Color(Look.INK, 0.5 * seen), 11, Color(ink, 0.25 * seen)), box)
	_words(both[0], Vector2(middle, box.position.y + 19.0), BIG, ink, seen)
	if both[1] != "":
		_words(both[1], Vector2(middle, box.position.y + 36.0), SMALL, Look.CREAM, seen)
	return true


func _box(at: Vector2, side: Vector2, room: Vector2) -> Rect2:
	var from := at - room / 2.0 + side * (room.y / 2.0 + 34.0)
	from.x = clampf(from.x, 12.0, EDGE - room.x)
	return Rect2(from, room)


func _is_free(box: Rect2, taken: Array[Rect2], at: Vector2) -> bool:
	if box.position.y < 78.0 or box.end.y > 600.0:
		return false
	for other in taken + avoid:
		if box.grow(3.0).intersects(other):
			return false
	for tower in battle.towers:
		if tower.pos.distance_to(at) > 12.0 and box.intersects(Rect2(tower.pos - Vector2.ONE * BODY, Vector2.ONE * BODY * 2.0)):
			return false
	return true


func _words(text: String, at: Vector2, size: int, ink: Color, seen: float) -> void:
	var font := ThemeDB.fallback_font
	var from := at - Vector2(200, 0)
	draw_string_outline(font, from, text, HORIZONTAL_ALIGNMENT_CENTER, 400, size, 5, Color(Look.INK, 0.9 * seen))
	draw_string(font, from, text, HORIZONTAL_ALIGNMENT_CENTER, 400, size, Color(ink, ink.a * seen))
