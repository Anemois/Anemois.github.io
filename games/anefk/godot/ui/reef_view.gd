class_name ReefView
extends Control
## The reef: a coral that grows from pearls. Before a tide it is there to look at and to plan, at low tide
## pearls are planted. The button at the bottom lets the water go out (hold) and come in again (click).

signal closed
## the button is held, or let go
signal pulled(on: bool)
signal planted(id: String, on: bool)
signal flooded

const HUES: Array[Color] = [Color("ffcf7d"), Color("ff8f86"), Color("66dcc6")]
const CENTRE_HUE := Color("f3e6c4")
const WIDE := 29.0
## where the species of an arm swims beside its first bud
const KIN: Array[Vector2] = [Vector2(-30, -62), Vector2(68, 0), Vector2(30, -62)]

var pool: Pool
var shore: Shore
var open := false
var seen := 0.0
var hovered := ""
## "", "tide" or "back"
var over := ""
var holding := false
var time := 0.0
## how far each bud and its branch have grown, 0 to 1
var grown := {}
var pulse := {}
## the species that belong to the arms, beside the first bud of each: {id: Portrait}
var kin := {}


func _init(with: Pool, sand: Shore) -> void:
	pool = with
	shore = sand
	visible = false
	mouse_filter = MOUSE_FILTER_STOP
	for node in Reef.NODES:
		grown[node.id] = 1.0 if pool.has(node.id) else 0.0
		pulse[node.id] = 0.0
		if node.has("kind"):
			var one := Portrait.new(node.kind)
			one.size = Vector2(60, 60)
			add_child(one)
			kin[node.id] = one
	mouse_exited.connect(func() -> void: hovered = "")


func show_up() -> void:
	open = true
	hovered = ""


func go() -> void:
	open = false
	release()


func release() -> void:
	if holding:
		holding = false
		pulled.emit(false)


# --- places

func spot(node: Dictionary) -> Vector2:
	var middle := Vector2(size.x * 0.5, size.y * 0.5 + 98.0)
	var n: int = node.step
	match node.arm:
		0:
			return middle + Vector2(-46.0 - 112.0 * n, 34.0 - 34.0 * n - 13.0 * n * n) if n else middle
		1:
			return middle + Vector2([0.0, 10.0, -8.0, 6.0][n], -118.0 * n)
		2:
			return middle + Vector2(46.0 + 112.0 * n, 34.0 - 34.0 * n - 13.0 * n * n) if n else middle
	return middle


func button() -> Rect2:
	return Rect2(size.x * 0.5 - 165.0, size.y - 74.0, 330.0, 50.0)


func back() -> Rect2:
	return Rect2(size.x - 60.0, 16.0, 44.0, 44.0)


## Where pearl n waits to be planted.
func purse(n: int) -> Vector2:
	var all := maxi(pool.spare(), 1)
	var gap := minf(26.0, 260.0 / all)
	return Vector2(size.x * 0.5 + (n - (all - 1) * 0.5) * gap, size.y - 154.0)


# --- the pointer

func _gui_input(event: InputEvent) -> void:
	if not open:
		return
	if event is InputEventMouse:
		look_at(event.position)
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if not event.pressed:
			release()
		elif over == "tide" and pool.low:
			flooded.emit()
		elif over == "tide":
			holding = true
			pulled.emit(true)
		elif hovered:
			tap(hovered)
		elif over == "back" or not pool.low:
			closed.emit()
	accept_event()


func look_at(at: Vector2) -> void:
	hovered = ""
	over = ""
	for node in Reef.NODES:
		if spot(node).distance_to(at) < WIDE + 14.0:
			hovered = node.id
	if (pool.low or pool.tide_ready()) and button().has_point(at):
		over = "tide"
	elif not pool.low and back().has_point(at):
		over = "back"
	mouse_default_cursor_shape = CURSOR_POINTING_HAND if over or hovered and pool.low else CURSOR_ARROW


func tap(id: String) -> void:
	if pool.low and pool.plant(id):
		pulse[id] = 1.0
		planted.emit(id, true)
	elif pool.low and pool.uproot(id):
		planted.emit(id, false)


