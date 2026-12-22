class_name Shelf
extends Control
## The one row at the bottom: six species, three hand upgrades, the amount switch.

signal species_tapped(kind: int)
signal hand_tapped(which: int)

const GAP := 6.0
const WIDE_GAP := 18.0

var species: Array[SpeciesTile] = []
var hands: Array[HandTile] = []
var amounts := Amounts.new()
var tip := Tip.new()


func _init(pool: Pool) -> void:
	mouse_filter = MOUSE_FILTER_IGNORE
	var x := 0.0
	for i in 6:
		var tile := SpeciesTile.new(i)
		tile.pool = pool
		tile.position.x = x
		tile.tapped.connect(func() -> void: species_tapped.emit(i))
		species.append(tile)
		add_child(tile)
		x += SpeciesTile.SIZE.x + GAP
	x += WIDE_GAP - GAP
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
	add_child(tip)
	size = Vector2(x + Amounts.SIZE.x, SpeciesTile.SIZE.y)


func fit(area: Vector2) -> void:
	position = Vector2((area.x - size.x) * 0.5, area.y - size.y - 14.0)


func _process(delta: float) -> void:
	var content := {}
	var over := Vector2.ZERO
	for tile: Tile in tiles():
		if tile.hover:
			content = tile.tip()
			over = tile.position + Vector2(tile.size.x * 0.5, 0.0)
	tip.update(content, over, size.x, delta)


func tiles() -> Array[Tile]:
	var all: Array[Tile] = []
	all.append_array(species)
	all.append_array(hands)
	return all
