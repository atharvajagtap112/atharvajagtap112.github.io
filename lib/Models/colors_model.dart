import 'package:flutter/material.dart';

class ColorModel {
  Color color;
 Gradient gradient;
 /// True when this palette reads as a night/dusk sky (moon + stars),
 /// false for daytime palettes (sun glow).
 bool darkSky;
 ColorModel({ required this.color, required this.gradient, this.darkSky = true});
}