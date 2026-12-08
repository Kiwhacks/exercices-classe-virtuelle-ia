<?php
$places = 3;
function apresReservation($places) {
  $places = $places - 1;
  return $places;
}
$reste = apresReservation($places);
echo $reste;
echo " / ";
echo $places;