func _process(delta: float) -> void:
	delta = minf(delta, 0.1)
	time += delta
	seen = move_toward(seen, 1.0 if open else 0.0, delta * 3.0)
	visible = seen > 0.0
	if not visible:
		return
	# the hold is the first act: the reef thins out and the water shows
	modulate.a = smoothstep(0.0, 1.0, seen) * (1.0 - smoothstep(0.05, 0.6, shore.held))
	for id: String in grown:
		grown[id] = move_toward(grown[id], 1.0 if pool.has(id) else 0.0, delta * (1.1 if pool.has(id) else 2.4))
		pulse[id] = maxf(0.0, pulse[id] - delta * 1.4)
	for id: String in kin:
		# asleep until its bud opens
		kin[id].modulate.a = lerpf(0.45, 1.0, maxf(grown[id], float(hovered == id)))
		kin[id].position = spot(Reef.find(id)) + KIN[Reef.find(id).arm] - kin[id].size * 0.5
		kin[id].flash = maxf(kin[id].flash, pulse[id])
	queue_redraw()


# --- drawing

func hue(node: Dictionary) -> Color:
	return CENTRE_HUE if node.arm == Reef.CENTRE else HUES[node.arm]


func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.008, 0.028, 0.042, 0.42 if pool.low else 0.74))
	draw_texture_rect(Textures.glow, Rect2(size.x * 0.5 - 620.0, size.y * 0.5 - 330.0, 1240.0, 760.0), false, Color(0.008, 0.028, 0.042, 0.62))
	for node in Reef.NODES:
		if node.arm != Reef.CENTRE:
			var from := Reef.find(Reef.parent(node.id))
			branch(spot(from), spot(node), hue(node), grown[node.id], 9.0 - 1.6 * node.step, node.arm * 3 + node.step)
	for node in Reef.NODES:
		bud(node)
	say()
	press()


## A stretch of coral: a pale thread at first, then it grows along, thick and with small arms.
func branch(from: Vector2, to: Vector2, color: Color, how_far: float, thick: float, n: int) -> void:
	var side := (to - from).orthogonal() * (0.10 if n % 2 else -0.10)
	var points := PackedVector2Array()
	for i in 17:
		var t := i / 16.0
		points.append(from.lerp(to, t) + side * sin(PI * t) + (to - from).normalized().orthogonal() * sin(time * 0.7 + t * 3.0 + n) * 1.6 * t)
	# before it grows: a thread of light that runs outwards
	for i in range(0, 16, 2):
		var lit := 0.30 + 0.35 * maxf(0.0, sin(time * 1.6 - i * 0.35 - n))
		draw_line(points[i], points[i + 1], Color(color, lit), 2.0, true)
	if how_far <= 0.0:
		return
	var last := int(how_far * 16.0)
	var dark := color.darkened(0.42)
	for i in last:
		var wide := thick * (1.0 - 0.35 * i / 16.0)
		draw_line(points[i], points[i + 1], dark, wide + 2.0, true)
		draw_circle(points[i + 1], (wide + 2.0) * 0.5, dark, true, -1.0, true)
	for i in last:
		draw_line(points[i] + Vector2(-0.5, -1.0), points[i + 1] + Vector2(-0.5, -1.0), color.darkened(0.10), thick * 0.55 * (1.0 - 0.35 * i / 16.0), true)
	# little arms with a polyp at the end
	for i in range(4, last, 3):
		var way := (points[i] - points[i - 1]).normalized()
		var turn := 0.9 if (i + n) % 2 else -0.9
		var tip := points[i] + way.rotated(turn + 0.08 * sin(time * 1.3 + i)) * (13.0 + 5.0 * sin(i * 2.7 + n)) * smoothstep(0.0, 1.0, how_far * 16.0 - i)
		draw_line(points[i], tip, dark.lightened(0.10), 4.0, true)
		draw_circle(tip, 3.6, color, true, -1.0, true)
		draw_circle(tip, 1.5, color.lightened(0.6), true, -1.0, true)


