<?php
function statut($places) {
    if ($places > 0) {
        return "Ouvert";
    }
    return "Complet";
}

$message = statut(2);
echo $message . "<br>";
echo statut(0);
