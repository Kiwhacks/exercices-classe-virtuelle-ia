<?php
$titre = "Atelier HTML";
$capacite = 3;
$inscrits = ["Lina"];
$places = $capacite - count($inscrits);
?>
<p>Places libres : <?= $places ?></p>
