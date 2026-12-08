<?php
$creneau = "soir";
switch ($creneau) {
  case "matin":
    echo "9 h";
    break;
  case "soir":
    echo "18 h";
    break;
  default:
    echo "Horaire à préciser";
}
