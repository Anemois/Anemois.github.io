extends Node2D
## Draws every balloon and dart from the one atlas.

var battle: Battle
var atlas: Atlas
var _time := 0.0


func _ready() -> void:
	material = Bake.premult()


func update(delta: float) -> void:
	_time += delta
	for b in battle.balloons:
		b.ease = move_toward(b.ease, 1.0 if b.caught else 0.0, delta * 4.0)
	queue_redraw()


func _draw() -> void:
	var lean := battle.wind.x * 0.14
	var sway := battle.wind * 3.0
	# in calm air nobody has a weak place
	var windy := not battle.route.is_calm()
	for whirl in battle.whirls:
		var at := battle.route.at(whirl.d)
		var shown := minf(1.0, whirl.left * 3.0)
		var size := Vector2(1, 0.8) * (0.55 + float(whirl.radius) / 130.0)
		atlas.put(self, "whirl", at, Bake.fade(Color("ffe6f5"), 0.75 * shown), size, _time * 7.0)
		atlas.put(self, "whirl", at, Bake.glow(Color("c79bff"), 0.5 * shown), size * 0.7, _time * 10.0 + 1.0)

	# from the back of the armada to the front, so the leaders are on top
	for i in range(battle.balloons.size() - 1, -1, -1):
		var b := battle.balloons[i]
		if b.layers <= 0:
			continue
		var beat := _time * 2.2 + b.phase
		var at := b.pos + Vector2(sin(beat * 0.7) * 2.0, sin(beat) * 3.0) + sway * sin(beat * 0.45)
		var hit := maxf(0.0, b.squash)
		var squash := Vector2(1.0 + 0.22 * hit, 1.0 - 0.18 * hit)
		var turn := lean + sin(beat * 0.8) * 0.05 - clampf(b.push / 1600.0, 0.0, 0.3)
		if b.blown > 0.0 or b.tumbling:
			# head over heels while it is carried back, then rocking on its side
			var tip := clampf(b.blown / 160.0, 0.0, 1.0)
			turn -= lerpf(0.9 + 0.5 * sin(_time * 3.0 + b.phase), 1.6 + b.blown * 0.018, tip)
			at += Vector2(sin(b.phase * 3.0), cos(b.phase * 5.0)) * 9.0
		if windy and b.kind != "airship":
			_state(b, at)
			if b.kind == "plain":
				# strung out they swing wide on their strings, in a crowd they jostle
				turn += 0.2 * sin(beat * 1.3) * (1.0 - b.ease)
				at += Vector2(sin(_time * 9.0 + b.phase), cos(_time * 8.0 + b.phase * 2.0)) * 1.3 * b.ease
			elif b.armour > 0.0 and b.ease > 0.0:
				# the plates rattle
				at += Vector2(sin(_time * 41.0 + b.phase), cos(_time * 37.0 + b.phase)) * 1.8 * b.ease
		match b.kind:
			"airship":
				_airship(b, at, squash)
				continue
			"swift":
				var size: float = Tuning.LAYER_SIZE[b.layers] * 0.92
				# leans into its flight and trembles with speed
				turn = 0.24 + sin(beat * 1.6) * 0.08 - clampf(b.push / 900.0, 0.0, 0.6) + (turn if b.blown > 0.0 or b.tumbling else 0.0)
				atlas.put(self, "swift", at, Tuning.LAYER_COLOR[b.layers].lightened(0.12), squash * size * Vector2(1.0 + 0.07 * sin(_time * 17.0 + b.phase), 1.0), turn)
			_:
				var size: float = Tuning.LAYER_SIZE[mini(b.layers, 5)] * float(Tuning.KINDS[b.kind].size)
				atlas.put(self, "plain%d" % mini(b.layers, 5), at, Color.WHITE, squash * size, turn)
				if b.armour > 0.0:
					atlas.put(self, "plate", at, Color.WHITE, squash * size, turn)
		if b.push > 320.0:
			# air torn along by what is flung back
			var back := battle.route.at(b.d - 10.0) - battle.route.at(b.d + 10.0)
			atlas.put(self, "air", at - back.normalized() * 34.0, Bake.fade(Color("f3e6ff"), minf(0.9, b.push / 900.0)), Vector2(1.2, 1.0), back.angle())
		if b.lit > 0.0:
			atlas.put(self, "glow", at, Bake.glow(Color("ffd070"), 0.5 * minf(1.0, b.lit)), Vector2.ONE * 0.72)
			atlas.put(self, "ring", at + Vector2(0, -1), Bake.fade(Color("ffe6a3"), 0.9 * minf(1.0, b.lit)), squash * 0.86)
		if b.burn > 0.0:
			for k in 2:
				var rise := fposmod(_time * 1.7 + k * 0.5 + b.phase, 1.0)
				atlas.put(self, "spark", at + Vector2(sin(b.phase + k * 3.0) * 11.0, 10.0 - 34.0 * rise), Bake.glow(Color("ff9a45"), sin(rise * PI)), Vector2.ONE * 0.75, _time * 3.0)
		if b.chill > 0.0:
			atlas.put(self, "frost", at, Bake.fade(Color.WHITE, clampf(b.chill * 2.0, 0.0, 0.95)), squash * Tuning.LAYER_SIZE[mini(b.layers, 5)], turn)
		if hit > 0.6:
			atlas.put(self, "glow", at, Bake.glow(Color.WHITE, (hit - 0.6) * 1.2), Vector2.ONE * 0.6)

	for ember in battle.embers:
		var shown := minf(1.0, float(ember.left) * 1.5)
		# a fed fire burns brighter
		var fed: float = ember.fed / float(Arms.FED_MOST)
		atlas.put(self, "glow", ember.pos, Bake.glow(Color("ff8a4a").lerp(Color("ffb04a"), fed), (0.42 + 0.3 * fed) * shown), Vector2.ONE * float(ember.radius) / 44.0)
		if ember.pace > 0.0:
			# carried along: a warm trail behind
			for i in 4:
				atlas.put(self, "glow", battle.route.at(maxf(0.0, float(ember.d) - 30.0 - i * 26.0)), Bake.glow(Color("ff7a3a"), (0.22 - 0.045 * i) * shown), Vector2.ONE * (0.8 - 0.1 * i))
		for i in 14 + int(12.0 * fed):
			# sparks that sink slowly and start again at the top
			var fall := fposmod(_time * 0.7 + i * 0.371, 1.0)
			var spot := Vector2(sin(i * 2.4) * 0.9, fall * 1.7 - 0.85) * float(ember.radius)
			atlas.put(self, "spark", Vector2(ember.pos) + spot, Bake.glow(Color("ffc06a"), shown * sin(fall * PI)), Vector2.ONE * (0.4 + 0.25 * sin(_time * 9.0 + i)), i + _time)
	for shell in battle.shells:
		var way := 1.0 - float(shell.left) / float(shell.flight)
		var high := 90.0 if float(shell.flight) > 0.7 else 16.0
		var spot := Vector2(shell.from).lerp(shell.to, way) - Vector2(0, sin(way * PI) * high)
		atlas.put(self, "glow", spot, Bake.glow(Color("ffb45e"), 0.8), Vector2.ONE * 0.45)
		atlas.put(self, "shell", spot, Color.WHITE, Vector2.ONE * ((0.95 + 0.35 * sin(way * PI)) if high > 50.0 else 0.5), _time * 8.0)

	for dart in battle.darts:
		var heavy := dart.breaks
		var trail := -dart.velocity * 0.035
		var burns := dart.gifts & Bonds.BURN
		atlas.put(self, "glow", dart.pos + trail, Bake.glow(Color("ff8a3c") if burns else Look.STORM if heavy else Color("ffd9a0"), 0.8 if burns else 0.55), Vector2(0.75, 0.13 if not heavy else 0.24), dart.angle)
		atlas.put(self, "lance" if heavy else "dart", dart.pos, Color.WHITE, Vector2.ONE * (0.9 if heavy else 0.8), dart.angle)
	draw_set_transform(Vector2.ZERO)


