class_name Shelf
extends Control
## The one row at the bottom: the two species and the wonder of the place in view, three hand upgrades, the
## amount switch.

signal species_tapped(kind: int)
signal hand_tapped(which: int)
signal wonder_tapped(which: int)

const GAP := 6.0
const WIDE_GAP := 20.0

var species: Array[SpeciesTile] = []
var wonders: Array[WonderTile] = []
var hands: Array[HandTile] = []
var amounts := Amounts.new()
var beam: Beam
var tip := Tip.new()


func _init(pool: Pool) -> void:
	mouse_filter = MOUSE_FILTER_IGNORE
	for i in 6:
		var tile := SpeciesTile.new(i)
		tile.pool = pool
		tile.position.x = (i % Balance.PER_PLACE) * (SpeciesTile.SIZE.x + GAP)
		tile.tapped.connect(func() -> void: species_tapped.emit(i))
		species.append(tile)
		add_child(tile)
	var x := Balance.PER_PLACE * (SpeciesTile.SIZE.x + GAP)
	for i in 3:
		var tile := WonderTile.new(i)
		tile.pool = pool
		tile.position.x = x
		tile.tapped.connect(func() -> void: wonder_tapped.emit(i))
		wonders.append(tile)
		add_child(tile)
	x += WonderTile.SIZE.x + WIDE_GAP
	for i in 3:
		var tile := HandTile.new(i)
		tile.pool = pool
		tile.position.x = x
		tile.tapped.connect(func() -> void: hand_tapped.emit(i))
		hands.append(tile)
		add_child(tile)
		x += HandTile.SIZE.x + GAP
	x += WIDE_GAP - GAP
	amounts.position.x = x
	amounts.chosen.connect(func(amount: int) -> void:
		for tile in species:
			tile.amount = amount)
	add_child(amounts)
	beam = Beam.new(pool)
	beam.position = Vector2(0.0, -Beam.SIZE.y - 5.0)
	add_child(beam)
	add_child(tip)
	size = Vector2(x + Amounts.SIZE.x, SpeciesTile.SIZE.y)


## Only what lives in this place.
func go_to(where: int) -> void:
	for i in species.size():
		species[i].put_out(Pool.place_of(i) == where)
	for i in wonders.size():
		wonders[i].put_out(i == where)
	beam.go_to(where)


func fit(area: Vector2) -> void:
	position = Vector2((area.x - size.x) * 0.5, area.y - size.y - 14.0)


func _process(delta: float) -> void:
	var content := {}
	var over := Vector2.ZERO
	var kind := -1
	for tile: Tile in tiles():
		if tile.hover and tile.visible:
			content = tile.tip()
			over = tile.position + Vector2(tile.size.x * 0.5, 0.0)
			if tile is SpeciesTile:
				kind = tile.kind
				if beam.visible:
					# above the balance, which shows what the buy would do
					over.y -= Beam.SIZE.y + 4.0
	beam.look_at(kind, species[0].amount)
	tip.update(content, over, size.x, delta)


func tiles() -> Array[Tile]:
	var all: Array[Tile] = []
	all.append_array(species)
	all.append_array(wonders)
	all.append_array(hands)
	return all