func bud(node: Dictionary) -> void:
	var id: String = node.id
	var at := spot(node)
	var color := hue(node)
	var full: float = grown[id]
	var there := smoothstep(0.55, 1.0, full)
	var can := pool.low and pool.can_plant(id)
	var beat := 0.5 + 0.5 * sin(time * 3.0)
	var warm := 1.0 if hovered == id else 0.0
	var wide: float = WIDE + warm * 2.0 + pulse[id] * 7.0
	if can:
		draw_texture_rect(Textures.glow, Rect2(at - Vector2.ONE * 66.0, Vector2.ONE * 132.0), false, Color(color, 0.22 + 0.16 * beat))
	if there > 0.0:
		draw_texture_rect(Textures.glow, Rect2(at - Vector2.ONE * 92.0, Vector2.ONE * 184.0), false, Color(color, 0.34 * there + 0.5 * pulse[id]))
		# open: a crown of soft arms
		for i in 14:
			var a := i * TAU / 14.0 + 0.07 * sin(time * 1.4 + i * 1.7)
			var tip: Vector2 = at + Vector2.from_angle(a) * (wide + 13.0 * there + 1.6 * sin(time * 1.8 + i * 2.1))
			draw_line(at + Vector2.from_angle(a) * (wide - 4.0), tip, Color(color.darkened(0.12), there), 5.0, true)
			draw_circle(tip, 3.4 * there, color.lightened(0.45), true, -1.0, true)
	draw_circle(at, wide, Color("0a2029").lerp(color.darkened(0.66), there), true, -1.0, true)
	var line := Color(color, lerpf(0.34 + 0.28 * warm, 1.0, there))
	if can:
		line.a = 0.7 + 0.3 * beat
	draw_arc(at, wide, 0.0, TAU, 48, line, 2.4 if there > 0.0 or can else 1.5, true)
	if there <= 0.0:
		# closed: folded leaves
		for i in 3:
			draw_arc(at, wide - 4.0, i * TAU / 3.0 + 0.25, i * TAU / 3.0 + 1.6, 12, Color(color, 0.16), 1.4, true)
	BudSign.draw(self, id, at, Color(color.lightened(0.35 * there), 1.0 if there > 0.0 or can else 0.62 + 0.3 * warm), time * (1.0 if there > 0.0 or warm > 0.0 else 0.45))
	Style.text(self, Style.bold(), at + Vector2(0, WIDE + 33.0), node.name, 17, color.lightened(0.3 if there > 0.0 else 0.1) if there > 0.0 or can or warm > 0.0 else Color(Style.DIM, 0.95), HORIZONTAL_ALIGNMENT_CENTER)
	if there <= 0.0:
		for i in int(node.cost):
			Pearl.draw(self, at + Vector2((i - (node.cost - 1) * 0.5) * 13.0, WIDE + 12.0), 4.6, 1.0 if can or not pool.low else 0.6, 0.0)


