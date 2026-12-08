<?php
require __DIR__ . '/fonctions.php';
$titre = "Atelier HTML";
$capacite = 3;
$inscrits = ["Lina"];
$places = $capacite - count($inscrits);
?>
<?php require __DIR__ . '/entete.php'; ?>
<h1><?= htmlspecialchars($titre) ?></h1>
<p>Places libres : <?= $places ?></p>
<p><?= statut($places) ?></p>
