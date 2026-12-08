<?php
$attente = ["Lina", "Noé", "Sam"];
$places = 2;

while ($places > 0 && $attente) {
    $nom = array_shift($attente);
    echo "<p>Place pour " . $nom . "</p>";
    $places--;
}