## The words: what this is, what a bud does, what the tide would bring. Never more than two lines at once.
func say() -> void:
	var middle := size.x * 0.5
	var top := "Low tide" if pool.low else "The reef"
	Style.text(self, Style.bold(), Vector2(36.0, 58.0), top, 36, Style.IVORY)
	var under: Array[String] = []
	if pool.low:
		under = ["Plant your pearls. Every tide", "can grow a different reef."]
	elif pool.tides == 0:
		under = ["When the moon is full the tide", "goes out and leaves pearls.", "This is what they grow into."]
	else:
		under = ["The %s tide." % ordinal(pool.tides + 1), "Pearls are planted at low tide."]
	for i in under.size():
		Style.text(self, Style.plain(), Vector2(38.0, 88.0 + i * 23.0), under[i], 17, Style.DIM)

	var name := ""
	var line := ""
	if hovered:
		var node := Reef.find(hovered)
		name = node.name
		line = node.about
		if pool.has(hovered):
			if pool.low:
				name += ": click to take the pearls back" if pool.can_uproot(hovered) else ": others grow on it"
		elif pool.low and not pool.can_plant(hovered):
			var from := Reef.parent(hovered)
			name += ": %s comes first" % Reef.find(from).name if from and not pool.has(from) else ": costs %s" % pearls(node.cost)
		elif pool.low:
			name += ": click to plant, %s" % pearls(node.cost)
	elif pool.low:
		var left := pool.spare()
		name = "%s to plant" % pearls(left) if left else "Everything is planted"
		line = "One that you keep adds %d%% to all light and lies in the pool." % roundi(Balance.PEARL_SHARE * 100.0) if left else "Click an open bud to take its pearls back."
	elif pool.tide_ready():
		var now := pool.pearls_now()
		name = "The tide brings %s" % pearls(now)
		line = "One more at %s light, now %s." % [Format.number(pool.light_for(now + 1)), Format.number(pool.tide)]
	else:
		name = "The moon is full at %s light" % Format.number(pool.tide_need())
		line = "This tide has earned %s. A full moon brings %s." % [Format.number(pool.tide), pearls(int(Balance.PEARLS))]
	var low_by := 118.0
	if pool.low and shore.pearls.is_empty():
		for n in pool.spare():
			Pearl.draw(self, purse(n), 9.0, 1.0, 0.3)
	Style.text(self, Style.bold(), Vector2(middle, size.y - low_by), name, 21, Style.IVORY, HORIZONTAL_ALIGNMENT_CENTER)
	Style.text(self, Style.plain(), Vector2(middle, size.y - low_by + 25.0), line, 17, Color("dbe0cf"), HORIZONTAL_ALIGNMENT_CENTER)


func press() -> void:
	var box := button()
	var hot := over == "tide"
	if not pool.low:
		var cross := back()
		draw_style_box(Style.box(Color(Style.PANEL, 0.9 if over == "back" else 0.5), Color(Style.IVORY, 0.5 if over == "back" else 0.2), 22), cross)
		for way: Vector2 in [Vector2(7, 7), Vector2(7, -7)]:
			draw_line(cross.get_center() - way, cross.get_center() + way, Style.IVORY, 2.0, true)
	if not pool.low and not pool.tide_ready():
		# the moon says how far it is
		Moon.paint(self, Vector2(box.get_center().x, box.get_center().y), 20.0, maxf(0.06, pool.moon()), Color(Moon.HUE, 0.95))
		return
	if not pool.low or pool.spare() == 0:
		draw_texture_rect(Textures.glow, Rect2(box.position - Vector2(70, 50), box.size + Vector2(140, 100)), false, Color(Style.IVORY, 0.14 + 0.08 * sin(time * 2.4)))
	draw_style_box(Style.box(Style.IVORY if hot else Color(Style.IVORY, 0.88), Color.TRANSPARENT, 25), box.grow(1.5 if hot else 0.0))
	Style.text(self, Style.bold(), box.get_center() + Vector2(0, 7), "Let the water in" if pool.low else "Hold to let the tide go out", 21, Style.INK, HORIZONTAL_ALIGNMENT_CENTER, false)
	if not pool.low:
		Style.text(self, Style.plain(), Vector2(box.position.x - 22.0, box.get_center().y - 5.0), "Goes: light, creatures,", 16, Style.DIM, HORIZONTAL_ALIGNMENT_RIGHT)
		Style.text(self, Style.plain(), Vector2(box.position.x - 22.0, box.get_center().y + 16.0), "upgrades and wonders", 16, Style.DIM, HORIZONTAL_ALIGNMENT_RIGHT)
		Style.text(self, Style.plain(), Vector2(box.end.x + 22.0, box.get_center().y - 5.0), "Stays: pearls", 16, Style.IVORY)
		Style.text(self, Style.plain(), Vector2(box.end.x + 22.0, box.get_center().y + 16.0), "and the reef", 16, Style.IVORY)


static func pearls(amount: int) -> String:
	return "1 pearl" if amount == 1 else "%d pearls" % amount


static func ordinal(n: int) -> String:
	const WORDS: Array[String] = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"]
	if n <= WORDS.size():
		return WORDS[n - 1]
	return str(n) + ("th" if n % 100 in [11, 12, 13] else ["th", "st", "nd", "rd", "th", "th", "th", "th", "th", "th"][n % 10])