## What state it is in, as one sees it from afar: a warm rim when hits count in full, else streaks of air for a racer.
func _state(b: Balloon, at: Vector2) -> void:
	if b.ease > 0.0:
		atlas.put(self, "glow", at, Bake.glow(Color("ffd98a"), 0.42 * b.ease), Vector2.ONE * 0.62)
		atlas.put(self, "ring", at + Vector2(0, -1), Bake.fade(Color("ffe6a3"), 0.55 * b.ease), Vector2.ONE * (0.78 if b.kind == "swift" else 0.86))
	if b.kind == "swift" and b.ease < 1.0 and b.blown <= 0.0:
		var back := (battle.route.at(b.d - 9.0) - battle.route.at(b.d + 9.0)).normalized()
		atlas.put(self, "air", at + back * 30.0, Bake.fade(Color("f3e6ff"), 0.7 * (1.0 - b.ease)), Vector2(1.1, 0.8), back.angle())


func _airship(b: Balloon, at: Vector2, squash: Vector2) -> void:
	var turn := clampf((battle.route.at(b.d + 60) - battle.route.at(b.d - 60)).angle(), -0.35, 0.35) * 0.6
	atlas.put(self, "airship", at, Color.WHITE, Vector2.ONE.lerp(squash, 0.25), turn)
	draw_set_transform(at + Vector2(0, -58))
	var part := clampf(b.hp / b.hp_max, 0.0, 1.0)
	draw_rect(Rect2(-52, -5, 104, 10), Look.INK)
	draw_rect(Rect2(-50, -3, 100 * part, 6), Look.ACCENT if part > 0.35 else Look.BAD)
