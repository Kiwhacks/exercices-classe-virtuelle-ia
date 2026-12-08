<?php
require __DIR__ . '/fonctions.php';
$titre = "Atelier HTML";
$capacite = 3;
$inscrits = ["Lina"];
$places = $capacite - count($inscrits);
?>
<!doctype html>
<html lang="fr">
<meta charset="utf-8">
<title>Fiche de l'atelier</title>
<?php require __DIR__ . '/entete.php'; ?>
<h1><?= htmlspecialchars($titre, ENT_QUOTES, 'UTF-8') ?></h1>
<p>Places libres : <?= $places ?></p>
<p><?= statut($places) ?></p>
<h2>Inscrits :</h2>
<ul>
<?php
foreach ($inscrits as $nom) {
    $texte = htmlspecialchars($nom, ENT_QUOTES, 'UTF-8');
    echo "<li>" . $texte . "</li>";
}
?>
</ul>
</html>
