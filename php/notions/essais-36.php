<?php
$titre = "HTML & CSS";
$texte = htmlspecialchars($titre, ENT_QUOTES, "UTF-8");
echo "<p>" . $texte . "</p>";
